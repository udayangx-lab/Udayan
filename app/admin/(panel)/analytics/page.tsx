import {searchConsoleStatus} from '@/lib/server/google';
import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowUpRight, ChevronUp, ChevronDown} from 'lucide-react';
import {requireAdmin} from '@/lib/server/auth';
import {readContent} from '@/lib/server/content';
import {browsers, daily, devices, hours, liveNow, summary, topEvents, topPages, topSources} from '@/lib/server/analytics';
import {Bars, CountUp, LivePanel} from '@/components/admin/charts';

export const metadata: Metadata = {title: 'Analytics'};
const ranges = [7, 30, 90] as const;
const short = (date: string, days: number) => new Intl.DateTimeFormat('en-IN', days > 7 ? {day: 'numeric', month: 'short'} : {weekday: 'short'}).format(new Date(date + 'T12:00:00+05:30'));
const pageName = (path: string) => path === '/' ? 'Home' : path.replace(/^\//, '').replace(/-/g, ' ').replace(/^./, letter => letter.toUpperCase());

function Change({now, before}: {now: number; before: number}) {
  if (!before) return null;
  const change = Math.round(((now - before) / before) * 100);
  return <span className={change < 0 ? 'admin-trend down' : 'admin-trend'}>{Math.abs(change)}%{change < 0 ? <ChevronDown size={11}/> : <ChevronUp size={11}/>}</span>;
}

export default async function Analytics({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin();
  const asked = Number((await searchParams).days);
  const days = (ranges as readonly number[]).includes(asked) ? asked : 7;
  const [live, totals, perDay, pages, sources, deviceRows, browserRows, hourRows, bookings, calls, content] = await Promise.all([
    liveNow(), summary(days), daily(days), topPages(days), topSources(days), devices(days), browsers(days), hours(days),
    topEvents(days, 'book'), topEvents(days, 'call', 4), readContent(),
  ]);
  const deviceTotal = deviceRows.reduce((sum, row) => sum + row.visitors, 0) || 1;
  const colors: Record<string, string> = {Mobile: 'var(--a)', Desktop: 'var(--fg)', Tablet: 'var(--sun)'};
  const peakHour = Math.max(1, ...hourRows.map(row => row.views));
  const rate = totals.visitors ? Math.round((totals.book / totals.visitors) * 100) : 0;
  const google = content.integrations;
  const gsc = await searchConsoleStatus(google.searchConsole);
  return <>
    <header className="admin-header">
      <div><span className="admin-eyebrow">INSIGHTS</span><h1>Analytics</h1>
        <p className="admin-subtitle">Who is visiting, what they look at, and how many tap through to book. Counted on our own server: no cookies, no third parties.</p></div>
      <nav className="admin-seg" aria-label="Period">{ranges.map(range => <Link key={range} href={`/admin/analytics?days=${range}`} aria-current={range === days ? 'page' : undefined}>{range} days</Link>)}</nav>
    </header>

    <section className="admin-stats">
      <article className="admin-stat hero"><span>Visitors</span><strong><CountUp value={totals.visitors}/></strong><small><Change now={totals.visitors} before={totals.previousVisitors}/>vs the {days} days before</small></article>
      <article className="admin-stat"><span>Page views</span><strong><CountUp value={totals.views}/></strong><small><Change now={totals.views} before={totals.previousViews}/>{totals.visitors ? (totals.views / totals.visitors).toFixed(1) : '0'} pages per visitor</small></article>
      <article className="admin-stat"><span>Booking taps</span><strong><CountUp value={totals.book}/></strong><small>{rate}% of visitors went to District</small></article>
      <article className="admin-stat"><span>Calls & directions</span><strong><CountUp value={totals.call + totals.directions}/></strong><small>{totals.call} calls · {totals.directions} directions · {totals.chat} chats</small></article>
    </section>

    <div className="admin-grid">
      <section className="admin-panel span-8" aria-labelledby="visits-h">
        <div className="admin-panel-head"><h2 id="visits-h">Visitors per day</h2><small>Last {days} days, India time</small></div>
        <Bars dense={days > 7} label={`Visitors per day for the last ${days} days`} data={perDay.map(row => ({label: days > 30 ? '' : short(row.day, days), value: row.visitors,
          tip: `${short(row.day, 30)}: ${row.visitors} visitors · ${row.views} views · ${row.book} booking taps`}))}/>
      </section>
      <section className="admin-panel span-4" aria-labelledby="live-h">
        <div className="admin-panel-head"><h2 id="live-h">Live now</h2><small>Active in the last 45 s</small></div>
        <LivePanel initial={live}/>
      </section>

      <section className="admin-panel span-6" aria-labelledby="pages-h">
        <div className="admin-panel-head"><h2 id="pages-h">Top pages</h2><small>Visitors · views</small></div>
        {pages.length ? <ul className="admin-rows">{pages.map(page => <li key={page.key}><div className="admin-meter" style={{'--w': `${(page.visitors / pages[0].visitors) * 100}%`} as React.CSSProperties}>
          <b>{pageName(page.key)}</b><span>{page.visitors} · {page.views}</span></div></li>)}</ul> : <p className="admin-empty">No visits yet in this period.</p>}
      </section>
      <section className="admin-panel span-6" aria-labelledby="sources-h">
        <div className="admin-panel-head"><h2 id="sources-h">Where visitors come from</h2><small>First page of each visit</small></div>
        {sources.length ? <ul className="admin-rows">{sources.map(source => <li key={source.key}><div className="admin-meter" style={{'--w': `${(source.visitors / sources[0].visitors) * 100}%`} as React.CSSProperties}>
          <b>{source.key.replace(/^./, letter => letter.toUpperCase())}</b><span>{source.visitors}</span></div></li>)}</ul> : <p className="admin-empty">No visits yet in this period.</p>}
      </section>

      <section className="admin-panel span-4" aria-labelledby="devices-h">
        <div className="admin-panel-head"><h2 id="devices-h">Devices</h2></div>
        <div className="admin-split" aria-hidden="true">{deviceRows.map(row => <i key={row.key} style={{width: `${(row.visitors / deviceTotal) * 100}%`, background: colors[row.key] || 'var(--faint)'}}/>)}</div>
        <ul className="admin-legend">{deviceRows.map(row => <li key={row.key}><i style={{background: colors[row.key] || 'var(--faint)'}}/>{row.key} <b>{Math.round((row.visitors / deviceTotal) * 100)}%</b></li>)}</ul>
        <h3 style={{fontSize: 14, margin: '18px 0 8px'}}>Browsers</h3>
        <ul className="admin-legend">{browserRows.map(row => <li key={row.key}>{row.key} <b>{row.visitors}</b></li>)}</ul>
      </section>
      <section className="admin-panel span-4" aria-labelledby="hours-h">
        <div className="admin-panel-head"><h2 id="hours-h">Busiest hours</h2><small>Page views by hour</small></div>
        <div className="admin-hours" role="img" aria-label="Page views by hour of the day">{hourRows.map(row => <i key={row.hour} title={`${row.hour}:00 · ${row.views} views`}
          style={{height: `${Math.max(3, (row.views / peakHour) * 100)}%`, opacity: row.views ? 1 : .25, animationDelay: `${row.hour * 20}ms`}}/>)}</div>
        <div className="admin-hours-axis"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>11 pm</span></div>
      </section>
      <section className="admin-panel span-4" aria-labelledby="book-h">
        <div className="admin-panel-head"><h2 id="book-h">What people booked</h2><small>Taps to District</small></div>
        {bookings.length ? <ul className="admin-rows">{bookings.map(item => <li key={item.label}><div className="admin-meter" style={{'--w': `${(item.count / bookings[0].count) * 100}%`} as React.CSSProperties}>
          <b title={item.label}>{item.label.replace(/: choose seats on District$/, '')}</b><span>{item.count}</span></div></li>)}</ul> : <p className="admin-empty">No booking taps yet in this period.</p>}
        {calls.length > 0 && <p className="admin-footnote" style={{marginTop: 12}}>Most called: {calls.map(call => `${call.label} (${call.count})`).join(', ')}</p>}
      </section>

      <section className="admin-panel span-12" aria-labelledby="google-h">
        <div className="admin-panel-head"><h2 id="google-h">Google</h2><Link className="admin-link" href="/admin/site#google">Connect<ArrowUpRight size={15}/></Link></div>
        <ul className="admin-legend">
          <li><i style={{background: gsc ? 'var(--green)' : 'var(--faint)'}}/>Search Console <b>{gsc === 'dns' ? 'verified (DNS record)' : gsc ? 'verified (tag on the site)' : 'not connected'}</b></li>
          <li><i style={{background: google.gaId ? 'var(--green)' : 'var(--faint)'}}/>Google Analytics 4 <b>{google.gaId || 'not connected'}</b></li>
        </ul>
        <p className="admin-footnote" style={{marginTop: 10}}>This page works on its own. Search Console adds Google search terms and rankings; Google Analytics adds its own reports. Both are optional.</p>
      </section>
    </div>
  </>;
}
