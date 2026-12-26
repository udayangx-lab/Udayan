'use client';
import {MotionLink as Link} from '@/components/site-motion';
import {usePathname} from 'next/navigation';
import {useEffect, useState, createContext, useContext} from 'react';
import {ArrowUp, ArrowUpRight, Ticket, Menu, X, Phone, Mail, Home, Clapperboard, MapPin} from 'lucide-react';
import {MotionProvider} from '@/components/site-motion';
import DistrictLink from './district-link';
import {lockScroll} from '@/lib/scroll-lock';
import {LiveListingsProvider} from './live-listings';
import {CinemaPicker} from './cinema-picker';
import {useCinemaLocation, type Position} from './use-cinema-location';
import type {LocationStatus} from '@/lib/cinema-location';
import {SiteContentProvider, useSiteContent} from './site-content';
import {nav, moreNav, type PublicContent} from '@/lib/data';
import HeaderMore from './header-more';
import ShapeDivider from './shape-divider';
import SiteAnalytics from './site-analytics';
import CinemaScene from './cinema-scene';
import {useAnniversary} from './anniversary';
import {Air, Bunch} from './anniversary-balloons';

type CinemaState = {index: number; setIndex: (index: number) => void; status: LocationStatus; locate: () => void; position: Position | null};
const CinemaContext = createContext<CinemaState>({index: 0, setIndex: () => {}, status: 'idle', locate: () => {}, position: null});
export const useCinema = () => useContext(CinemaContext);

/** Opens the selected cinema (or the given one) on District, where tickets are booked. */
export function BookingLink({children = 'Book tickets', className = 'button red', 'aria-label': label, cinemaIndex}: {children?: React.ReactNode; className?: string; 'aria-label'?: string; cinemaIndex?: number}) {
  const {cinemas} = useSiteContent();
  const {index} = useCinema();
  const venue = cinemas[cinemaIndex ?? index] || cinemas[0];
  return <DistrictLink className={className} aria-label={label} href={venue.district}>{children}<ArrowUpRight size={17}/></DistrictLink>;
}

/** Whether the page has scrolled far enough for the header to float. A small hysteresis stops it flickering at the edge. */
function useScrollControls() {
  const [floating, setFloating] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => { frame = 0; setFloating(current => window.scrollY > (current ? 6 : 28)); setShowBackToTop(window.scrollY > 320); };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, []);
  return {floating, showBackToTop};
}

/** App-style navigation along the bottom of phone screens (shown by CSS at 650px and below). */
function BottomNav({pathname, bookUrl, menuOpen, onMenu}: {pathname: string; bookUrl: string; menuOpen: boolean; onMenu: () => void}) {
  const current = (href: string) => pathname === href ? 'page' : undefined;
  return <nav className="bottom-nav" aria-label="Quick navigation">
    <Link href="/" aria-current={current('/')}><Home aria-hidden="true"/>Home</Link>
    <Link href="/movies" aria-current={current('/movies')}><Clapperboard aria-hidden="true"/>Movies</Link>
    <DistrictLink className="bottom-book" href={bookUrl} aria-label="Book tickets on District"><span className="bottom-book-ring"><Ticket aria-hidden="true"/></span>Book</DistrictLink>
    <Link href="/contact" aria-current={current('/contact')}><MapPin aria-hidden="true"/>Visit</Link>
    <button type="button" aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={onMenu}>{menuOpen ? <X aria-hidden="true"/> : <Menu aria-hidden="true"/>}Menu</button>
  </nav>;
}

export type MenuLink = {href: string; label: string};
export default function SiteShell({content, children, extra = {more: [], footer: []}}: {content: PublicContent; children: React.ReactNode; extra?: {more: MenuLink[]; footer: MenuLink[]}}) {
  const {cinemas} = content;
  const {index, setIndex, status, locate, position} = useCinemaLocation(cinemas);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const {floating, showBackToTop} = useScrollControls();
  const {on: anniversary, words} = useAnniversary();
  useEffect(() => setOpen(false), [pathname]);
  // The menu is a sheet over the page: lock scrolling behind it and let Escape close it.
  useEffect(() => {
    if (!open) return;
    const unlock = lockScroll();
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', key);
    return () => { unlock(); document.removeEventListener('keydown', key); };
  }, [open]);
  return <SiteContentProvider content={content}><CinemaContext.Provider value={{index, setIndex, status, locate, position}}><LiveListingsProvider><MotionProvider>
    <SiteAnalytics/>
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="topbar"><div className="container"><span>{anniversary && words.strip ? words.strip : content.announcement}</span><span>{cinemas.map((c, i) => <span key={c.id}>{i > 0 && <i/>}{c.name}</span>)}</span></div></div>
    <header className="header" data-floating={floating}>
      <div className="header-bar">
        <div className="container header-inner">
          <Link href="/" aria-label="Udayan Cinema home" className="brand"><img src={anniversary ? '/images/udayan-logo-on-dark.webp' : '/images/udayancinema-logo.png'} alt="Udayan Cinema — entertaining since 1946" width="92" height="76"/>{anniversary && <span className="brand-eighty" aria-hidden="true"><i/>YEARS</span>}</Link>
          <nav className="desktop-nav" aria-label="Main navigation">{nav.map(n => <Link className={pathname === n.href ? 'active' : ''} key={n.href} href={n.href}>{n.label}</Link>)}<HeaderMore key={pathname} pathname={pathname} items={[...moreNav, ...extra.more]}/></nav>
          <div className="header-actions">
            <CinemaPicker key={pathname} index={index} onChange={setIndex} locationStatus={status} onLocate={locate}/>
            <BookingLink className="button red header-book"><Ticket size={17}/>Book tickets</BookingLink>
            <button className="menu-toggle icon-button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
          </div>
        </div>
      </div>
    </header>
    <main id="main" tabIndex={-1}>{children}</main>
    <footer>
      <Air where="footer"/>
      <ShapeDivider shape="wave" side="top"/>
      <div className="container footer-cta">
        {anniversary ? <div><span className="eyebrow light">ENTERTAINING SINCE 1946</span><h2>Here’s to <span>the next eighty.</span></h2><p>Thank you for every first day, first show, and every Sunday in between.</p></div>
          : <div><span className="eyebrow light">{content.footer.eyebrow}</span><h2>{content.footer.heading} <span>{content.footer.highlight}</span></h2><p>{content.footer.text}</p></div>}
        <div className="footer-cta-actions"><BookingLink className="button white"><Ticket size={17}/>Book tickets</BookingLink><Link className="button outline-light" href="/movies">Now showing<ArrowUpRight size={17}/></Link></div>
        {anniversary && <><Bunch className="anniv-footer-bunch"/><span className="anniv-lights" aria-hidden="true"/></>}
      </div>
      <div className="container footer-main">
        <div className="footer-brand"><Link href="/" className="footer-wordmark">UDAYAN<span>CINEMA</span></Link><p>{content.footer.tagline.split('\n').map((line, i) => <span key={i}>{i > 0 && <br/>}{line}</span>)}</p><a href={'mailto:' + content.contactEmail}><Mail size={16}/>{content.contactEmail}</a></div>
        <div><h3>Explore</h3><Link href="/movies">Now showing</Link><a href="/movies?tab=upcoming">Coming soon</a><Link href="/experience">The experience</Link><Link href="/gallery">Gallery</Link><Link href="/hooghly-river">Along the Hooghly</Link></div>
        <div><h3>More at Udayan</h3><Link href="/about">Our story</Link><Link href="/dpd-cafe">DPD Café</Link><Link href="/advertisement">Advertise with us</Link><Link href="/career">Careers</Link><Link href="/patron-feedback">Patron feedback</Link><Link href="/blog">Blog</Link>{extra.footer.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}</div>
        <div className="footer-cinemas"><h3>Find your Udayan</h3>{cinemas.map(c => <div key={c.id}><Link href="/contact">{c.name}<ArrowUpRight size={15}/></Link><a href={'tel:+91' + c.phone}><Phone size={14}/>+91 {c.phone}</a></div>)}</div>
      </div>
      <div className="container"><CinemaScene/></div>
      <div className="container footer-bottom"><span>© {new Date().getFullYear()} Udayan Cinema. All rights reserved. <Link href="/privacy">Privacy</Link></span><span className="footer-credit">Designed &amp; developed with <span className="footer-heart" role="img" aria-label="love">❤️</span> by{' '}
        <a href="https://grindx.in" target="_blank" rel="noopener" title="GrindX Technologies Pvt. Ltd. | Website design and development agency">GrindX Technologies Pvt. Ltd.</a></span></div>
    </footer>
    {/* The menu sheet and its scrim sit outside the header so the glass effect's backdrop filter cannot capture them. */}
    <button type="button" className="mobile-scrim" aria-label="Close menu" tabIndex={-1} hidden={!open} onClick={() => setOpen(false)}/>
    <div className="mobile-menu-shell" data-open={open} aria-hidden={!open} inert={!open}>
      <div className="mobile-menu-content">
        <nav id="mobile-menu" className="mobile-nav" aria-label="Mobile navigation">
          <div className="mobile-nav-head"><span className="eyebrow">UDAYAN CINEMA</span><button type="button" className="icon-button" aria-label="Close menu" onClick={() => setOpen(false)}><X size={20}/></button></div>
          {[{href: '/', label: 'Home'}, ...nav, ...moreNav, ...extra.more].map(n => <Link key={n.href} href={n.href} aria-current={pathname === n.href ? 'page' : undefined} onClick={() => setOpen(false)}>{n.label}<ArrowUpRight size={18}/></Link>)}
          <div className="mobile-nav-cinemas">{cinemas.map(c => <a key={c.id} href={'tel:+91' + c.phone}><Phone size={15}/><span><b>{c.name}</b>+91 {c.phone}</span></a>)}</div>
          <BookingLink/>
        </nav>
      </div>
    </div>
    {showBackToTop && !open && <button type="button" className="back-to-top" aria-label="Back to top" title="Back to top" onClick={() => {
      document.getElementById('main')?.focus({preventScroll: true});
      window.scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    }}><ArrowUp size={20} aria-hidden="true"/></button>}
    <BottomNav pathname={pathname} bookUrl={(cinemas[index] || cinemas[0]).district} menuOpen={open} onMenu={() => setOpen(!open)}/>
  </MotionProvider></LiveListingsProvider></CinemaContext.Provider></SiteContentProvider>;
}
