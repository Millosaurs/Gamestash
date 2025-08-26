import { db } from "@/db";
import { products, user } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://gamestash.vercel.app';

/**
 * Static routes that should be included in the sitemap
 */
export const STATIC_ROUTES = [
  {
    url: '',
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 1.0,
  },
  {
    url: '/explore',
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 0.9,
  },
  {
    url: '/about',
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  },
  {
    url: '/auth',
    lastModified: new Date(),
    changeFrequency: 'yearly' as const,
    priority: 0.5,
  },
  {
    url: '/tos',
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.4,
  },
  {
    url: '/p&p',
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.4,
  },
];

/**
 * Get all approved products for sitemap
 */
export async function getProductUrls() {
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
          eq(products.status, 'published')
        )
      );

    return approvedProducts.map((product) => ({
      url: `/product/${product.id}`,
      lastModified: new Date(product.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));
  } catch (error) {
    console.error('Error fetching product URLs for sitemap:', error);
    return [];
  }
}

/**
 * Get all developer/user profiles for sitemap
 */
export async function getDeveloperUrls() {
  try {
    const developers = await db
      .select({
        id: user.id,
        username: user.username,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(
        and(
          eq(user.isDeveloper, true),
          eq(user.profileVisibility, 'public')
        )
      );

    return developers
      .filter((dev) => dev.username) // Only include developers with usernames
      .map((developer) => ({
        url: `/developers/${developer.id}`,
        lastModified: new Date(developer.updatedAt),
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      }));
  } catch (error) {
    console.error('Error fetching developer URLs for sitemap:', error);
    return [];
  }
}

/**
 * Generate all sitemap URLs
 */
export async function getAllSitemapUrls() {
  const [productUrls, developerUrls] = await Promise.all([
    getProductUrls(),
    getDeveloperUrls(),
  ]);

  return [
    ...STATIC_ROUTES,
    ...productUrls,
    ...developerUrls,
  ];
}

/**
 * Format URL for sitemap
 */
export function formatSitemapUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
}
