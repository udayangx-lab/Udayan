import type {Metadata} from 'next';
import {can, getAdmin} from './auth';
import {getPostBySlug} from './posts';
import {readSeo} from './seo';
import {isLive, postPath, summary, type Post, type PostKind} from '@/lib/blog';
import {fillTitle} from '@/lib/seo';
import {pageMetadata} from '@/lib/page-metadata';
import {postImage} from '@/lib/post-cover';

/** A live post, or (for a signed-in editor) a draft or scheduled one shown as a preview. */
export async function visiblePost(kind: PostKind, slug: string) {
  const post = await getPostBySlug(kind, slug);
  if (!post) return null;
  if (isLive(post)) return {post, preview: false};
  const admin = await getAdmin();
  return admin && can(admin, 'content') ? {post, preview: true} : null;
}

export const postDescription = (post: Post) => post.seo.description || post.excerpt || summary(post.body);

export async function postMetadata(post: Post, preview = false): Promise<Metadata> {
  const seo = await readSeo();
  const title = fillTitle(post.seo.title || '%title% %sep% %sitename%', {title: post.title, category: post.category, separator: seo.separator});
  return pageMetadata({
    title, description: postDescription(post), path: postPath(post), canonical: post.seo.canonical,
    image: post.seo.socialImage || (post.kind === 'post' ? postImage(post) : post.cover || seo.defaultImage), imageAlt: post.coverAlt,
    robots: {noindex: post.seo.noindex || preview, nofollow: post.seo.nofollow, noarchive: post.seo.noarchive, noimageindex: post.seo.noimageindex, nosnippet: post.seo.nosnippet},
    type: post.kind === 'post' ? 'article' : 'website', publishedTime: post.publishedAt || post.createdAt, modifiedTime: post.updatedAt,
    section: post.category, tags: post.tags, socialTitle: post.seo.socialTitle, socialDescription: post.seo.socialDescription, keywords: post.seo.keywords,
  });
}
