import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowUpRight, BellRing, Film, MapPin, Newspaper, Smartphone, UsersRound} from 'lucide-react';
import {can, requireAdmin} from '@/lib/server/auth';
import {appSummary} from '@/lib/server/app/stats';
import {deviceCounts} from '@/lib/server/app/devices';
import {readAppSettings} from '@/lib/server/app/settings';
import {todaySummary} from '@/lib/server/listings';
import {Bars, CountUp} from '@/components/admin/charts';
import Notice from '@/components/admin/notice';

export const metadata: Metadata = {title: 'Application'};
const ranges = [7, 30, 90];

export default async function AppOverview({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const admin = await requireAdmin('content');
  const params = await searchParams, range = ranges.includes(Number(params.days)) ? Number(params.days) : 7;
  const [stats, devices, settings, today] = await Promise.all([appSummary(range), deviceCounts(), readAppSettings(), todaySummary()]);
  const byDay = new Map(stats.perDay.map(row => [row.day, row.people]));
  const series = Array.from({length: range}, (_, index) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Kolkata'}).format(new Date(Date.now() - (range - 1 - index) * 864e5)));
  const short = (day: string) => new Intl.DateTimeFormat('en-IN', {day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata'}).format(new Date(day + 'T12:00:00+05:30'));
  const shared = [
    {href: '/admin/now-showing', icon: Film, title: 'Films & showtimes', text: `${today.shows} shows left today, from the same sync as the website`},
    {href: '/admin/cinemas', icon: MapPin, title: 'Cinemas', text: 'Addresses, phone numbers, photos and parking'},
    {href: '/admin/blog', icon: Newspaper, title: 'Blog', text: 'Posts and their audio appear in the app when published'},
    {href: '/admin/content', icon: Smartphone, title: 'Café, gallery & story', text: 'Website sections and photos, shown in the app’s own design'},
  ];
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">APPLICATION</span><h1>Udayan app</h1>
      <p className="admin-subtitle">The Android and iPhone app. What you change here affects only the app; films, cinemas and stories are shared with the website.</p></div>
      <nav className="admin-seg" aria-label="Period">{ranges.map(item => <Link key={item} href={`/admin/app?days=${item}`} aria-current={item === range ? 'page' : undefined}>{item} days</Link>)}</nav></header>
    <Notice searchParams={searchParams}/>
    {settings.status.maintenance && <div className="admin-callout warning"><Smartphone size={20}/><div><strong>The app is paused.</strong><p>Everyone sees the maintenance message instead of the app.</p>{can(admin, 'settings') && <Link href="/admin/app/settings">App settings<ArrowUpRight size={15}/></Link>}</div></div>}
    <section className="admin-stats">
      <article className="admin-stat hero"><span>People using the app</span><strong><CountUp value={stats.people}/></strong><small>{stats.android} Android · {stats.ios} iPhone</small></article>
      <article className="admin-stat"><span>Taps to District</span><strong><CountUp value={stats.books}/></strong><small>Chose a show to book</small></article>
      <article className="admin-stat"><span>Accounts</span><strong><CountUp value={stats.accounts}/></strong><small>{stats.newAccounts} new in {range} days</small></article>
      <article className="admin-stat"><span>Can be notified</span><strong><CountUp value={devices.all}/></strong><small>Phones that allowed notifications</small></article>
    </section>
    <div className="admin-grid">
      <section className="admin-panel span-8" aria-labelledby="use-h"><div className="admin-panel-head"><h2 id="use-h">People per day</h2><small>Last {range} days, India time</small></div>
        <Bars dense={range > 7} label={`People using the app per day for ${range} days`} data={series.map((day, index) => ({label: range > 30 || (range > 7 && index % 5) ? '' : short(day), value: byDay.get(day) || 0, tip: `${short(day)}: ${byDay.get(day) || 0} people`}))}/></section>
      <section className="admin-panel span-4" aria-labelledby="films-h"><div className="admin-panel-head"><h2 id="films-h">Films people booked</h2><small>Taps to District</small></div>
        {stats.films.length ? <ul className="admin-rows">{stats.films.map(film => <li key={film.label}><div className="admin-meter" style={{'--w': `${(film.count / stats.films[0].count) * 100}%`} as React.CSSProperties}><b>{film.label}</b><span>{film.count}</span></div></li>)}</ul>
          : <p className="admin-empty">No booking taps in this period yet.</p>}</section>
      <section className="admin-panel span-12" aria-labelledby="shared-h"><div className="admin-panel-head"><h2 id="shared-h">Shared with the website</h2><small>Change once, both update</small></div>
        <ul className="app-shared">{shared.map(({href, icon: Icon, title, text}) => <li key={href}><Link href={href}><Icon size={20} strokeWidth={1.8}/><span><b>{title}</b><small>{text}</small></span><ArrowUpRight size={16}/></Link></li>)}</ul></section>
      <section className="admin-panel span-12" aria-labelledby="only-h"><div className="admin-panel-head"><h2 id="only-h">Only in the app</h2></div>
        <ul className="app-shared"><li><Link href="/admin/app/screens"><Smartphone size={20} strokeWidth={1.8}/><span><b>Intro & home screen</b><small>{settings.intro.enabled ? `${settings.intro.slides.length} intro screens` : 'Intro is off'} · banner {settings.home.banner.enabled ? 'on' : 'off'}</small></span><ArrowUpRight size={16}/></Link></li>
          <li><Link href="/admin/app/notifications"><BellRing size={20} strokeWidth={1.8}/><span><b>Notifications</b><small>Tell everyone about a new film or offer</small></span><ArrowUpRight size={16}/></Link></li>
          {can(admin, 'settings') && <li><Link href="/admin/app/users"><UsersRound size={20} strokeWidth={1.8}/><span><b>App customers</b><small>{stats.accounts} {stats.accounts === 1 ? 'account' : 'accounts'}</small></span><ArrowUpRight size={16}/></Link></li>}</ul>
        {stats.versions.length > 0 && <p className="admin-footnote">Versions in use: {stats.versions.map(row => `${row.version} (${row.count})`).join(', ')}</p>}</section>
    </div>
  </>;
}
