import type {Metadata} from 'next';
import BlogIndex from '@/components/blog/blog-index';
import {liveCategories} from '@/lib/server/posts';
import {readSeo} from '@/lib/server/seo';
import {missing} from '@/lib/server/not-found';
import {categoryPath, slugify} from '@/lib/blog';
import {fillTitle} from '@/lib/seo';
import {pageMetadata} from '@/lib/page-metadata';

type Props = {params: Promise<{category: string}>; searchParams: Promise<Record<string, string | string[] | undefined>>};
async function find(params: Props['params']) {
  const {category} = await params;
  return (await liveCategories()).find(item => slugify(item.category) === category)?.category;
}

export async function generateMetadata({params, searchParams}: Props): Promise<Metadata> {
  const [category, seo, search] = await Promise.all([find(params), readSeo(), searchParams]);
  if (!category) return {title: 'Page not found', robots: {index: false}};
  const page = Math.max(1, Number(search.page) || 1);
  return pageMetadata({
    title: fillTitle(`%title% %sep% Blog %sep% %sitename%`, {title: category, separator: seo.separator}) + (page > 1 ? ` ${seo.separator} Page ${page}` : ''),
    description: `${category}: posts from Udayan Cinema, the movie theatre in Sheoraphuli and Tarakeswar, Hooghly.`,
    path: categoryPath(category) + (page > 1 ? `?page=${page}` : ''), image: seo.defaultImage,
  });
}

export default async function Category({params, searchParams}: Props) {
  const category = await find(params);
  if (!category) return missing(`/blog/category/${(await params).category}`);
  const page = Math.max(1, Math.min(500, Number((await searchParams).page) || 1));
  return <BlogIndex page={page} category={category}/>;
}
