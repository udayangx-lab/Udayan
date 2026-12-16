'use client';

import {useEffect, useState} from 'react';
import {AudioLines, LoaderCircle, RefreshCw} from 'lucide-react';
import {narrationStatus, rerecordNarration} from '@/app/admin/blog-actions';
import type {Narration} from '@/lib/server/narration';

const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`;

/** The editor's "Audio version" panel: on/off, progress of the recording and a preview. */
export default function NarrationPanel({id, slug, published, enabled, onToggle, initial}: {
  id: number | null; slug: string; published: boolean; enabled: boolean; onToggle: (value: boolean) => void; initial: Narration | null;
}) {
  const [narration, setNarration] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => setNarration(initial), [initial]);

  const pending = narration?.status === 'queued' || narration?.status === 'working';
  useEffect(() => {
    if (!id || !pending) return;
    const timer = setInterval(async () => setNarration(await narrationStatus(id)), 8000);
    return () => clearInterval(timer);
  }, [id, pending]);
  // A save can queue a new recording a moment after the page refreshes, so look again shortly.
  useEffect(() => {
    if (!id || !published || !enabled) return;
    const timer = setTimeout(async () => setNarration(await narrationStatus(id)), 2500);
    return () => clearTimeout(timer);
  }, [id, published, enabled, initial]);

  const rerecord = async () => {
    if (!id) return;
    setBusy(true); setError('');
    const result = await rerecordNarration(id);
    if (!result.ok) setError(result.error);
    setNarration(await narrationStatus(id));
    setBusy(false);
  };

  let status: React.ReactNode;
  if (!enabled) status = 'Off. Readers will not see a Listen button.';
  else if (!published || !id) status = 'Made automatically when you publish. Every later update is re-recorded too.';
  else if (!narration) status = 'Starting…';
  else if (narration.status === 'queued') status = <><LoaderCircle size={14} className="spin"/>Waiting its turn to be recorded…</>;
  else if (narration.status === 'working') status = <><LoaderCircle size={14} className="spin"/>Recording now. This takes a few minutes; you can leave this page.</>;
  else if (narration.status === 'failed') status = <span className="post-narration-error">The recording failed: {narration.error || 'unknown error'}.</span>;
  else status = <>Ready · {clock(narration.durationMs)} · {(narration.bytes / 1048576).toFixed(1)} MB</>;
  const old = pending && narration?.readyHash;

  return <>
    <label className="admin-check"><input type="checkbox" checked={enabled} onChange={event => onToggle(event.target.checked)}/>Add a “Listen to this story” player</label>
    <p className="post-narration-status">{status}</p>
    {enabled && published && narration?.readyHash && <>
      <audio className="post-narration-audio" controls preload="none" src={`/audio/post/${slug}.mp3?v=${narration.readyHash.slice(0, 10)}`}/>
      {old && <small className="admin-footnote">Visitors hear the previous recording until the new one is ready.</small>}
    </>}
    {enabled && published && id && !pending && <button type="button" className="admin-button small" onClick={rerecord} disabled={busy}>
      {busy ? <LoaderCircle size={14} className="spin"/> : <RefreshCw size={14}/>}Record again</button>}
    {error && <small className="post-narration-error">{error}</small>}
    <small className="admin-footnote"><AudioLines size={12}/> Read aloud by a free AI voice (Kokoro). Change the voice in SEO → Blog archive.</small>
  </>;
}
