import {allLive} from '@/lib/server/posts';
import {readSeo} from '@/lib/server/seo';
import {postPath, summary} from '@/lib/blog';
import {absoluteUrl, siteName, siteUrl} from '@/lib/seo';
import {postImage} from '@/lib/post-cover';

const xml = (value: string) => value.replace(/[<>&'"]/g, c => ({'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'}[c]!));

export const dynamic = 'force-dynamic';

// RSS 2.0 for feed readers, Google News and anyone who wants new posts as they appear.
export async function GET() {
  const [posts, seo] = await Promise.all([allLive('post'), readSeo()]);
  const items = posts.filter(post => !post.seo.noindex).slice(0, 50).map(post => `
    <item>
      <title>${xml(post.title)}</title>
      <link>${absoluteUrl(postPath(post))}</link>
      <guid isPermaLink="true">${absoluteUrl(postPath(post))}</guid>
      <pubDate>${new Date(post.publishedAt || post.createdAt).toUTCString()}</pubDate>
      ${post.category ? `<category>${xml(post.category)}</category>` : ''}
      <description>${xml(post.seo.description || post.excerpt || summary(post.body, 300))}</description>
      <enclosure url="${xml(absoluteUrl(postImage(post)))}" type="${!post.cover || post.cover.endsWith('.png') ? 'image/png' : post.cover.endsWith('.webp') ? 'image/webp' : 'image/jpeg'}" length="0"/>
    </item>`).join('');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(siteName)} blog</title>
    <link>${siteUrl}/blog</link>
    <atom:link href="${siteUrl}/blog/feed.xml" rel="self" type="application/rss+xml"/>
    <description>${xml(seo.blog.description)}</description>
    <language>en-IN</language>
    ${posts[0] ? `<lastBuildDate>${new Date(posts[0].updatedAt).toUTCString()}</lastBuildDate>` : ''}${items}
  </channel>
</rss>`;
  return new Response(body, {headers: {'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600'}});
}
