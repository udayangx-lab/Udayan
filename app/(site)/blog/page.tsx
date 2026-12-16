import type {Metadata} from 'next';
import BlogIndex from '@/components/blog/blog-index';
import {readSeo} from '@/lib/server/seo';
import {fillTitle} from '@/lib/seo';
import {pageMetadata} from '@/lib/page-metadata';

type Search = {searchParams: Promise<Record<string, string | string[] | undefined>>};
const read = async (searchParams: Search['searchParams']) => {
  const params = await searchParams;
  const page = Math.max(1, Math.min(500, Number(params.page) || 1));
  const tag = typeof params.tag === 'string' ? params.tag.slice(0, 60) : '';
  return {page, tag};
};

export async function generateMetadata({searchParams}: Search): Promise<Metadata> {
  const [{page, tag}, seo] = await Promise.all([read(searchParams), readSeo()]);
  const title = fillTitle(seo.blog.title, {title: 'Blog', separator: seo.separator}) + (page > 1 ? ` ${seo.separator} Page ${page}` : '');
  // Tag listings are thin and overlap the categories, so they stay out of Google (Rank Math's default too).
  return pageMetadata({title, description: seo.blog.description, path: page > 1 ? `/blog?page=${page}` : '/blog', image: seo.defaultImage, robots: {noindex: Boolean(tag)}});
}

export default async function Blog({searchParams}: Search) {
  const {page, tag} = await read(searchParams);
  return <BlogIndex page={page} tag={tag || undefined}/>;
}
