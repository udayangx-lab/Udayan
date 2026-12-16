import type {Metadata} from 'next';
import {absoluteUrl, siteName, type RobotsFlags} from './seo';

/** Title, description, canonical address, robots and social cards for one page, in one place. */
export function pageMetadata(input: {
  title: string; description: string; path: string; image?: string; imageAlt?: string; canonical?: string; robots?: RobotsFlags;
  type?: 'website' | 'article'; publishedTime?: string | null; modifiedTime?: string; section?: string; tags?: string[];
  socialTitle?: string; socialDescription?: string; keywords?: string[];
}): Metadata {
  const canonical = input.canonical ? absoluteUrl(input.canonical) : absoluteUrl(input.path);
  const image = input.image ? [{url: absoluteUrl(input.image), alt: input.imageAlt || input.title}] : undefined;
  const flags = input.robots || {};
  const index = !flags.noindex, follow = !flags.nofollow;
  return {
    title: {absolute: input.title},
    description: input.description || undefined,
    keywords: input.keywords?.length ? input.keywords : undefined,
    alternates: {canonical},
    robots: {
      index, follow, noarchive: flags.noarchive || undefined, noimageindex: flags.noimageindex || undefined, nosnippet: flags.nosnippet || undefined,
      googleBot: {index, follow, noimageindex: flags.noimageindex || undefined, 'max-image-preview': 'large', 'max-snippet': flags.nosnippet ? 0 : -1, 'max-video-preview': -1},
    },
    openGraph: {
      type: input.type || 'website', siteName, locale: 'en_IN', url: canonical,
      title: input.socialTitle || input.title, description: input.socialDescription || input.description || undefined, images: image,
      ...(input.type === 'article' ? {publishedTime: input.publishedTime || undefined, modifiedTime: input.modifiedTime, section: input.section || undefined, tags: input.tags} : {}),
    },
    twitter: {card: image ? 'summary_large_image' : 'summary', title: input.socialTitle || input.title, description: input.socialDescription || input.description || undefined, images: image?.map(item => item.url)},
  };
}
