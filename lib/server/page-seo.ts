import type {Metadata} from 'next';
import {readContent} from './content';
import {readSeo} from './seo';
import {builtinPath, builtinSeo, type BuiltinPage} from '@/lib/seo';
import {pageMetadata} from '@/lib/page-metadata';

/** Metadata for a built-in page from Admin → Pages (falling back to the tuned defaults). */
export async function builtinMetadata(page: BuiltinPage): Promise<Metadata> {
  const [content, seo] = await Promise.all([readContent(), readSeo()]);
  const settings = builtinSeo(page, seo, content);
  return pageMetadata({
    title: settings.resolvedTitle, description: settings.description, path: builtinPath(page), canonical: settings.canonical,
    image: settings.image || seo.defaultImage, robots: {noindex: settings.noindex},
  });
}
