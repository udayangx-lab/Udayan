'use client';

import {useMemo, useState} from 'react';
import {ImagePlus, LoaderCircle} from 'lucide-react';
import {Checks, Meter, ScoreBadge, SerpPreview, SocialPreview} from './seo-parts';
import {SubmitButton} from '../controls';
import {uploadImage} from '../upload';
import {analyze, type AnalysisInput} from '@/lib/seo-analysis';
import {fillTitle, type PageSeo} from '@/lib/seo';

type Sample = Pick<AnalysisInput, 'text' | 'headings' | 'images' | 'links' | 'paragraphs' | 'videos'> & {h1: string; ok: boolean};

export default function BuiltinSeoForm({page, path, heading, settings, defaults, sample, used, separator, action, defaultImage}: {
  page: string; path: string; heading: string; settings: PageSeo; defaults: PageSeo; sample: Sample; used: string[]; separator: string; defaultImage: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const [values, setValues] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const set = <K extends keyof PageSeo>(key: K, value: PageSeo[K]) => setValues(current => ({...current, [key]: value}));
  const title = fillTitle(values.title || '%title% %sep% %sitename%', {title: heading, separator});
  const analysis = useMemo(() => analyze({...sample, keyword: values.keyword, title, description: values.description, slug: page === 'home' ? '' : page, path, kind: 'builtin',
    usedKeywords: used}), [sample, values.keyword, values.description, title, page, path, used]);
  return <form action={action} className="builtin-seo">
    <input type="hidden" name="page" value={page}/>
    <div className="builtin-seo-grid">
      <section className="admin-panel admin-form">
        <SerpPreview title={title} description={values.description} path={path}/>
        <label>SEO title<input name="title" value={values.title} onChange={event => set('title', event.target.value)} maxLength={160}/>
          <Meter value={title.length} good={[30, 60]} max={70}/><small>Variables: %title% (“{heading}”), %sep% ({separator}), %sitename%, %year%. Default: {defaults.title}</small></label>
        <label>Meta description<textarea name="description" value={values.description} onChange={event => set('description', event.target.value)} rows={4} maxLength={320}/>
          <Meter value={values.description.length} good={[120, 160]} max={175}/></label>
        <label>Focus keyword<input name="keyword" value={values.keyword} onChange={event => set('keyword', event.target.value)} maxLength={80} placeholder="e.g. cinema in Sheoraphuli"/>
          <small>The main search this page should rank for. Use it in the title, description and the page text.</small>
          {values.keyword && used.includes(values.keyword.toLowerCase()) && <small className="admin-field-error">Another page already targets this keyword.</small>}</label>
        <details className="seo-advanced"><summary>Advanced & social</summary>
          <label className="admin-check"><input type="checkbox" name="noindex" checked={values.noindex} onChange={event => set('noindex', event.target.checked)}/><span><b>No index</b><small>Keep this page out of Google and the sitemap.</small></span></label>
          <label>Canonical address<input name="canonical" value={values.canonical} onChange={event => set('canonical', event.target.value.trim())} placeholder="Leave empty normally"/></label>
          <div className="seo-field"><span>Share image</span>
            <div className="post-image-picker">{values.image || defaultImage ? <img src={values.image || defaultImage} alt=""/> : <span className="admin-image-empty"><ImagePlus size={22}/></span>}
              <div><label className="admin-button small">{busy ? <LoaderCircle size={14} className="spin"/> : <ImagePlus size={14}/>}{values.image ? 'Replace' : 'Choose image'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async event => {const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; setBusy(true); setUploadError('');
                  try {set('image', await uploadImage(file));} catch (reason) {setUploadError((reason as Error).message);} finally {setBusy(false);}}}/></label>
                {values.image && <button type="button" className="admin-link" onClick={() => set('image', '')}>Use the default</button>}
                {uploadError && <small className="admin-field-error">{uploadError}</small>}</div></div>
            <input type="hidden" name="image" value={values.image}/><small>Shown when the page is shared on WhatsApp or Facebook. 1200 × 630 is ideal.</small></div>
          <SocialPreview title={title} description={values.description} image={values.image || defaultImage} path={path}/>
        </details>
        <div className="admin-actions"><SubmitButton disabled={busy}>Save</SubmitButton></div>
      </section>
      <aside className="admin-panel seo-panel">
        <div className="seo-panel-head"><ScoreBadge score={analysis.score} size="large"/><div><b>{analysis.score >= 80 ? 'Great SEO' : analysis.score >= 50 ? 'Good, can be better' : 'Needs work'}</b>
          <small>{sample.ok ? `${analysis.words} words · H1: “${sample.h1 || 'none'}”` : 'The live page could not be read, so only the title and description are checked.'}</small></div></div>
        <Checks analysis={analysis}/>
        <p className="admin-footnote">The words and photos of this page are edited under Sections & photos; the score updates within 10 minutes of a change.</p>
      </aside>
    </div>
  </form>;
}
