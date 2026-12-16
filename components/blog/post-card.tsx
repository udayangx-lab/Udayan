import {Clock} from 'lucide-react';
import {MotionLink as Link} from '@/components/site-motion';
import {postPath, readingMinutes, summary, type Post} from '@/lib/blog';

const short = (value: string) => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric'}).format(new Date(value));

export default function PostCard({post, featured = false}: {post: Post; featured?: boolean}) {
  const date = post.publishedAt || post.createdAt;
  return <article className={`post-card${featured ? ' featured' : ''}`}>
    <Link href={postPath(post)} className="post-card-image" tabIndex={-1} aria-hidden="true">
      {post.cover ? <img src={post.cover} alt="" loading={featured ? undefined : 'lazy'}/> : <span className="post-card-fallback">UDAYAN<b>CINEMA</b></span>}
    </Link>
    <div className="post-card-body">
      {post.category && <span className="post-category small">{post.category}</span>}
      <h3><Link href={postPath(post)}>{post.title}</Link></h3>
      <p>{post.excerpt || summary(post.body, featured ? 220 : 130)}</p>
      <div className="post-card-meta"><time dateTime={date}>{short(date)}</time><span><Clock size={14}/>{readingMinutes(post.words)} min read</span></div>
    </div>
  </article>;
}
