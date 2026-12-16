import {coverArt, coverMotif} from '@/lib/post-cover';
import type {Post} from '@/lib/blog';

type CoverPost = Pick<Post, 'id' | 'slug' | 'title' | 'category' | 'tags' | 'cover' | 'updatedAt' | 'seo'>;

/** The generated banner used while a post has no featured image. */
export default function CoverArt({post, variant = 'card'}: {post: CoverPost; variant?: 'card' | 'hero'}) {
  // On the post page the banner stands in for the featured image, so it is labelled; on cards it is decoration.
  const label = variant === 'hero' ? {role: 'img', 'aria-label': post.title} : {'aria-hidden': true};
  return <div className={`cover-art ${variant}${post.title.length > 64 ? ' long' : ''}`} data-motif={coverMotif(post)} {...label}>
    <svg viewBox="0 0 1200 630" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"
      dangerouslySetInnerHTML={{__html: coverArt(post, `cv${post.id}${variant[0]}`)}}/>
    <div className="cover-art-text" aria-hidden="true">
      {post.category && <span className="cover-art-chip">{post.category}</span>}
      <strong>{post.title}</strong>
      <em>UDAYAN CINEMA<i/><span>Sheoraphuli · Tarakeswar</span></em>
    </div>
  </div>;
}
