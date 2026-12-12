'use client';

import {useEffect, useRef, useState} from 'react';
import type {LiveNow} from '@/lib/server/analytics';

/** A number that counts up from zero when it first appears (instantly with reduced motion). */
export function CountUp({value, suffix = ''}: {value: number; suffix?: string}) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }
    const start = performance.now(), base = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1200, 1);
      setShown(Math.round(base + (value - base) * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick); else from.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{shown.toLocaleString('en-IN')}{suffix}</>;
}

export type Bar = {label: string; value: number; tip: string};
/** Rounded bars that grow in; the tallest is dark, zero days are hatched, and each shows a tooltip on hover or focus. */
export function Bars({data, dense = false, label}: {data: Bar[]; dense?: boolean; label: string}) {
  const max = Math.max(1, ...data.map(bar => bar.value));
  const peak = data.reduce((best, bar, i) => bar.value > data[best].value ? i : best, 0);
  return <div className={dense ? 'admin-bars dense' : 'admin-bars'} role="list" aria-label={label}>
    {data.map((bar, i) => {
      const height = bar.value ? Math.max(8, (bar.value / max) * 100) : 4;
      return <button type="button" role="listitem" key={i} className={`admin-bar${bar.value ? ' has' : ''}${bar.value && i === peak ? ' peak' : ''}`}
        style={{'--h': `${height}%`} as React.CSSProperties} aria-label={bar.tip}>
        <em aria-hidden="true">{bar.tip}</em>
        <i style={{height: `calc((100% - 24px) * ${height / 100})`, animationDelay: `${Math.min(i, 30) * 30}ms`}}/>
        <span aria-hidden="true">{bar.label}</span>
      </button>;
    })}
  </div>;
}

/** Visitors on the website right now. Refreshes every 5 seconds while the tab is visible. */
export function LivePanel({initial}: {initial: LiveNow}) {
  const [live, setLive] = useState(initial);
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch('/admin/analytics/live', {cache: 'no-store'});
        if (response.ok && active) setLive(await response.json());
      } catch {}
    };
    const timer = setInterval(load, 5000);
    document.addEventListener('visibilitychange', load);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', load); };
  }, []);
  const time = new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', second: '2-digit'}).format(new Date(live.at));
  return <>
    <div className="admin-live-big" aria-live="polite"><i className={live.total ? 'admin-live-dot' : 'admin-live-dot off'}/>
      <strong>{live.total}</strong><span>{live.total === 1 ? 'visitor' : 'visitors'} on the site<br/><small style={{color: 'var(--faint)'}}>Updated {time}</small></span></div>
    {live.pages.length ? <ul className="admin-rows">{live.pages.map(page => <li key={page.path}><div className="admin-meter" style={{'--w': `${(page.count / live.total) * 100}%`} as React.CSSProperties}>
      <b>{page.path === '/' ? 'Home' : page.path}</b><span>{page.count}</span></div></li>)}</ul>
      : <p className="admin-empty">Nobody is on the site this moment.</p>}
    {live.devices.length > 0 && <ul className="admin-legend" style={{marginTop: 14}}>{live.devices.map(device => <li key={device.device}><i style={{background: device.device === 'Mobile' ? 'var(--a)' : device.device === 'Desktop' ? 'var(--fg)' : 'var(--sun)'}}/>{device.device} <b>{device.count}</b></li>)}
      {live.sources.map(source => <li key={source.source}>from <b>{source.source}</b> {source.count}</li>)}</ul>}
  </>;
}
