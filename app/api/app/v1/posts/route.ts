import {postImage} from '@/lib/post-cover';
import {handle, ok, preflight} from '@/lib/server/app/http';
import {livePosts} from '@/lib/server/posts';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

export const GET = handle(async request => {
  const page = Math.min(50, Math.max(1, Number(new URL(request.url).searchParams.get('page')) || 1)), perPage = 12;
  const {total, posts} = await livePosts({page, perPage});
  return ok({more: page * perPage < total, posts: posts.map(post => ({slug: post.slug, title: post.title, excerpt: post.excerpt, cover: postImage(post), category: post.category,
    at: post.publishedAt || post.createdAt, minutes: Math.max(1, Math.round(post.words / 200))}))});
});
