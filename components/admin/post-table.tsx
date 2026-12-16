import Link from 'next/link';
import {Copy, ExternalLink, Pencil, RotateCcw, Trash2} from 'lucide-react';
import {ScoreBadge} from './editor/seo-parts';
import {SubmitButton} from './controls';
import {deletePostAction, duplicatePostAction, restorePostAction, trashPostAction} from '@/app/admin/blog-actions';
import {isLive, isScheduled, postPath, type Post} from '@/lib/blog';

const date = (value: string) => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit'}).format(new Date(value));

export default function PostTable({posts, views, trash = false}: {posts: Post[]; views: Record<string, number>; trash?: boolean}) {
  if (!posts.length) return <p className="admin-empty">{trash ? 'The Trash is empty.' : 'Nothing here yet.'}</p>;
  const base = posts[0].kind === 'post' ? '/admin/blog' : '/admin/pages';
  return <div className="admin-table-wrap"><table className="admin-table post-table">
    <thead><tr><th>Title</th><th>SEO</th><th>Focus keyword</th>{posts[0].kind === 'post' && <th>Category</th>}<th>Status</th><th>Views (30 days)</th><th><span className="sr-only">Actions</span></th></tr></thead>
    <tbody>{posts.map(post => {
      const status = post.deletedAt ? 'Trash' : isScheduled(post) ? 'Scheduled' : isLive(post) ? 'Published' : 'Draft';
      const hidden = <><input type="hidden" name="id" value={post.id}/><input type="hidden" name="kind" value={post.kind}/></>;
      return <tr key={post.id}>
        <td><Link href={`${base}/${post.id}`} className="post-table-title">{post.title || 'Untitled'}</Link><span>{postPath(post)}{post.seo.noindex && <em className="admin-badge spam">noindex</em>}{post.seo.pillar && <em className="admin-badge">pillar</em>}</span></td>
        <td><ScoreBadge score={post.score} size="small"/></td>
        <td>{post.seo.keywords[0] || <span className="admin-footnote">Not set</span>}</td>
        {post.kind === 'post' && <td>{post.category || '—'}</td>}
        <td><span className={`post-status ${status.toLowerCase()}`}>{status}</span><span>{date(post.publishedAt && status !== 'Draft' ? post.publishedAt : post.updatedAt)}</span></td>
        <td>{isLive(post) ? (views[postPath(post)] || 0).toLocaleString('en-IN') : '—'}</td>
        <td><div className="admin-row-tools">
          {trash ? <>
            <form action={restorePostAction}>{hidden}<SubmitButton className="admin-button small" pending="…"><RotateCcw size={14}/>Restore</SubmitButton></form>
            <form action={deletePostAction}>{hidden}<SubmitButton className="admin-button small danger" pending="…" confirm={`Delete “${post.title}” permanently? This can’t be undone.`}><Trash2 size={14}/>Delete</SubmitButton></form>
          </> : <>
            <Link href={`${base}/${post.id}`} aria-label={`Edit ${post.title}`} title="Edit"><Pencil size={16}/></Link>
            {isLive(post) && <a href={postPath(post)} target="_blank" rel="noreferrer" aria-label={`View ${post.title}`} title="View"><ExternalLink size={16}/></a>}
            <form action={duplicatePostAction}>{hidden}<button type="submit" aria-label={`Duplicate ${post.title}`} title="Duplicate"><Copy size={16}/></button></form>
            <form action={trashPostAction}>{hidden}<SubmitButton className="" pending="…" confirm={`Move “${post.title}” to the Trash?`}><Trash2 size={16}/></SubmitButton></form>
          </>}
        </div></td>
      </tr>;
    })}</tbody>
  </table></div>;
}
