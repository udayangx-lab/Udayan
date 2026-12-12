'use client';

import {usePathname} from 'next/navigation';
import {useEffect, useRef} from 'react';

/**
 * The site's own visitor analytics (see app/api/track). No cookies: the tab keeps a random session ID in
 * sessionStorage. Sends a page view on every navigation, a ping every 15 s while the tab is visible (that is what
 * "Live now" counts), and a note when someone taps to book, call, get directions or open the chat.
 */
const endpoint = '/api/track';
function sessionId() {
  try {
    const saved = sessionStorage.getItem('udayan-session');
    if (saved) return saved;
    const fresh = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('udayan-session', fresh);
    return fresh;
  } catch { return Math.random().toString(36).slice(2, 14) + Date.now().toString(36); }
}
function send(data: Record<string, string>) {
  const body = JSON.stringify(data);
  if (navigator.sendBeacon?.(endpoint, new Blob([body], {type: 'text/plain'}))) return;
  void fetch(endpoint, {method: 'POST', body, keepalive: true, headers: {'Content-Type': 'text/plain'}}).catch(() => {});
}
/** What a tapped link means: booking on District, calling, directions, WhatsApp, email, or the chat. */
function eventOf(target: Element): {n: string; l: string} | null {
  const chat = target.closest('.assistant-launcher:not(.is-open)');
  if (chat) return {n: 'chat', l: ''};
  const link = target.closest('a[href]') as HTMLAnchorElement | null;
  if (!link) return null;
  const href = link.getAttribute('href') || '';
  const label = (link.getAttribute('aria-label') || link.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (/district\.in/.test(href)) return {n: 'book', l: label};
  if (href.startsWith('tel:')) return {n: 'call', l: href.slice(4)};
  if (href.startsWith('mailto:')) return {n: 'email', l: href.slice(7).split('?')[0]};
  if (/wa\.me|whatsapp/.test(href)) return {n: 'whatsapp', l: label};
  if (/google\.[^/]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/.test(href)) return {n: 'directions', l: label};
  return null;
}

export default function SiteAnalytics() {
  const pathname = usePathname();
  const session = useRef('');
  const current = useRef(pathname);
  const first = useRef(true);

  useEffect(() => {
    session.current ||= sessionId();
    current.current = pathname;
    const params = new URLSearchParams(window.location.search);
    // The referrer only means something on the first page of a visit; after that the visitor is moving within the site.
    send({t: 'view', s: session.current, p: pathname, r: first.current ? document.referrer : '', u: first.current ? params.get('utm_source') || '' : ''});
    first.current = false;
  }, [pathname]);

  useEffect(() => {
    session.current ||= sessionId();
    const ping = () => { if (!document.hidden) send({t: 'ping', s: session.current, p: current.current}); };
    const timer = setInterval(ping, 15000);
    const visibility = () => document.hidden ? send({t: 'leave', s: session.current, p: current.current}) : ping();
    const leave = () => send({t: 'leave', s: session.current, p: current.current});
    const click = (event: MouseEvent) => {
      const found = event.target instanceof Element ? eventOf(event.target) : null;
      if (found) send({t: 'event', s: session.current, p: current.current, ...found});
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', leave);
    document.addEventListener('click', click, {capture: true});
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('click', click, {capture: true});
    };
  }, []);
  return null;
}
