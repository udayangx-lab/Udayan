import Link from 'next/link';
import {Bell, ExternalLink, Flag, LogOut, UserRound} from 'lucide-react';
import {can, requireAdmin} from '@/lib/server/auth';
import {roleLabels} from '@/lib/server/users';
import {submissionCounts} from '@/lib/server/submissions';
import {liveNow} from '@/lib/server/analytics';
import {todaySummary} from '@/lib/server/listings';
import AdminNav from '@/components/admin/admin-nav';
import AdminTabBar from '@/components/admin/admin-tabbar';
import {logout} from '../actions';

const initials = (name: string) => name.split(/\s+/).filter(word => /^\p{L}/u.test(word)).slice(0, 2).map(word => word[0].toUpperCase()).join('');

export default async function PanelLayout({children}: {children: React.ReactNode}) {
  const admin = await requireAdmin();
  const [counts, live, today] = await Promise.all([
    submissionCounts(), liveNow().catch(() => null), todaySummary().catch(() => null),
  ]);
  const unread = Object.values(counts).reduce((sum, count) => sum + count.new, 0);
  const access = {content: can(admin, 'content'), settings: can(admin, 'settings'), unread};
  const date = new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long'}).format(new Date());
  const footer = <>
    <Link href="/admin/account"><UserRound size={18}/>Account</Link>
    <a href="/" target="_blank" rel="noreferrer"><ExternalLink size={18}/>Website</a>
    <form action={logout}><button type="submit"><LogOut size={18}/>Sign out</button></form>
  </>;
  return <div className="admin-shell">
    <aside className="admin-sidebar" aria-label="Admin navigation">
      <Link className="admin-brand" href="/admin"><img src="/images/udayan-logo-loader.png" alt="" width="42" height="42"/><span>Udayan<small>Admin</small></span></Link>
      <AdminNav access={access}/>
      {today && <div className="admin-side-card">
        <span className="admin-side-icon"><Flag size={14}/></span>
        <b>{today.shows}</b>
        <p>{today.shows === 1 ? 'show' : 'shows'} left today · {today.films} {today.films === 1 ? 'film' : 'films'}</p>
        <p>{today.live ? 'Listings are live from District.' : 'Listings are delayed. Check the sync.'}</p>
        {access.content && <Link href="/admin/now-showing">Open Now showing</Link>}
      </div>}
      <div className="admin-sidebar-footer">{footer}</div>
    </aside>
    <div className="admin-content">
      <header className="admin-topbar">
        <Link className="admin-topbar-logo" href="/admin" aria-label="Dashboard"><img src="/images/udayan-logo-loader.png" alt="" width="34" height="34"/></Link>
        <span className="admin-topbar-date"><b>{date}</b><small>Udayan Cinema · Sheoraphuli & Tarakeswar</small></span>
        <Link href="/admin/analytics" className="admin-live-pill" aria-label={`${live?.total ?? 0} visitors on the website now. Open analytics`}>
          <i className={live?.total ? 'admin-live-dot' : 'admin-live-dot off'}/>{live?.total ?? 0} live now</Link>
        <div className="admin-topbar-tools">
          <a className="admin-round" href="/" target="_blank" rel="noreferrer" aria-label="Open the website"><ExternalLink size={19}/></a>
          <Link className="admin-round" href="/admin/submissions" aria-label={unread ? `Messages, ${unread} new` : 'Messages'}><Bell size={19}/>{unread > 0 && <i/>}</Link>
          <Link className="admin-me" href="/admin/account"><span className="admin-avatar" aria-hidden="true">{initials(admin.name) || 'U'}</span>
            <span><b>{admin.name}</b><small>{roleLabels[admin.role]}</small></span></Link>
        </div>
      </header>
      <main className="admin-main">{children}</main>
    </div>
    <AdminTabBar unread={unread} menu={<AdminNav access={access}/>} footer={footer}/>
  </div>;
}
