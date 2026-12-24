import {BarChart3, BellRing, Files, Film, Gauge, History, Inbox, LayoutDashboard, Mail, MapPin, MonitorPlay, Newspaper, PartyPopper, PenLine, Settings2, SlidersHorizontal, Smartphone, TabletSmartphone, Users, UsersRound} from 'lucide-react';
import {NavLink} from './controls';

export type NavAccess = {content: boolean; settings: boolean; unread: number};

/** The admin's pages, grouped as in the sidebar. Shared by the sidebar and the phone menu so they never drift apart. */
export default function AdminNav({access}: {access: NavAccess}) {
  return <nav className="admin-nav" aria-label="Admin">
    <span className="admin-nav-label">Menu</span>
    <NavLink href="/admin" exact><LayoutDashboard size={21} strokeWidth={1.8}/>Dashboard</NavLink>
    <NavLink href="/admin/analytics"><BarChart3 size={21} strokeWidth={1.8}/>Analytics</NavLink>
    <NavLink href="/admin/submissions"><Inbox size={21} strokeWidth={1.8}/>Messages{access.unread > 0 && <b className="admin-count">{access.unread}</b>}</NavLink>
    {access.content && <>
      <NavLink href="/admin/anniversary"><PartyPopper size={21} strokeWidth={1.8}/>80th anniversary</NavLink>
      <span className="admin-nav-label">Showtimes</span>
      <NavLink href="/admin/now-showing"><MonitorPlay size={21} strokeWidth={1.8}/>Now showing</NavLink>
      <NavLink href="/admin/coming-soon"><Film size={21} strokeWidth={1.8}/>Coming soon</NavLink>
      <span className="admin-nav-label">Website</span>
      <NavLink href="/admin/blog"><Newspaper size={21} strokeWidth={1.8}/>Blog</NavLink>
      <NavLink href="/admin/pages"><Files size={21} strokeWidth={1.8}/>Pages</NavLink>
      <NavLink href="/admin/seo"><Gauge size={21} strokeWidth={1.8}/>SEO</NavLink>
      <NavLink href="/admin/content"><PenLine size={21} strokeWidth={1.8}/>Sections & photos</NavLink>
      <NavLink href="/admin/cinemas"><MapPin size={21} strokeWidth={1.8}/>Cinemas</NavLink>
      <NavLink href="/admin/site"><Settings2 size={21} strokeWidth={1.8}/>Site & Google</NavLink>
      <span className="admin-nav-label">Application</span>
      <NavLink href="/admin/app" exact><Smartphone size={21} strokeWidth={1.8}/>App overview</NavLink>
      <NavLink href="/admin/app/screens"><TabletSmartphone size={21} strokeWidth={1.8}/>Intro & home</NavLink>
      <NavLink href="/admin/app/notifications"><BellRing size={21} strokeWidth={1.8}/>App notifications</NavLink>
      {access.settings && <NavLink href="/admin/app/users"><UsersRound size={21} strokeWidth={1.8}/>App customers</NavLink>}
      {access.settings && <NavLink href="/admin/app/settings"><SlidersHorizontal size={21} strokeWidth={1.8}/>App settings</NavLink>}
    </>}
    {access.settings && <>
      <span className="admin-nav-label">Settings</span>
      <NavLink href="/admin/notifications"><Mail size={21} strokeWidth={1.8}/>Email</NavLink>
      <NavLink href="/admin/users"><Users size={21} strokeWidth={1.8}/>Staff accounts</NavLink>
      <NavLink href="/admin/activity"><History size={21} strokeWidth={1.8}/>Activity & backup</NavLink>
    </>}
  </nav>;
}
