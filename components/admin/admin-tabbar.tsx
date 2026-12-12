'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect, useRef, useState, type ReactNode} from 'react';
import {BarChart3, Ellipsis, Inbox, LayoutDashboard, MonitorPlay, X} from 'lucide-react';

const tabs = [
  {href: '/admin', label: 'Home', icon: LayoutDashboard, exact: true},
  {href: '/admin/analytics', label: 'Analytics', icon: BarChart3},
  {href: '/admin/submissions', label: 'Messages', icon: Inbox},
  {href: '/admin/now-showing', label: 'Shows', icon: MonitorPlay},
];

/** Phones: four main pages along the bottom, everything else (the full navigation) under More. */
export default function AdminTabBar({unread, menu, footer}: {unread: number; menu: ReactNode; footer: ReactNode}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const more = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); more.current?.focus(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);
  const current = (href: string, exact?: boolean) => exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
  const onMore = !tabs.some(tab => current(tab.href, tab.exact));
  return <>
    <button type="button" className="admin-scrim" hidden={!open} aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)}/>
    <div className="admin-sheet" id="admin-more" hidden={!open} role="dialog" aria-label="All admin pages">{menu}<div className="admin-sheet-footer">{footer}</div></div>
    <nav className="admin-tabbar" aria-label="Admin quick navigation"><ul>
      {tabs.map(({href, label, icon: Icon, exact}) => <li key={href}><Link href={href} aria-current={current(href, exact) ? 'page' : undefined}>
        <Icon size={20} strokeWidth={1.8}/>{label}{href === '/admin/submissions' && unread > 0 && <b>{unread}</b>}</Link></li>)}
      <li><button ref={more} type="button" aria-expanded={open || onMore} aria-controls="admin-more" onClick={() => setOpen(value => !value)}>
        {open ? <X size={20} strokeWidth={1.8}/> : <Ellipsis size={20} strokeWidth={1.8}/>}More</button></li>
    </ul></nav>
  </>;
}
