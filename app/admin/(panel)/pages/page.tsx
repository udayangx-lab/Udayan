import type {Metadata} from 'next';
import Link from 'next/link';
import {ExternalLink, PenLine, Plus, Search} from 'lucide-react';
import {requireAdmin} from '@/lib/server/auth';
import {countPosts, listPosts, viewsByPath} from '@/lib/server/posts';
import {analyzeAllBuiltin} from '@/lib/server/builtin-analysis';
import Notice from '@/components/admin/notice';
import PostTable from '@/components/admin/post-table';
import {ScoreBadge} from '@/components/admin/editor/seo-parts';
import {builtinPath} from '@/lib/seo';

export const metadata: Metadata = {title: 'Pages'};
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const contentSection: Record<string, string> = {home: 'home-hero', experience: 'experience', about: 'about', contact: 'contact', 'dpd-cafe': 'cafe', advertisement: 'advertising', gallery: 'gallery', career: 'career'};

export default async function Pages({searchParams}: {searchParams: SearchParams}) {
  await requireAdmin('content');
  const trash = (await searchParams).view === 'trash';
  const [builtins, custom, counts, views] = await Promise.all([
    analyzeAllBuiltin(),
    listPosts({kind: 'page', view: trash ? 'trash' : 'all'}), countPosts('page'), viewsByPath('/'),
  ]);
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">WEBSITE</span><h1>Pages</h1>
      <p className="admin-subtitle">Search settings and scores for every page, and your own extra pages, such as landing pages for each town you serve.</p></div>
      <Link className="admin-button primary" href="/admin/pages/new"><Plus size={16}/>New page</Link></header>
    <Notice searchParams={searchParams}/>
    <section className="admin-panel">
      <div className="admin-panel-head"><h2>Website pages</h2><span className="admin-footnote">Scores check the live page. Open one to see each check.</span></div>
      <div className="admin-table-wrap"><table className="admin-table post-table">
        <thead><tr><th>Page</th><th>SEO</th><th>Focus keyword</th><th>Title in Google</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{builtins.map(({page, settings, analysis, sample}) => <tr key={page}>
          <td><Link href={`/admin/pages/site/${page}`} className="post-table-title">{page === 'home' ? 'Home' : settings.heading}</Link><span>{builtinPath(page)}{settings.noindex && <em className="admin-badge spam">noindex</em>}</span></td>
          <td>{sample.ok ? <ScoreBadge score={analysis.score} size="small"/> : <span className="admin-footnote">—</span>}</td>
          <td>{settings.keyword || <span className="admin-footnote">Not set</span>}</td>
          <td className="post-table-seo">{settings.resolvedTitle}<span>{views[builtinPath(page)] ? `${views[builtinPath(page)].toLocaleString('en-IN')} views in 30 days` : ''}</span></td>
          <td><div className="admin-row-tools">
            <Link href={`/admin/pages/site/${page}`} title="SEO settings" aria-label={`SEO settings for ${settings.heading}`}><Search size={16}/></Link>
            <Link href={`/admin/content/${contentSection[page] || 'page-' + page}`} title="Edit the words and photos" aria-label={`Edit content of ${settings.heading}`}><PenLine size={16}/></Link>
            <a href={builtinPath(page)} target="_blank" rel="noreferrer" title="View" aria-label={`View ${settings.heading}`}><ExternalLink size={16}/></a>
          </div></td>
        </tr>)}</tbody>
      </table></div>
    </section>
    <section className="admin-panel">
      <div className="admin-panel-head"><h2>Your pages</h2>
        <nav className="admin-seg small" aria-label="Filter pages"><Link href="/admin/pages" aria-current={!trash ? 'page' : undefined}>All <span>{counts.all}</span></Link><Link href="/admin/pages?view=trash" aria-current={trash ? 'page' : undefined}>Trash <span>{counts.trash}</span></Link></nav></div>
      {!custom.length && !trash ? <div className="admin-empty"><p>Create pages like “Cinema hall in Serampore” or “Movies in Tarakeswar” to rank for each town near you. They get the same editor and SEO tools as the blog.</p>
        <Link className="admin-button" href="/admin/pages/new"><Plus size={16}/>Create a page</Link></div>
        : <PostTable posts={custom} views={views} trash={trash}/>}
    </section>
  </>;
}
