// The spoken version of a post, as MP3. Supports byte ranges, which Safari and iPhones need to play
// and seek audio at all.
import {getPostBySlug} from '@/lib/server/posts';
import {postAudio} from '@/lib/server/narration';
import {isLive} from '@/lib/blog';

async function find(file: string) {
  const post = await getPostBySlug('post', file.replace(/\.mp3$/, ''));
  if (!post || !isLive(post) || post.options.audio === false) return null;
  return await postAudio(post.id);
}

const headers = (length: number) => ({
  'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': String(length),
  // The address carries ?v=<recording>, so a new recording is a new address.
  'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800', 'X-Robots-Tag': 'noindex',
});

export async function GET(request: Request, {params}: {params: Promise<{file: string}>}) {
  const audio = await find((await params).file);
  if (!audio) return new Response('Not found', {status: 404});
  const {bytes} = audio;
  const range = request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range) return new Response(new Uint8Array(bytes), {headers: headers(bytes.length)});
  let start = range[1] ? Number(range[1]) : bytes.length - Number(range[2]);
  let end = range[1] && range[2] ? Number(range[2]) : bytes.length - 1;
  start = Math.max(0, start); end = Math.min(end, bytes.length - 1);
  if (start > end || start >= bytes.length) return new Response(null, {status: 416, headers: {'Content-Range': `bytes */${bytes.length}`}});
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), {status: 206, headers: {...headers(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${bytes.length}`}});
}

export async function HEAD(request: Request, context: {params: Promise<{file: string}>}) {
  const response = await GET(request, context);
  return new Response(null, {status: response.status, headers: response.headers});
}
