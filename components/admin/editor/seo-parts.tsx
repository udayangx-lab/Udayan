'use client';

import {useEffect, useState, type ReactNode} from 'react';
import {Check as Tick, ChevronDown, CircleAlert, Monitor, Smartphone, X} from 'lucide-react';
import {groupLabels, scoreTone, type Analysis, type CheckGroup} from '@/lib/seo-analysis';
import {siteName, siteUrl} from '@/lib/seo';

/** Text width in pixels in a given font, as Google measures snippets. */
function useMeasure() {
  const [ctx, setCtx] = useState<CanvasRenderingContext2D | null>(null);
  useEffect(() => setCtx(document.createElement('canvas').getContext('2d')), []);
  return (text: string, font: string) => {
    if (!ctx) return text.length * (font.startsWith('20') ? 9.4 : 6.6);
    ctx.font = font;
    return ctx.measureText(text).width;
  };
}
function fit(text: string, width: number, font: string, measure: ReturnType<typeof useMeasure>) {
  if (measure(text, font) <= width) return text;
  let cut = text;
  while (cut && measure(cut + ' …', font) > width) cut = cut.slice(0, -1);
  return cut.replace(/\s+\S*$/, '') + ' …';
}

export function ScoreBadge({score, size = 'normal'}: {score: number; size?: 'normal' | 'small' | 'large'}) {
  return <span className={`seo-score ${scoreTone(score)} ${size}`} title={`SEO score ${score} out of 100`} style={{'--p': score} as React.CSSProperties}>
    <b>{score}</b>{size !== 'small' && <small>/100</small>}</span>;
}

export function Meter({value, good, max, unit = 'characters', label}: {value: number; good: [number, number]; max: number; unit?: string; label?: string}) {
  const tone = value === 0 ? 'poor' : value >= good[0] && value <= good[1] ? 'good' : value <= max ? 'ok' : 'poor';
  return <span className={`seo-meter ${tone}`}><i style={{width: Math.min(100, value / max * 100) + '%'}}/><em>{label ?? `${value} / ${good[1]} ${unit}`}</em></span>;
}

/** The Google result as it would look, on a computer or a phone. */
export function SerpPreview({title, description, path, date}: {title: string; description: string; path: string; date?: string}) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const measure = useMeasure();
  const width = device === 'desktop' ? 600 : 360;
  const titleFont = device === 'desktop' ? '20px Arial' : '18px Arial';
  const shownTitle = fit(title || 'Add an SEO title', device === 'desktop' ? 580 : 680, titleFont, measure);
  const shownDescription = fit(description || 'Add a meta description so Google shows your words, not a random sentence from the page.', device === 'desktop' ? 920 : 650, '14px Arial', measure);
  const crumbs = path.split('/').filter(Boolean).map(part => decodeURIComponent(part));
  return <div className="seo-serp">
    <div className="seo-serp-head"><span>Google preview</span>
      <div className="seo-toggle" role="group" aria-label="Preview device">
        <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}><Monitor size={15}/>Desktop</button>
        <button type="button" aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}><Smartphone size={15}/>Mobile</button>
      </div></div>
    <div className={`seo-serp-card ${device}`} style={{maxWidth: width}}>
      <div className="seo-serp-site"><img src="/images/udayancinema-logo.png" alt=""/><span><b>{siteName}</b><small>{new URL(siteUrl).host}{crumbs.length ? ' › ' + crumbs.join(' › ') : ''}</small></span></div>
      <p className="seo-serp-title">{shownTitle}</p>
      <p className="seo-serp-desc">{date && <span>{date} — </span>}{shownDescription}</p>
    </div>
    <div className="seo-serp-widths"><Meter value={Math.round(measure(title, '20px Arial'))} good={[300, 580]} max={600} unit="px" label={`Title ${Math.round(measure(title, '20px Arial'))} / 580 px`}/>
      <Meter value={Math.round(measure(description, '14px Arial'))} good={[600, 920]} max={960} unit="px" label={`Description ${Math.round(measure(description, '14px Arial'))} / 920 px`}/></div>
  </div>;
}

export function KeywordInput({value, onChange}: {value: string[]; onChange: (keywords: string[]) => void}) {
  const [draft, setDraft] = useState('');
  const add = (raw: string) => {
    const words = raw.split(',').map(word => word.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const next = [...value];
    for (const word of words) if (!next.some(item => item.toLowerCase() === word.toLowerCase()) && next.length < 5) next.push(word);
    onChange(next);
    setDraft('');
  };
  return <div className="seo-keywords">
    <ul>{value.map((keyword, index) => <li key={keyword} className={index === 0 ? 'primary' : undefined}>
      {index === 0 && <em>Primary</em>}{keyword}
      <button type="button" aria-label={`Remove ${keyword}`} onClick={() => onChange(value.filter(item => item !== keyword))}><X size={13}/></button></li>)}
      {value.length < 5 && <li className="seo-keywords-input"><input value={draft} onChange={event => {if (event.target.value.includes(',')) add(event.target.value); else setDraft(event.target.value);}}
        onKeyDown={event => {if (event.key === 'Enter') {event.preventDefault(); add(draft);} else if (event.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));}}
        onBlur={() => draft && add(draft)} placeholder={value.length ? 'Add another (optional)' : 'e.g. movies in Sheoraphuli'} aria-label="Focus keyword"/></li>}
    </ul>
    <small>Press Enter after each. The first is the primary keyword that is scored; up to 4 more are tracked.</small>
  </div>;
}

const statusIcon = {good: <Tick size={14}/>, warn: <CircleAlert size={14}/>, bad: <X size={14}/>, skip: <Tick size={14}/>};
export function Checks({analysis, extra}: {analysis: Analysis; extra?: ReactNode}) {
  const groups = Object.keys(groupLabels) as CheckGroup[];
  return <div className="seo-checks">
    {extra}
    {groups.map(group => {
      const items = analysis.checks.filter(check => check.group === group);
      if (!items.length) return null;
      const errors = items.filter(check => check.status === 'bad' || check.status === 'warn').length;
      return <details key={group} open={group === 'basic' || errors > 0}>
        <summary><span>{groupLabels[group]}</span>{errors ? <em className="bad">{errors} {errors === 1 ? 'to fix' : 'to fix'}</em> : <em className="good">All good</em>}<ChevronDown size={16}/></summary>
        <ul>{items.map(check => <li key={check.id} className={check.status}><span className="seo-check-icon">{statusIcon[check.status]}</span>{check.message}</li>)}</ul>
      </details>;
    })}
  </div>;
}

/** How the link looks when shared on Facebook or WhatsApp, and on X. */
export function SocialPreview({title, description, image, path}: {title: string; description: string; image: string; path: string}) {
  const host = new URL(siteUrl).host.toUpperCase();
  return <div className="seo-social">
    <div className="seo-social-card facebook"><span className="seo-social-label">Facebook & WhatsApp</span>
      <div className="seo-social-image">{image ? <img src={image} alt=""/> : <span>No image: add a featured or social image</span>}</div>
      <div className="seo-social-text"><small>{host}</small><b>{title}</b><p>{description}</p></div></div>
    <div className="seo-social-card x"><span className="seo-social-label">X (Twitter)</span>
      <div className="seo-social-image">{image ? <img src={image} alt=""/> : <span>No image</span>}<b>{title}</b></div>
      <small>From {new URL(siteUrl).host}{path}</small></div>
  </div>;
}
