import {Rss} from 'lucide-react';
import {MotionLink as Link} from '@/components/site-motion';
import ShapeDivider from '@/components/shape-divider';
import JsonLd from '@/components/json-ld';
import PostCard from './post-card';
import {liveCategories, livePosts} from '@/lib/server/posts';
import {readSeo} from '@/lib/server/seo';
import {categoryPath, postPath} from '@/lib/blog';
import {absoluteUrl, siteName} from '@/lib/seo';
import {breadcrumbs} from '@/lib/structured-data';
import {HeadingBalloons} from '@/components/anniversary-balloons';

/** The blog home, a category archive, or a tag listing. */
export default async function BlogIndex({page, category, tag}: {page: number; category?: string; tag?: string}) {
  const seo = await readSeo();
  const perPage = seo.blog.perPage;
  const [{total, posts}, categories] = await Promise.all([livePosts({category, tag, page, perPage}), liveCategories()]);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const base = category ? categoryPath(category) : '/blog';
  const href = (n: number) => n <= 1 ? base + (tag ? `?tag=${encodeURIComponent(tag)}` : '') : `${base}?${new URLSearchParams({...(tag ? {tag} : {}), page: String(n)})}`;
  const [featured, ...rest] = page === 1 && !tag ? posts : [undefined, ...posts];
  const heading = category ? category : tag ? `#${tag}` : seo.blog.heading;
  const list = {'@context': 'https://schema.org', '@type': 'Blog', name: `${siteName} blog`, url: absoluteUrl('/blog'),
    blogPost: posts.map(post => ({'@type': 'BlogPosting', headline: post.title, url: absoluteUrl(postPath(post)), datePublished: post.publishedAt || post.createdAt, image: post.cover ? absoluteUrl(post.cover) : undefined}))};
  return <>
    <JsonLd data={breadcrumbs(category ? [{name: 'Blog', path: '/blog'}, {name: category, path: base}] : [{name: 'Blog', path: '/blog'}])}/>
    <JsonLd data={list}/>
    <section className="page-heading"><span className="page-heading-decor" aria-hidden="true"><i/><i/><i/><HeadingBalloons/></span><div className="container">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span>{category || tag ? <><Link href="/blog">Blog</Link><span>/</span><span aria-current="page">{heading}</span></> : <span aria-current="page">Blog</span>}</nav>
      <span className="eyebrow">{category ? 'CATEGORY' : tag ? 'TAG' : 'THE UDAYAN BLOG'}</span>
      <h1>{heading}</h1>
      <p>{category ? `Posts about ${category.toLowerCase()} from Udayan Cinema in Sheoraphuli and Tarakeswar.` : tag ? `Posts tagged ${tag}.` : seo.blog.intro}</p>
    </div><ShapeDivider shape="wave" side="bottom"/></section>
    <div className="container page-content blog-index">
      {categories.length > 0 && <nav className="blog-categories" aria-label="Categories">
        <Link href="/blog" aria-current={!category && !tag ? 'page' : undefined}>All posts</Link>
        {categories.map(item => <Link key={item.category} href={categoryPath(item.category)} aria-current={item.category === category ? 'page' : undefined}>{item.category}<span>{item.count}</span></Link>)}
        <a href="/blog/feed.xml" className="blog-rss" aria-label="RSS feed"><Rss size={15}/>RSS</a>
      </nav>}
      {!posts.length && <p className="blog-empty">{page > 1 ? 'There are no more posts.' : 'New stories are on their way. Check back soon.'}</p>}
      {featured && <PostCard post={featured} featured/>}
      {rest.length > 0 && <div className="post-grid">{rest.filter(Boolean).map(post => <PostCard key={post!.id} post={post!}/>)}</div>}
      {pages > 1 && <nav className="blog-pagination" aria-label="Blog pages">
        {page > 1 ? <Link href={href(page - 1)} rel="prev">← Newer posts</Link> : <span/>}
        <span>Page {page} of {pages}</span>
        {page < pages ? <Link href={href(page + 1)} rel="next">Older posts →</Link> : <span/>}
      </nav>}
    </div>
  </>;
}
