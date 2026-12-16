import Link from 'next/link';
import {ArrowUpRight, BarChart3, ChevronDown, ChevronUp, CircleAlert, PenLine, RefreshCw} from 'lucide-react';
import {can, requireAdmin} from '@/lib/server/auth';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import {Bars, CountUp} from '@/components/admin/charts';
import {listSubmissions, submissionCounts, statusLabels} from '@/lib/server/submissions';
import {readContent, recipientsFor} from '@/lib/server/content';
import {emailConfigured} from '@/lib/server/email';
import {daily, liveNow, summary, topPages} from '@/lib/server/analytics';
import {todaySummary} from '@/lib/server/listings';
import {formDefinitions, formTypes} from '@/lib/forms';
import {refreshFromDashboard} from '../listings-actions';

const initials = (name: string) => name.split(/\s+/).filter(word => /^\p{L}/u.test(word)).slice(0, 2).map(word => word[0].toUpperCase()).join('') || '?';
const ago = (iso: string) => {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`;
  return new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short'}).format(new Date(iso));
};
const time = (iso: string) => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}).format(new Date(iso));
const weekday = (date: string) => new Intl.DateTimeFormat('en-IN', {weekday: 'short'}).format(new Date(date + 'T12:00:00+05:30'));

export default async function Dashboard({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const admin = await requireAdmin();
  const [counts, content, recent, today, week, live, shows, pages] = await Promise.all([
    submissionCounts(), readContent(), listSubmissions({status: 'all'}, 1, 6), summary(1), daily(7), liveNow(), todaySummary(), topPages(7),
  ]);
  const unread = Object.values(counts).reduce((sum, count) => sum + count.new, 0);
  const open = Object.values(counts).reduce((sum, count) => sum + count.open, 0);
  const cinemaNames = Object.fromEntries(content.cinemas.map(cinema => [cinema.id, cinema.name]));
  const recipientLists = can(admin, 'settings') ? await Promise.all(formTypes.map(type => recipientsFor(type))) : [];
  const mailOn = can(admin, 'settings') ? await emailConfigured() : true;
  const missing = formTypes.filter((_type, index) => recipientLists.length && !recipientLists[index].length);
  const change = today.previousVisitors ? Math.round(((today.visitors - today.previousVisitors) / today.previousVisitors) * 100) : null;
  const weekTotal = week.reduce((sum, row) => sum + row.visitors, 0);
  return <>
    <header className="admin-header">
      <div><span className="admin-eyebrow">OVERVIEW</span><h1>Hello, {admin.name.split(' ')[0]}</h1>
        <p className="admin-subtitle">Everything happening at Udayan today, in one place.</p></div>
      <div className="admin-quick">
        <Link className="admin-button primary" href="/admin/analytics"><BarChart3 size={18}/>Analytics</Link>
        {can(admin, 'content') && <Link className="admin-button" href="/admin/content"><PenLine size={18}/>Edit website</Link>}
      </div>
    </header>
    <Notice searchParams={searchParams}/>
    {can(admin, 'settings') && (!mailOn || missing.length > 0) && <div className="admin-callout warning"><CircleAlert size={20}/><div><strong>Email notifications are off.</strong>
      <p>{!mailOn ? 'Gmail sending is not set up. ' : ''}{missing.length ? `No recipients for: ${missing.map(type => formDefinitions[type].label).join(', ')}. ` : ''}Messages are still saved here.</p>
      <Link href="/admin/notifications">Set up email<ArrowUpRight size={15}/></Link></div></div>}

    <section className="admin-stats">
      <Link href="/admin/analytics?days=7" className="admin-stat hero"><span>Visitors today</span><i className="admin-stat-go"><ArrowUpRight size={17}/></i>
        <strong><CountUp value={today.visitors}/></strong>
        <small>{change !== null && <span className={change < 0 ? 'admin-trend down' : 'admin-trend'}>{Math.abs(change)}%{change < 0 ? <ChevronDown size={11}/> : <ChevronUp size={11}/>}</span>}{today.views} page views · {change === null ? 'first day of data' : 'vs yesterday'}</small></Link>
      <Link href="/admin/analytics" className="admin-stat"><span>Live now</span><i className="admin-stat-go"><ArrowUpRight size={17}/></i>
        <strong><CountUp value={live.total}/></strong><small><i className={live.total ? 'admin-live-dot' : 'admin-live-dot off'}/>{live.pages[0] ? `Most on ${live.pages[0].path === '/' ? 'Home' : live.pages[0].path}` : 'Nobody browsing this moment'}</small></Link>
      <Link href="/admin/analytics" className="admin-stat"><span>Booking taps today</span><i className="admin-stat-go"><ArrowUpRight size={17}/></i>
        <strong><CountUp value={today.book}/></strong><small>{today.call} calls · {today.directions} directions</small></Link>
      <Link href="/admin/submissions" className="admin-stat"><span>Open messages</span><i className="admin-stat-go"><ArrowUpRight size={17}/></i>
        <strong><CountUp value={open}/></strong><small>{unread} new · forms from the website</small></Link>
    </section>

    <div className="admin-grid">
      <section className="admin-panel span-7" aria-labelledby="week-h">
        <div className="admin-panel-head"><h2 id="week-h">This week</h2><small>{weekTotal} visitors in 7 days</small></div>
        <Bars label="Visitors per day this week" data={week.map(row => ({label: weekday(row.day)[0], value: row.visitors, tip: `${weekday(row.day)}: ${row.visitors} visitors · ${row.book} booking taps`}))}/>
      </section>

      <section className="admin-panel span-5 admin-swirl" aria-labelledby="sync-h">
        <div className="admin-panel-head"><h2 id="sync-h">Showtimes</h2>{can(admin, 'content') && <Link className="admin-link" href="/admin/now-showing">Manage<ArrowUpRight size={15}/></Link>}</div>
        <span className={shows.live ? 'admin-sync-state' : 'admin-sync-state stale'}><i className={shows.live ? 'admin-live-dot' : 'admin-live-dot off'}/>
          {shows.live ? 'Live from District' : 'Delayed'}{shows.lastSuccess ? ` · updated ${time(shows.lastSuccess)}` : ''}</span>
        <div className="admin-sync-cinemas">{shows.venues.map(venue => <div key={venue.id}><b>Udayan {cinemaNames[venue.id] || venue.id}</b>
          <span>{venue.shows} {venue.shows === 1 ? 'show' : 'shows'} left today · {venue.allFilms} films{venue.error ? ' · last fetch failed' : ''}</span></div>)}</div>
        {can(admin, 'content') && <form action={refreshFromDashboard}><SubmitButton className="admin-button" pending="Refreshing…"><RefreshCw size={16}/>Refresh from District</SubmitButton></form>}
      </section>

      <section className="admin-panel span-7" aria-labelledby="messages-h">
        <div className="admin-panel-head"><h2 id="messages-h">Latest messages</h2><Link href="/admin/submissions" className="admin-link">All messages<ArrowUpRight size={15}/></Link></div>
        {recent.submissions.length ? <ul className="admin-rows">{recent.submissions.map(item => <li key={item.id}><Link href={`/admin/submissions/${item.id}`}>
          <span className="admin-avatar" aria-hidden="true">{initials(item.name)}</span>
          <span className="admin-rows-main"><b>{item.name || 'No name'}</b><small>{formDefinitions[item.type].label}{item.cinema && cinemaNames[item.cinema] ? ` · ${cinemaNames[item.cinema]}` : ''} · {ago(item.createdAt)}</small></span>
          <span className={`admin-badge ${item.status}`}>{statusLabels[item.status]}</span></Link></li>)}</ul>
          : <p className="admin-empty">No messages yet. Contact, career, café, advertising and feedback forms arrive here.</p>}
      </section>

      <section className="admin-panel span-5" aria-labelledby="pages-h">
        <div className="admin-panel-head"><h2 id="pages-h">Popular this week</h2><Link href="/admin/analytics" className="admin-link">Analytics<ArrowUpRight size={15}/></Link></div>
        {pages.length ? <ul className="admin-rows">{pages.slice(0, 6).map(page => <li key={page.key}><div className="admin-meter" style={{'--w': `${(page.visitors / pages[0].visitors) * 100}%`} as React.CSSProperties}>
          <b>{page.key === '/' ? 'Home' : page.key}</b><span>{page.visitors} visitors</span></div></li>)}</ul>
          : <p className="admin-empty">Visits will appear here as soon as people browse the site.</p>}
      </section>
    </div>
  </>;
}
