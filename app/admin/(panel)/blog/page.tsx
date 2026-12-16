import type {Metadata} from 'next';
import Link from 'next/link';
import {ExternalLink, Plus} from 'lucide-react';
import {requireAdmin} from '@/lib/server/auth';
import {countPosts, listPosts, postCategories, viewsByPath} from '@/lib/server/posts';
import Notice from '@/components/admin/notice';
import PostTable from '@/components/admin/post-table';
import {after} from 'next/server';
import {syncNarrations} from '@/lib/server/narration';

export const metadata: Metadata = {title: 'Blog'};
type Search = Promise<Record<string, string | string[] | undefined>>;
const views = ['all', 'published', 'scheduled', 'draft', 'trash'] as const;
const labels = {all: 'All', published: 'Published', scheduled: 'Scheduled', draft: 'Drafts', trash: 'Trash'};

export default async function Blog({searchParams}: {searchParams: Search}) {
  await requireAdmin('content');
  // Keeps every published post's audio version up to date (new posts, edits, a new voice, a fresh deploy).
  after(() => syncNarrations().catch(error => console.error('Narration sync failed:', error)));
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === 'string' ? params[key] as string : '';
  const view = views.find(item => item === value('view')) || 'all';
  const [posts, counts, categories, pageViews] = await Promise.all([
    listPosts({kind: 'post', view, search: value('q'), category: value('category')}), countPosts('post'), postCategories(), viewsByPath('/blog/')]);
  const scored = posts.filter(post => !post.deletedAt);
  const average = scored.length ? Math.round(scored.reduce((sum, post) => sum + post.score, 0) / scored.length) : 0;
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">WEBSITE</span><h1>Blog</h1>
      <p className="admin-subtitle">Write posts that answer what people in Hooghly search for. Each post gets its own SEO score.</p></div>
      <div className="admin-actions"><a className="admin-button" href="/blog" target="_blank" rel="noreferrer"><ExternalLink size={16}/>View blog</a>
        <Link className="admin-button primary" href="/admin/blog/new"><Plus size={16}/>New post</Link></div></header>
    <Notice searchParams={searchParams}/>
    <div className="admin-stats post-stats">
      <div className="admin-stat"><span>Published</span><b>{counts.published}</b></div>
      <div className="admin-stat"><span>Drafts</span><b>{counts.draft}</b></div>
      <div className="admin-stat"><span>Scheduled</span><b>{counts.scheduled}</b></div>
      <div className="admin-stat"><span>Average SEO score</span><b>{scored.length ? `${average}/100` : '—'}</b></div>
    </div>
    <nav className="admin-seg" aria-label="Filter posts">{views.map(item => <Link key={item} href={item === 'all' ? '/admin/blog' : `/admin/blog?view=${item}`} aria-current={view === item ? 'page' : undefined}>{labels[item]} <span>{counts[item]}</span></Link>)}</nav>
    <form className="admin-filters" role="search">
      {view !== 'all' && <input type="hidden" name="view" value={view}/>}
      {categories.length > 0 && <label>Category<select name="category" defaultValue={value('category')}><option value="">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>}
      <label className="grow">Search<input type="search" name="q" defaultValue={value('q')} placeholder="Title, address or focus keyword"/></label>
      <button type="submit" className="admin-button">Apply</button>
    </form>
    <section className="admin-panel"><PostTable posts={posts} views={pageViews} trash={view === 'trash'}/></section>
  </>;
}
