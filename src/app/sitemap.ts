import { MetadataRoute } from 'next';
import { getAllSitemapUrls, formatSitemapUrl } from '@/lib/utils/sitemap';

/**
 * Generate sitemap for the application
 * This function is called by Next.js to generate the sitemap.xml file
 *
 * @returns Promise<MetadataRoute.Sitemap> - Array of sitemap entries
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    // Get all URLs (static + dynamic)
    const allUrls = await getAllSitemapUrls();

    // Convert to sitemap format
    const sitemapEntries: MetadataRoute.Sitemap = allUrls.map((entry) => ({
      url: formatSitemapUrl(entry.url),
      lastModified: entry.lastModified,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
    }));

    return sitemapEntries;
  } catch (error) {
    console.error('Error generating sitemap:', error);

    // Fallback to static routes only if there's an error
    return [
      {
        url: formatSitemapUrl(''),
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
      },
      {
        url: formatSitemapUrl('/explore'),
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.9,
      },
      {
        url: formatSitemapUrl('/about'),
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.8,
      },
    ];
  }
}
