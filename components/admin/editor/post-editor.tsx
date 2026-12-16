'use client';

import {useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {ArrowLeft, CalendarClock, ExternalLink, Eye, History, ImagePlus, LoaderCircle, Plus, RotateCcw, Trash2, X} from 'lucide-react';
import RichEditor from './rich-editor';
import {Checks, KeywordInput, Meter, ScoreBadge, SerpPreview, SocialPreview} from './seo-parts';
import {uploadImage} from '../upload';
import {savePost, loadRevision, trashPostAction, type SavePayload} from '@/app/admin/blog-actions';
import {defaultPostOptions, defaultPostSeo, docText, emptyDoc, postPath, slugify, type DocNode, type Faq, type Post, type PostKind, type PostOptions, type PostSeo, type SchemaType} from '@/lib/blog';
import {analyzeDraft, resolvedDescription, resolvedTitle} from '@/lib/post-analysis';
import {contains} from '@/lib/seo-analysis';
import {siteUrl} from '@/lib/seo';
import CoverArt from '@/components/blog/cover-art';
import NarrationPanel from './narration-panel';
import type {Narration} from '@/lib/server/narration';

type Revision = {id: number; savedBy: string; createdAt: string};
type State = {title: string; slug: string; excerpt: string; body: DocNode; cover: string; coverAlt: string; category: string; tags: string[];
  status: 'draft' | 'published'; publishedAt: string; author: string; seo: PostSeo; options: PostOptions};

const when = (value: string) => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}).format(new Date(value));
/** ISO → the value a datetime-local input expects, in the browser's time zone. */
const toLocal = (iso: string | null) => {if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);};
const fromLocal = (value: string) => value ? new Date(value).toISOString() : null;

export default function PostEditor({kind, post, categories, used, revisions, separator, narration}: {
  kind: PostKind; post: Post | null; categories: string[]; used: {id: number; keyword: string; title: string}[]; revisions: Revision[]; separator: string; narration: Narration | null;
}) {
  const router = useRouter();
  const label = kind === 'post' ? 'post' : 'page';
  const listHref = kind === 'post' ? '/admin/blog' : '/admin/pages';
  const [id, setId] = useState<number | null>(post?.id ?? null);
  const [state, setState] = useState<State>(() => ({
    title: post?.title ?? '', slug: post?.slug ?? '', excerpt: post?.excerpt ?? '', body: post?.body ?? emptyDoc, cover: post?.cover ?? '', coverAlt: post?.coverAlt ?? '',
    category: post?.category ?? '', tags: post?.tags ?? [], status: post?.status ?? 'draft', publishedAt: toLocal(post?.publishedAt ?? null), author: post?.author ?? '',
    seo: post?.seo ?? defaultPostSeo(kind), options: post?.options ?? defaultPostOptions(kind),
  }));
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [editorKey, setEditorKey] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState<'' | 'draft' | 'publish'>('');
  const [message, setMessage] = useState<{tone: 'ok' | 'error'; text: string} | null>(null);
  const [savedAt, setSavedAt] = useState(post?.updatedAt ?? '');
  const [live, setLive] = useState(Boolean(post && post.status === 'published' && (!post.publishedAt || Date.parse(post.publishedAt) <= Date.now()) && !post.deletedAt));
  const [side, setSide] = useState<'post' | 'seo'>('post');
  const [seoTab, setSeoTab] = useState<'general' | 'advanced' | 'schema' | 'social'>('general');
  const [backup, setBackup] = useState<{at: string; state: State} | null>(null);
  const storageKey = `udayan-editor-${kind}-${id ?? 'new'}`;
  // The first save moves a new post to its own address, which reloads this screen once: carry the message across.
  useEffect(() => {try {const flash = sessionStorage.getItem('udayan-editor-flash'); if (flash) {sessionStorage.removeItem('udayan-editor-flash'); setMessage({tone: 'ok', text: flash});}} catch {}}, []);

  const set = useCallback(<K extends keyof State>(key: K, value: State[K]) => {setState(current => ({...current, [key]: value})); setDirty(true);}, []);
  const setSeo = <K extends keyof PostSeo>(key: K, value: PostSeo[K]) => set('seo', {...state.seo, [key]: value});
  const setTitle = (title: string) => {setState(current => ({...current, title, slug: slugTouched ? current.slug : slugify(title)})); setDirty(true);};
  const onBody = useCallback((body: DocNode) => {setState(current => ({...current, body})); setDirty(true);}, []);

  // Unsaved work is kept in this browser, so a closed tab or lost connection doesn't lose it.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null') as {at: string; state: State} | null;
      if (saved && (!post || Date.parse(saved.at) > Date.parse(post.updatedAt))) setBackup(saved);
    } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => {try {localStorage.setItem(storageKey, JSON.stringify({at: new Date().toISOString(), state}));} catch {}}, 800);
    return () => clearTimeout(timer);
  }, [state, dirty, storageKey]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {if (dirty) event.preventDefault();};
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const draft = useDeferredValue(state);
  const usedKeywords = useMemo(() => used.filter(item => item.id !== id).map(item => item.keyword), [used, id]);
  const analysis = useMemo(() => analyzeDraft({kind, title: draft.title || 'Untitled', slug: draft.slug, excerpt: draft.excerpt, body: draft.body, category: draft.category, seo: draft.seo, toc: draft.options.toc, cover: draft.cover, coverAlt: draft.coverAlt}, separator, usedKeywords), [draft, kind, separator, usedKeywords]);
  const seoTitle = resolvedTitle({title: state.title || 'Untitled', category: state.category, seo: state.seo}, separator);
  const seoDescription = resolvedDescription(state);
  const path = postPath({kind, slug: state.slug || 'your-address'});
  const scheduled = state.status === 'published' && state.publishedAt && Date.parse(state.publishedAt) > Date.now();
  const clash = state.seo.keywords[0] && used.find(item => item.id !== id && item.keyword === state.seo.keywords[0].toLowerCase());

  async function save(status: 'draft' | 'published', mode: 'draft' | 'publish') {
    setSaving(mode);
    setMessage(null);
    const payload: SavePayload = {
      id, kind, title: state.title, slug: state.slug, excerpt: state.excerpt, body: state.body, cover: state.cover, coverAlt: state.coverAlt,
      category: state.category, tags: state.tags, status, publishedAt: fromLocal(state.publishedAt), author: state.author, seo: state.seo, options: state.options,
    };
    try {
      const result = await savePost(payload);
      if (!result.ok) {setMessage({tone: 'error', text: result.error}); return false;}
      try {localStorage.removeItem(storageKey); localStorage.removeItem(`udayan-editor-${kind}-new`);} catch {}
      setId(result.id);
      setState(current => ({...current, slug: result.slug, status, publishedAt: toLocal(result.publishedAt)}));
      setSlugTouched(true);
      setDirty(false);
      setSavedAt(result.updatedAt);
      setLive(result.live);
      setBackup(null);
      const text = status === 'draft' ? 'Draft saved.' : result.live ? (live ? `${label[0].toUpperCase() + label.slice(1)} updated. The website shows the new version.` : `Published! It is now live on the website.`) : 'Scheduled. It will go live at the publish time.';
      setMessage({tone: 'ok', text});
      try {sessionStorage.setItem('udayan-editor-flash', text);} catch {}
      setTimeout(() => {try {sessionStorage.removeItem('udayan-editor-flash');} catch {}}, 4000);
      if (!id) window.history.replaceState(null, '', `${listHref}/${result.id}`);
      router.refresh();
      return true;
    } catch {
      setMessage({tone: 'error', text: 'Could not reach the server. Your changes are kept in this browser; try again.'});
      return false;
    } finally {setSaving('');}
  }
  async function preview() {
    const tab = window.open('about:blank', '_blank');
    const ok = dirty || !id ? await save(state.status, 'draft') : true;
    if (!ok) {tab?.close(); return;}
    if (tab) tab.location.href = postPath({kind, slug: state.slug || slugify(state.title)});
  }
  async function restoreRevision(revisionId: number) {
    if (!window.confirm('Load this earlier version into the editor? Your current text is replaced until you save; you can always restore it from this list.')) return;
    const revision = await loadRevision(revisionId);
    if (!revision) return;
    setState(current => ({...current, title: revision.title, body: revision.body, seo: {...defaultPostSeo(kind), ...revision.seo}}));
    setEditorKey(key => key + 1);
    setDirty(true);
    setMessage({tone: 'ok', text: 'Earlier version loaded. Save to keep it.'});
  }

  const statusText = state.status === 'draft' ? 'Draft' : scheduled ? 'Scheduled' : 'Published';
  return <div className="post-editor">
    <div className="post-editor-bar">
      <Link href={listHref} className="admin-link"><ArrowLeft size={16}/>All {label}s</Link>
      <span className={`post-status ${statusText.toLowerCase()}`}>{statusText}</span>
      <span className="post-saved">{saving ? 'Saving…' : dirty ? 'Unsaved changes' : savedAt ? `Saved ${when(savedAt)}` : 'Not saved yet'}</span>
      <div className="post-editor-actions">
        {id && live && <a className="admin-button small" href={postPath({kind, slug: state.slug})} target="_blank" rel="noreferrer"><ExternalLink size={15}/>View</a>}
        <button type="button" className="admin-button small" onClick={preview} disabled={Boolean(saving)}><Eye size={15}/>Preview</button>
        {state.status === 'draft' && <button type="button" className="admin-button small" onClick={() => save('draft', 'draft')} disabled={Boolean(saving)}>{saving === 'draft' ? 'Saving…' : 'Save draft'}</button>}
        <button type="button" className="admin-button primary" onClick={() => save('published', 'publish')} disabled={Boolean(saving)}>
          {saving === 'publish' ? <><LoaderCircle size={15} className="spin"/>Saving…</> : state.status === 'published' ? 'Update' : state.publishedAt && Date.parse(state.publishedAt) > Date.now() ? 'Schedule' : 'Publish'}</button>
      </div>
    </div>
    {message && <p className={`admin-notice${message.tone === 'error' ? ' error' : ''}`} role={message.tone === 'error' ? 'alert' : 'status'}>{message.text}</p>}
    {backup && <div className="admin-notice post-backup"><span>This browser has unsaved changes from {when(backup.at)}.</span>
      <button type="button" className="admin-button small" onClick={() => {setState(backup.state); setEditorKey(key => key + 1); setDirty(true); setBackup(null);}}>Restore them</button>
      <button type="button" className="admin-link" onClick={() => {try {localStorage.removeItem(storageKey);} catch {} setBackup(null);}}>Discard</button></div>}

    <div className="post-editor-grid">
      <div className="post-editor-main">
        <textarea className="post-title-input" rows={1} value={state.title} onChange={event => setTitle(event.target.value.replace(/\s*\n\s*/g, ' '))} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} placeholder={kind === 'post' ? 'Add a title' : 'Page title'} aria-label="Title" maxLength={200}/>
        <div className="post-permalink"><span>{new URL(siteUrl).host}{kind === 'post' ? '/blog/' : '/'}</span>
          <input value={state.slug} onChange={event => {setSlugTouched(true); set('slug', event.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, '').slice(0, 80));}}
            onBlur={() => set('slug', slugify(state.slug) || slugify(state.title))} aria-label="Address (slug)" placeholder="address"/>
          {live && <small>Changing a published address adds a redirect from the old one automatically.</small>}</div>
        <RichEditor key={editorKey} initial={state.body} onChange={onBody}/>
        <section className="admin-panel post-excerpt"><label>Excerpt<small>A one- or two-sentence summary, shown under the title, on blog cards, and as the description if you leave the SEO description empty.</small>
          <textarea value={state.excerpt} onChange={event => set('excerpt', event.target.value)} rows={3} maxLength={400}/></label></section>
      </div>

      <aside className="post-editor-side">
        <div className="post-side-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={side === 'post'} onClick={() => setSide('post')}>{kind === 'post' ? 'Post' : 'Page'}</button>
          <button type="button" role="tab" aria-selected={side === 'seo'} onClick={() => setSide('seo')}>SEO <ScoreBadge score={analysis.score} size="small"/></button>
        </div>

        {side === 'post' && <div className="post-side-panels">
          <Panel title="Publish">
            <dl className="post-publish">
              <div><dt>Status</dt><dd>{statusText}{state.status === 'published' && <button type="button" className="admin-link" onClick={() => save('draft', 'draft')}>Switch to draft</button>}</dd></div>
              <div><dt>Score</dt><dd><ScoreBadge score={analysis.score} size="small"/> <button type="button" className="admin-link" onClick={() => setSide('seo')}>SEO details</button></dd></div>
            </dl>
            <label><span><CalendarClock size={15}/>Publish date & time</span><input type="datetime-local" value={state.publishedAt} onChange={event => set('publishedAt', event.target.value)}/>
              <small>{state.publishedAt ? (Date.parse(state.publishedAt) > Date.now() ? 'In the future: the post will be scheduled.' : 'The date shown on the post.') : 'Leave empty to publish now.'}</small></label>
            {kind === 'post' && <label>Author<input value={state.author} onChange={event => set('author', event.target.value)} placeholder="Udayan Cinema" maxLength={80}/><small>Empty shows Udayan Cinema as the author.</small></label>}
          </Panel>
          {kind === 'post' && <Panel title="Category & tags">
            <label>Category<input value={state.category} onChange={event => set('category', event.target.value)} list="post-categories" maxLength={60} placeholder="e.g. New releases"/>
              <datalist id="post-categories">{[...new Set([...categories, 'New releases', 'Movie reviews', 'Udayan news', 'Box office', 'Events & offers', 'Guides'])].map(item => <option key={item} value={item}/>)}</datalist></label>
            <TagInput value={state.tags} onChange={tags => set('tags', tags)}/>
          </Panel>}
          <Panel title="Featured image">
            <ImagePicker value={state.cover} onChange={value => set('cover', value)}/>
            {state.cover && <label>Alt text<input value={state.coverAlt} onChange={event => set('coverAlt', event.target.value)} maxLength={300} placeholder="Describe the image"/></label>}
            {!state.cover && kind === 'post' && <div className="post-auto-cover">
              <CoverArt post={{id: post?.id ?? 0, slug: state.slug || 'new-post', title: state.title || 'Your post title', category: state.category, tags: state.tags, cover: '', updatedAt: '', seo: state.seo}}/>
              <small>No image yet, so this banner is made for the post automatically, and used in Google and on WhatsApp too. Upload an image to replace it.</small>
            </div>}
          </Panel>
          <Panel title="Layout">
            <label className="admin-check"><input type="checkbox" checked={state.options.toc} onChange={event => set('options', {...state.options, toc: event.target.checked})}/>Show a table of contents</label>
            {kind === 'page' && <label>Show in menu<select value={state.options.menu} onChange={event => set('options', {...state.options, menu: event.target.value as PostOptions['menu']})}>
              <option value="none">Nowhere (link to it yourself)</option><option value="more">Header “More” menu</option><option value="footer">Footer</option></select></label>}
          </Panel>
          {kind === 'post' && <Panel title="Audio version">
            <NarrationPanel id={id} slug={post?.slug || state.slug} published={post?.status === 'published'} enabled={state.options.audio !== false}
              onToggle={value => set('options', {...state.options, audio: value})} initial={narration}/>
          </Panel>}
          {id && <Panel title={`Revisions (${revisions.length})`} icon={<History size={15}/>} closed>
            {revisions.length ? <ul className="post-revisions">{revisions.map((revision, index) => <li key={revision.id}><span>{when(revision.createdAt)}<small>{revision.savedBy}{index === 0 ? ' · current' : ''}</small></span>
              {index > 0 && <button type="button" className="admin-button small" onClick={() => restoreRevision(revision.id)}><RotateCcw size={14}/>Load</button>}</li>)}</ul> : <p className="admin-footnote">Each save keeps a copy here.</p>}
          </Panel>}
          {id && <form action={trashPostAction} className="post-trash" onSubmit={event => {if (!window.confirm(`Move this ${label} to the Trash? It disappears from the website.`)) event.preventDefault();}}>
            <TrashButton id={id} kind={kind}/></form>}
        </div>}

        {side === 'seo' && <div className="post-side-panels seo-panel">
          <div className="seo-panel-head"><ScoreBadge score={analysis.score} size="large"/><div><b>{analysis.score >= 80 ? 'Great SEO' : analysis.score >= 50 ? 'Good, can be better' : 'Needs work'}</b>
            <small>{analysis.checks.filter(check => check.status === 'bad').length} errors · {analysis.checks.filter(check => check.status === 'warn').length} warnings</small></div></div>
          <div className="seo-tabs" role="tablist">{(['general', 'advanced', 'schema', 'social'] as const).map(tab => <button key={tab} type="button" role="tab" aria-selected={seoTab === tab} onClick={() => setSeoTab(tab)}>{tab[0].toUpperCase() + tab.slice(1)}</button>)}</div>

          {seoTab === 'general' && <>
            <SerpPreview title={seoTitle} description={seoDescription} path={path} date={kind === 'post' && state.publishedAt ? new Intl.DateTimeFormat('en-IN', {day: 'numeric', month: 'short', year: 'numeric'}).format(new Date(state.publishedAt)) : undefined}/>
            <label>SEO title<input value={state.seo.title} onChange={event => setSeo('title', event.target.value)} maxLength={160}/>
              <Meter value={seoTitle.length} good={[30, 60]} max={70}/><small>Variables: %title% (the title), %sep% ({separator}), %sitename%, %category%, %year%.</small></label>
            <label>Meta description<textarea value={state.seo.description} onChange={event => setSeo('description', event.target.value)} rows={4} maxLength={320} placeholder={seoDescription}/>
              <Meter value={seoDescription.length} good={[120, 160]} max={175}/><small>{state.seo.description ? 'Include the focus keyword, and a reason to click.' : 'Empty: the excerpt (or the first lines) is used.'}</small></label>
            <div className="seo-field"><span>Focus keyword</span><KeywordInput value={state.seo.keywords} onChange={keywords => setSeo('keywords', keywords)}/>
              {clash && <small className="admin-field-error">Already the focus keyword of “{clash.title}”.</small>}
              {state.seo.keywords[0] && <small>Density {analysis.density}% · used {analysis.occurrences} {analysis.occurrences === 1 ? 'time' : 'times'} · {analysis.words} words</small>}
              {state.seo.keywords.slice(1).map(keyword => {const found = contains(docText(draft.body), keyword); return <small key={keyword} className={found ? 'good-text' : 'warn-text'}>“{keyword}”: {found ? 'used in the content' : 'not in the content yet'}</small>;})}
            </div>
            <Checks analysis={analysis}/>
          </>}

          {seoTab === 'advanced' && <>
            <fieldset className="seo-robots"><legend>Robots meta</legend>
              {([['noindex', 'No index', 'Keep this page out of Google.'], ['nofollow', 'No follow', 'Don’t pass ranking to the links on this page.'], ['noarchive', 'No archive', 'No cached copy in search results.'],
                ['noimageindex', 'No image index', 'Keep the images out of Google Images.'], ['nosnippet', 'No snippet', 'Show no description text in results.']] as const).map(([key, name, hint]) =>
                <label key={key} className="admin-check"><input type="checkbox" checked={state.seo[key]} onChange={event => setSeo(key, event.target.checked)}/><span><b>{name}</b><small>{hint}</small></span></label>)}
            </fieldset>
            {state.seo.noindex && <p className="admin-notice error">This {label} is set to no index: Google will not show it.</p>}
            <label>Canonical address<input value={state.seo.canonical} onChange={event => setSeo('canonical', event.target.value.trim())} placeholder={siteUrl + path}/><small>Only if the same text lives at another address. Leave empty normally.</small></label>
            <label>Breadcrumb title<input value={state.seo.breadcrumb} onChange={event => setSeo('breadcrumb', event.target.value)} maxLength={80} placeholder={state.title}/><small>A shorter name for breadcrumbs{kind === 'page' ? ' and menus' : ''}.</small></label>
            {kind === 'post' && <label className="admin-check"><input type="checkbox" checked={state.seo.pillar} onChange={event => setSeo('pillar', event.target.checked)}/><span><b>Pillar content</b><small>Your most important, in-depth guides. They get higher priority in the sitemap.</small></span></label>}
          </>}

          {seoTab === 'schema' && <>
            <label>Schema type<select value={state.seo.schema} onChange={event => setSeo('schema', event.target.value as SchemaType)}>
              <option value="BlogPosting">Blog post (recommended for posts)</option><option value="Article">Article</option><option value="NewsArticle">News article (for news and announcements)</option>
              <option value="WebPage">Web page (recommended for pages)</option><option value="none">None</option></select>
              <small>Tells Google what this is. Breadcrumbs, the cinemas and the organisation are added on every page automatically.</small></label>
            <FaqEditor value={state.seo.faq} onChange={faq => setSeo('faq', faq)}/>
          </>}

          {seoTab === 'social' && <>
            <SocialPreview title={state.seo.socialTitle || seoTitle} description={state.seo.socialDescription || seoDescription} image={state.seo.socialImage || state.cover} path={path}/>
            <label>Social title<input value={state.seo.socialTitle} onChange={event => setSeo('socialTitle', event.target.value)} maxLength={160} placeholder={seoTitle}/></label>
            <label>Social description<textarea value={state.seo.socialDescription} onChange={event => setSeo('socialDescription', event.target.value)} rows={3} maxLength={320} placeholder={seoDescription}/></label>
            <div className="seo-field"><span>Social image</span><ImagePicker value={state.seo.socialImage} onChange={value => setSeo('socialImage', value)}/><small>Best at 1200 × 630 pixels. Empty uses the featured image.</small></div>
          </>}
        </div>}
      </aside>
    </div>
  </div>;
}

function Panel({title, icon, children, closed}: {title: string; icon?: ReactNode; children: ReactNode; closed?: boolean}) {
  return <details className="admin-panel post-panel" open={!closed}><summary>{icon}{title}</summary><div className="admin-form">{children}</div></details>;
}

function TrashButton({id, kind}: {id: number; kind: PostKind}) {
  return <><input type="hidden" name="id" value={id}/><input type="hidden" name="kind" value={kind}/>
    <button type="submit" className="admin-link danger"><Trash2 size={15}/>Move to Trash</button></>;
}

function TagInput({value, onChange}: {value: string[]; onChange: (tags: string[]) => void}) {
  const [draft, setDraft] = useState('');
  const add = (raw: string) => {const next = [...value]; for (const tag of raw.split(',').map(item => item.trim().toLowerCase()).filter(Boolean)) if (!next.includes(tag) && next.length < 20) next.push(tag.slice(0, 40)); onChange(next); setDraft('');};
  return <div className="seo-field"><span>Tags</span><div className="seo-keywords tags"><ul>
    {value.map(tag => <li key={tag}>{tag}<button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter(item => item !== tag))}><X size={13}/></button></li>)}
    <li className="seo-keywords-input"><input value={draft} onChange={event => {if (event.target.value.includes(',')) add(event.target.value); else setDraft(event.target.value);}} onKeyDown={event => {if (event.key === 'Enter') {event.preventDefault(); add(draft);}}} onBlur={() => draft && add(draft)} placeholder="Add tags" aria-label="Tags"/></li>
  </ul></div><small>Separate with commas. Used for related posts.</small></div>;
}

function ImagePicker({value, onChange}: {value: string; onChange: (value: string) => void}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const choose = async (file: File) => {setBusy(true); setError(''); try {onChange(await uploadImage(file));} catch (reason) {setError((reason as Error).message);} finally {setBusy(false);}};
  return <div className="post-image-picker">
    {value ? <img src={value} alt=""/> : <span className="admin-image-empty"><ImagePlus size={22}/></span>}
    <div><label className="admin-button small">{busy ? <LoaderCircle size={14} className="spin"/> : <ImagePlus size={14}/>}{value ? 'Replace' : 'Choose image'}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={event => {const file = event.target.files?.[0]; if (file) choose(file); event.target.value = '';}}/></label>
      {value && <button type="button" className="admin-link" onClick={() => onChange('')}>Remove</button>}
      {error && <small className="admin-field-error">{error}</small>}</div>
  </div>;
}

function FaqEditor({value, onChange}: {value: Faq[]; onChange: (faq: Faq[]) => void}) {
  const update = (index: number, key: 'question' | 'answer', text: string) => onChange(value.map((item, i) => i === index ? {...item, [key]: text} : item));
  return <fieldset className="seo-faq"><legend>FAQ</legend>
    <small>Questions and answers are shown at the end of the {`page`} and marked up as FAQ schema, which can show them right in Google results.</small>
    {value.map((item, index) => <div key={item.id} className="seo-faq-item">
      <input value={item.question} onChange={event => update(index, 'question', event.target.value)} placeholder="Question, e.g. Is there parking?" aria-label={`Question ${index + 1}`} maxLength={300}/>
      <textarea value={item.answer} onChange={event => update(index, 'answer', event.target.value)} placeholder="Answer" rows={3} aria-label={`Answer ${index + 1}`} maxLength={2000}/>
      <button type="button" className="admin-link danger" onClick={() => onChange(value.filter((_, i) => i !== index))}><Trash2 size={14}/>Remove</button></div>)}
    {value.length < 30 && <button type="button" className="admin-button small" onClick={() => onChange([...value, {id: crypto.randomUUID(), question: '', answer: ''}])}><Plus size={14}/>Add a question</button>}
  </fieldset>;
}
