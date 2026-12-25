import {ArrowUpRight, CalendarDays, Clock, Pencil, RefreshCw, Ticket} from 'lucide-react';
import {MotionLink as Link} from '@/components/site-motion';
import ShapeDivider from '@/components/shape-divider';
import JsonLd from '@/components/json-ld';
import {BookingLink} from '@/components/site-shell';
import RichContent from './rich-content';
import PostCard from './post-card';
import {relatedPosts} from '@/lib/server/posts';
import {postDescription} from '@/lib/server/post-seo';
import {readSeo} from '@/lib/server/seo';
import {categoryPath, countWords, docHeadings, docText, isScheduled, postPath, readingMinutes, type Post} from '@/lib/blog';
import {absoluteUrl, fillTitle} from '@/lib/seo';
import {articleSchema, breadcrumbs, faqPage} from '@/lib/structured-data';
import CoverArt from './cover-art';
import {postImage} from '@/lib/post-cover';
import {after} from 'next/server';
import ListenPlayer from './listen-player';
import {playerFor, queueNarration} from '@/lib/server/narration';
import {HeadingBalloons} from '@/components/anniversary-balloons';

export const postDate = (value: string) => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric'}).format(new Date(value));

export default async function PostView({post, preview = false}: {post: Post; preview?: boolean}) {
  const isPost = post.kind === 'post';
  const seo = await readSeo();
  const words = countWords(docText(post.body));
  const headings = docHeadings(post.body).filter(heading => heading.level <= 3);
  const showToc = post.options.toc && headings.length >= 2;
  const url = absoluteUrl(postPath(post));
  const published = post.publishedAt || post.createdAt;
  const updated = Date.parse(post.updatedAt) - Date.parse(published) > 864e5;
  const crumbName = post.seo.breadcrumb || post.title;
  const trail = isPost ? [{name: 'Blog', path: '/blog'}, ...(post.category ? [{name: post.category, path: categoryPath(post.category)}] : []), {name: crumbName, path: postPath(post)}] : [{name: crumbName, path: postPath(post)}];
  const related = isPost ? await relatedPosts(post) : [];
  const player = isPost ? await playerFor(post) : null;
  // Published posts without an up-to-date recording (new, edited or just deployed) get one in the background.
  if (isPost && !preview) after(() => queueNarration(post).catch(() => {}));
  const audioLd = player ? {audio: {'@type': 'AudioObject', name: `Listen: ${post.title}`, contentUrl: absoluteUrl(player.src), encodingFormat: 'audio/mpeg',
    duration: `PT${Math.floor(player.durationMs / 60000)}M${Math.round(player.durationMs / 1000) % 60}S`}} : {};
  const title = fillTitle(post.seo.title || '%title% %sep% %sitename%', {title: post.title, category: post.category, separator: seo.separator});
  const share = encodeURIComponent(url), shareText = encodeURIComponent(post.title);
  const toc = showToc && <nav className="post-toc" aria-label="On this page"><span className="eyebrow">ON THIS PAGE</span><ol>
    {headings.map(heading => <li key={heading.id} className={heading.level === 3 ? 'sub' : undefined}><a href={'#' + heading.id}>{heading.text}</a></li>)}</ol></nav>;

  const article = articleSchema(post, {title, description: postDescription(post), image: isPost ? postImage(post) : post.cover || post.seo.socialImage, words});
  return <>
    <JsonLd data={breadcrumbs(trail)}/>
    <JsonLd data={article && {...article, ...audioLd}}/>
    <JsonLd data={faqPage(post.seo.faq)}/>
    {preview && <div className="post-preview-bar" role="status"><span>Preview · this {isPost ? 'post' : 'page'} is {isScheduled(post) ? `scheduled for ${postDate(post.publishedAt!)}` : post.deletedAt ? 'in the Trash' : 'a draft'} and hidden from visitors and Google.</span>
      <a href={`/admin/${isPost ? 'blog' : 'pages'}/${post.id}`}><Pencil size={15}/>Back to the editor</a></div>}
    <section className="page-heading post-heading"><span className="page-heading-decor" aria-hidden="true"><i/><i/><i/><HeadingBalloons/></span><div className="container">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link>{trail.map((item, index) => <span key={item.path} className="crumb"><span>/</span>{index < trail.length - 1 ? <Link href={item.path}>{item.name}</Link> : <span aria-current="page">{item.name}</span>}</span>)}</nav>
      {isPost && post.category && <Link className="post-category" href={categoryPath(post.category)}>{post.category}</Link>}
      <h1>{post.title}</h1>
      {post.excerpt && <p>{post.excerpt}</p>}
      {isPost && <div className="post-meta">
        <span><CalendarDays size={16}/><time dateTime={published}>{postDate(published)}</time></span>
        {updated && <span><RefreshCw size={15}/>Updated <time dateTime={post.updatedAt}>{postDate(post.updatedAt)}</time></span>}
        <span><Clock size={16}/>{readingMinutes(words)} min read</span>
        {post.author && <span>By {post.author}</span>}
      </div>}
    </div><ShapeDivider shape="wave" side="bottom"/></section>

    <div className={`container post-layout${isPost ? '' : ' page-layout'}`}>
      <article className="post-article">
        {player && <ListenPlayer src={player.src} durationMs={player.durationMs} title={post.title} image={absoluteUrl(postImage(post))}/>}
        {post.cover ? <figure className="post-cover"><img src={post.cover} alt={post.coverAlt || post.title} fetchPriority="high"/></figure>
          : isPost && <figure className="post-cover generated"><CoverArt post={post} variant="hero"/></figure>}
        {showToc && <details className="post-toc-mobile"><summary>On this page</summary>{toc}</details>}
        <div className="rich"><RichContent doc={post.body}/></div>
        {post.seo.faq.some(item => item.question && item.answer) && <section className="post-faq faq" aria-labelledby="post-faq">
          <span className="eyebrow">GOOD TO KNOW</span><h2 id="post-faq">Frequently asked questions</h2>
          {post.seo.faq.filter(item => item.question && item.answer).map(item => <details key={item.id}><summary>{item.question}<span>+</span></summary><p>{item.answer}</p></details>)}
        </section>}
        {isPost && post.tags.length > 0 && <ul className="post-tags" aria-label="Tags">{post.tags.map(tag => <li key={tag}><Link href={`/blog?tag=${encodeURIComponent(tag)}`}>#{tag}</Link></li>)}</ul>}
        {isPost && <div className="post-share"><span>Share</span>
          <a href={`https://wa.me/?text=${shareText}%20${share}`} target="_blank" rel="noopener nofollow">WhatsApp</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${share}`} target="_blank" rel="noopener nofollow">Facebook</a>
          <a href={`https://x.com/intent/post?url=${share}&text=${shareText}`} target="_blank" rel="noopener nofollow">X</a>
        </div>}
        <div className="inline-cta post-cta"><div><h2>Watch it on the big screen.</h2><p>See today’s shows in Sheoraphuli and Tarakeswar and pick your seats on District.</p></div>
          <div className="post-cta-actions"><BookingLink><Ticket size={17}/>Book a ticket</BookingLink><Link className="button outline-light" href="/movies"><CalendarDays size={17}/>See showtimes</Link></div></div>
      </article>
      {isPost && <aside className="post-aside">
        {toc}
        <div className="post-aside-card"><Ticket size={22}/><h3>Now showing at Udayan</h3><p>Dolby 7.1, 2K laser and recliners in Sheoraphuli and Tarakeswar.</p><Link className="text-link" href="/movies">See showtimes<ArrowUpRight size={16}/></Link></div>
      </aside>}
    </div>

    {related.length > 0 && <section className="container post-related" aria-labelledby="related-heading">
      <div className="section-head"><div><span className="eyebrow">KEEP READING</span><h2 id="related-heading">More from the blog</h2></div><Link className="text-link" href="/blog">All posts<ArrowUpRight size={16}/></Link></div>
      <div className="post-grid">{related.map(item => <PostCard key={item.id} post={item}/>)}</div>
    </section>}
  </>;
}
