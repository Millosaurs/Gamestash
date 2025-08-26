import { db } from "@/db";
import { products, user } from "@/db/schema";
import { eq, and, isNull, desc } from "drizzle-orm";

// Use NEXT_PUBLIC_APP_URL for the base site URL in sitemap generation
export const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://gamestash.vercel.app';

/**
 * Sitemap entry interface for type safety
 */
export interface SitemapEntry {
  url: string;
  lastModified: Date;
  changeFrequency: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
}

/**
 * Static routes that should be included in the sitemap
 */
export const STATIC_ROUTES: SitemapEntry[] = [
  {
    url: '',
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 1.0,
  },
  {
    url: '/explore',
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.9,
  },
  {
    url: '/about',
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    url: '/auth',
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.5,
  },
  {
    url: '/tos',
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.4,
  },
  {
    url: '/p&p',
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.4,
  },
];

/**
 * Get all approved products for sitemap
 */
export async function getProductUrls(): Promise<SitemapEntry[]> {
  try {
    const approvedProducts = await db
      .select({
        id: products.id,
        title: products.title,
        updatedAt: products.updatedAt,
      })
      .from(products)
      .where(
        and(
          eq(products.approved, true),
          eq(products.rejected, false)
        )
      )
      .limit(1000); // Add limit to prevent memory issues

    if (!approvedProducts || approvedProducts.length === 0) {
      console.info('No approved products found for sitemap');
      return [];
    }

    return approvedProducts
      .filter((product) => {
        // Validate required fields
        return product.id &&
               product.updatedAt &&
               typeof product.id === 'string' &&
               product.id.length > 0;
      })
      .map((product) => {
        // Ensure updatedAt is not null before creating Date
        const lastModified = product.updatedAt ? new Date(product.updatedAt) : new Date();
        return {
          url: `/product/${product.id}`,
          lastModified,
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        };
      });
  } catch (error) {
    console.error('Error fetching product URLs for sitemap:', error);
    return [];
  }
}

/**
 * Get all developer/user profiles for sitemap
 */
export async function getDeveloperUrls(): Promise<SitemapEntry[]> {
  try {
    const developers = await db
      .select({
        id: user.id,
        username: user.username,
        updatedAt: user.updatedAt,
        banned: user.banned,
      })
      .from(user)
      .where(
        and(
          eq(user.isDeveloper, true),
          eq(user.profileVisibility, 'public'),
          eq(user.banned, false)
        )
      )
      .limit(500); // Limit to prevent memory issues

    if (!developers || developers.length === 0) {
      console.info('No public developers found for sitemap');
      return [];
    }

    return developers
      .filter((dev) => {
        // Validate required fields and ensure user is not banned
        return dev.id &&
               dev.updatedAt &&
               !dev.banned &&
               typeof dev.id === 'string' &&
               dev.id.length > 0;
      })
      .map((developer) => {
        // Ensure updatedAt is not null before creating Date
        const lastModified = developer.updatedAt ? new Date(developer.updatedAt) : new Date();
        return {
          url: `/developers/${developer.id}`,
          lastModified,
          changeFrequency: 'weekly' as const,
          priority: 0.6,
        };
      });
  } catch (error) {
    console.error('Error fetching developer URLs for sitemap:', error);
    return [];
  }
}

/**
 * Generate all sitemap URLs
 */
export async function getAllSitemapUrls(): Promise<SitemapEntry[]> {
  try {
    const [productUrls, developerUrls] = await Promise.all([
      getProductUrls(),
      getDeveloperUrls(),
    ]);

    return [
      ...STATIC_ROUTES,
      ...productUrls,
      ...developerUrls,
    ];
  } catch (error) {
    console.error('Error generating all sitemap URLs:', error);
    // Return only static routes if dynamic content fails
    return STATIC_ROUTES;
  }
}

/**
 * Format URL for sitemap with proper XML encoding
 */
export function formatSitemapUrl(path: string): string {
  // Input validation
  if (typeof path !== 'string') {
    console.error('formatSitemapUrl: path must be a string');
    return '';
  }

  if (!SITE_URL) {
    console.warn('NEXT_PUBLIC_APP_URL is not set, using fallback URL');
  }

  // Clean and normalize path
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  // URL validation - ensure no suspicious characters
  if (cleanPath.includes('..') || cleanPath.includes('//')) {
    console.error('formatSitemapUrl: Invalid path detected:', path);
    return '';
  }

  // Properly encode XML entities (following XML-safe URL encoding standards)
  const xmlSafePath = cleanPath
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  const baseUrl = SITE_URL || 'https://gamestash.vercel.app';

  // Ensure base URL doesn't end with slash to avoid double slashes
  const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;

  return `${normalizedBaseUrl}${xmlSafePath}`;
}

/**
 * Get the most recent update date from dynamic content
 * Useful for sitemap caching and lastModified headers
 */
export async function getLastModifiedDate(): Promise<Date> {
  try {
    const [latestProduct, latestUser] = await Promise.allSettled([
      db
        .select({ updatedAt: products.updatedAt })
        .from(products)
        .where(
          and(
            eq(products.approved, true),
            eq(products.rejected, false)
          )
        )
        .orderBy(desc(products.updatedAt))
        .limit(1),

      db
        .select({ updatedAt: user.updatedAt })
        .from(user)
        .where(
          and(
            eq(user.isDeveloper, true),
            eq(user.profileVisibility, 'public'),
            eq(user.banned, false)
          )
        )
        .orderBy(desc(user.updatedAt))
        .limit(1)
    ]);

    const dates = [new Date()]; // Current date for static routes

    // Handle settled promises safely
    if (latestProduct.status === 'fulfilled' && latestProduct.value.length > 0) {
      const updatedAt = latestProduct.value[0].updatedAt;
      if (updatedAt) {
        const productDate = new Date(updatedAt);
        if (!isNaN(productDate.getTime())) {
          dates.push(productDate);
        }
      }
    }

    if (latestUser.status === 'fulfilled' && latestUser.value.length > 0) {
      const updatedAt = latestUser.value[0].updatedAt;
      if (updatedAt) {
        const userDate = new Date(updatedAt);
        if (!isNaN(userDate.getTime())) {
          dates.push(userDate);
        }
      }
    }

    return new Date(Math.max(...dates.map(d => d.getTime())));
  } catch (error) {
    console.error('Error getting last modified date:', error);
    return new Date();
  }
}

/**
 * Get sitemap statistics for monitoring and optimization
 */
export async function getSitemapStats(): Promise<{
  totalUrls: number;
  productUrls: number;
  developerUrls: number;
  staticUrls: number;
  lastGenerated: Date;
}> {
  try {
    const [productUrls, developerUrls] = await Promise.allSettled([
      getProductUrls(),
      getDeveloperUrls(),
    ]);

    const productCount = productUrls.status === 'fulfilled' ? productUrls.value.length : 0;
    const developerCount = developerUrls.status === 'fulfilled' ? developerUrls.value.length : 0;
    const staticCount = STATIC_ROUTES.length;

    return {
      totalUrls: productCount + developerCount + staticCount,
      productUrls: productCount,
      developerUrls: developerCount,
      staticUrls: staticCount,
      lastGenerated: new Date(),
    };
  } catch (error) {
    console.error('Error getting sitemap statistics:', error);
    return {
      totalUrls: STATIC_ROUTES.length,
      productUrls: 0,
      developerUrls: 0,
      staticUrls: STATIC_ROUTES.length,
      lastGenerated: new Date(),
    };
  }
}
