import type {MetadataRoute} from 'next';
import {readContent} from '@/lib/server/content';
import {readSeo} from '@/lib/server/seo';
import {allLive, liveCategories} from '@/lib/server/posts';
import {query} from '@/lib/server/db';
import {pageSlugs} from '@/lib/data';
import {categoryPath, collect, postPath} from '@/lib/blog';
import {absoluteUrl, builtinPath, builtinSeo, type BuiltinPage} from '@/lib/seo';
import {postImage} from '@/lib/post-cover';

export const dynamic = 'force-dynamic';

// Every indexable address: the built-in pages, published posts and pages, and blog categories. Noindex pages are left out.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [content, seo, posts, categories, edited] = await Promise.all([readContent(), readSeo(), allLive(), liveCategories(),
    query<{updated_at: string}>(`SELECT updated_at FROM settings WHERE key = 'content'`).catch(() => [])]);
  const contentDate = edited[0]?.updated_at ? new Date(edited[0].updated_at) : new Date();
  const listings = new Date();
  const builtins: BuiltinPage[] = ['home', ...pageSlugs];
  const pages: MetadataRoute.Sitemap = builtins.filter(page => !builtinSeo(page, seo, content).noindex).map(page => ({
    url: absoluteUrl(builtinPath(page)),
    lastModified: page === 'home' || page === 'movies' ? listings : contentDate,
    changeFrequency: page === 'home' || page === 'movies' ? 'daily' : 'monthly',
    priority: page === 'home' ? 1 : page === 'movies' ? .9 : page === 'contact' || page === 'experience' ? .7 : .5,
    images: page === 'gallery' ? content.gallery.photos.slice(0, 50).map(photo => absoluteUrl(photo.src)) : undefined,
  }));
  pages.push({url: absoluteUrl('/privacy'), changeFrequency: 'yearly', priority: .2});
  const live = posts.filter(post => !post.seo.noindex && !post.seo.canonical);
  const blog: MetadataRoute.Sitemap = live.some(post => post.kind === 'post')
    ? [{url: absoluteUrl('/blog'), lastModified: new Date(live.find(post => post.kind === 'post')!.updatedAt), changeFrequency: 'daily', priority: .8},
      ...categories.map(item => ({url: absoluteUrl(categoryPath(item.category)), changeFrequency: 'weekly' as const, priority: .4}))]
    : [];
  const entries: MetadataRoute.Sitemap = live.map(post => ({
    url: absoluteUrl(postPath(post)), lastModified: new Date(post.updatedAt),
    changeFrequency: post.kind === 'post' ? 'weekly' : 'monthly', priority: post.seo.pillar ? .8 : post.kind === 'page' ? .6 : .6,
    images: [post.kind === 'post' ? postImage(post) : post.cover, ...collect(post.body).images.map(image => image.src)].filter(Boolean).slice(0, 20).map(src => absoluteUrl(src)),
  }));
  return [...pages, ...blog, ...entries];
}
