import {postImage} from '@/lib/post-cover';
import {fail, handle, ok, preflight} from '@/lib/server/app/http';
import {getPostBySlug} from '@/lib/server/posts';
import {playerFor} from '@/lib/server/narration';
import {isLive} from '@/lib/blog';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

export const GET = handle(async (_request, {params}) => {
  const post = await getPostBySlug('post', (await params).slug);
  if (!post || !isLive(post)) return fail('This story is no longer available.', 404);
  const player = await playerFor(post).catch(() => null);
  return ok({slug: post.slug, title: post.title, excerpt: post.excerpt, cover: postImage(post), category: post.category, author: post.author, at: post.publishedAt || post.createdAt,
    minutes: Math.max(1, Math.round(post.words / 200)), body: post.body, faq: post.seo.faq, audio: player ? {src: player.src, durationMs: player.durationMs} : null});
});
