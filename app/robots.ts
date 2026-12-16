import type {MetadataRoute} from 'next';
import {readSeo} from '@/lib/server/seo';
import {siteUrl} from '@/lib/seo';

export const dynamic = 'force-dynamic';

// Everything public may be crawled; the admin, APIs and data feeds may not. Extra lines come from Admin → SEO.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const seo = await readSeo();
  const extra = seo.robots.split('\n').map(line => line.trim()).filter(line => /^disallow:\s*\/\S*$/i.test(line)).map(line => line.replace(/^disallow:\s*/i, ''));
  return {
    rules: [{userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/data/', ...extra]}],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
