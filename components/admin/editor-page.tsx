import {notFound} from 'next/navigation';
import {requireAdmin} from '@/lib/server/auth';
import {getPost, listRevisions, postCategories, usedKeywords} from '@/lib/server/posts';
import {readSeo} from '@/lib/server/seo';
import {getNarration} from '@/lib/server/narration';
import PostEditor from './editor/post-editor';
import type {PostKind} from '@/lib/blog';

/** Loads everything the editor needs for a new or existing post or page. */
export default async function EditorPage({kind, id}: {kind: PostKind; id?: string}) {
  await requireAdmin('content');
  const post = id ? await getPost(Number(id)) : null;
  if (id && (!post || post.kind !== kind)) notFound();
  const [categories, used, revisions, seo, narration] = await Promise.all([postCategories(), usedKeywords(), post ? listRevisions(post.id) : [], readSeo(), post ? getNarration(post.id) : null]);
  return <PostEditor key={post?.id ?? 'new'} kind={kind} post={post} categories={categories} separator={seo.separator} narration={narration}
    used={used.map(item => ({id: item.id, keyword: item.keyword, title: item.title}))}
    revisions={revisions.map(revision => ({id: revision.id, savedBy: revision.savedBy, createdAt: revision.createdAt}))}/>;
}
