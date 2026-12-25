'use client';

import {usePathname} from 'next/navigation';
import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {lockScroll} from '@/lib/scroll-lock';
import {useAnniversary} from './anniversary';
import {AnniversaryCurtain, AnniversaryNote, GoldLeaf, PreviewBar} from './anniversary-welcome';
import {Release} from './anniversary-balloons';
import {useCurtainPull} from './use-curtain-pull';

type Phase = 'loading' | 'opening' | 'idle';
const LoaderContext = createContext({isLoading: false, canReveal: true, beginNavigation: () => {}});
export const useCinemaLoader = () => useContext(LoaderContext);
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = (key: string) => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
const remember = (key: string) => { try { localStorage.setItem(key, '1'); } catch { /* Private windows may refuse; the welcome then shows again. */ } };
/** Someone is typing, choosing in a dialog, or chatting: midnight must not draw a curtain over that. */
const busy = () => Boolean(document.activeElement?.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open], .assistant-open, .mobile-menu-shell[data-open="true"]'));

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    if (signal.aborted) { resolve(); return; }
    const done = () => { clearTimeout(timer); signal.removeEventListener('abort', done); resolve(); };
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', done, {once: true});
  });
}

async function waitForFirstFrame(signal: AbortSignal) {
  // Await the logo/hero, not every lazy-loaded poster and gallery photograph.
  const images = Array.from(document.images).filter(image => image.loading !== 'lazy' && image.getBoundingClientRect().top < window.innerHeight);
  const imageTasks = images.map(image => new Promise<void>(resolve => {
    if (image.complete || signal.aborted) { resolve(); return; }
    const done = () => {
      image.removeEventListener('load', done);
      image.removeEventListener('error', done);
      signal.removeEventListener('abort', done);
      resolve();
    };
    image.addEventListener('load', done, {once: true});
    image.addEventListener('error', done, {once: true});
    signal.addEventListener('abort', done, {once: true});
  }));
  await Promise.race([
    Promise.allSettled([...imageTasks, document.fonts?.ready ?? Promise.resolve()]),
    wait(1600, signal),
  ]);
}

export function CinemaLoaderProvider({children, title = 'The show is about to begin.', caption = 'ENTERTAINING SINCE 1946'}: {children: ReactNode; title?: string; caption?: string}) {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>('loading');
  const [mounted, setMounted] = useState(false);
  const [intro, setIntro] = useState(true);
  const [sequence, setSequence] = useState(0);
  const isIntro = useRef(true);
  const started = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  const opening = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cycle = useRef(0);
  const shownPhase = useRef<Phase>('loading');
  // The anniversary: on a first visit the curtain stays closed for the welcome, until it is raised.
  const party = useAnniversary();
  const {due, on: celebrating, settle} = party;
  const [greeting, setGreeting] = useState(false);
  // While an open page changes over, the curtain already wears velvet: 'start' at midnight, 'end' when the day is done.
  const [turn, setTurn] = useState<'start' | 'end' | null>(null);
  const [leaf, setLeaf] = useState(0);
  const [note, setNote] = useState(false);
  const held = useRef(false);
  // The curtain is being pulled by hand, so the page behind it has to be ready to be seen.
  const [parting, setParting] = useState(false);
  const loader = useRef<HTMLDivElement>(null);

  const dismiss = useCallback(() => {
    if (shownPhase.current !== 'loading' || held.current) return;
    if (fallback.current) clearTimeout(fallback.current);
    if (opening.current) clearTimeout(opening.current);
    controller.current?.abort();
    shownPhase.current = 'opening';
    setPhase('opening');
    opening.current = setTimeout(() => {
      shownPhase.current = 'idle';
      setPhase('idle');
      setGreeting(false);
      setTurn(null);
      setParting(false);
    }, prefersReducedMotion() ? 0 : 900);
  }, []);

  const enter = useCallback(() => {
    if (!held.current) { dismiss(); return; }
    held.current = false;
    remember(party.seenKey);
    dismiss();
    setLeaf(count => count + 1);
  }, [dismiss, party.seenKey]);

  // Runs once, before the first paint after loading: is this browser's first visit of the anniversary?
  const first = useRef(celebrating ? party.seenKey : '');
  useLayoutEffect(() => {
    if (first.current && !seen(first.current)) { held.current = true; setGreeting(true); }
  }, []);

  // The clock or the admin's switch has changed what an open page should show: close the curtain, change the page behind it, open.
  const closing = useRef(false);
  const welcoming = useRef(false);
  useEffect(() => { welcoming.current = greeting; }, [greeting]);
  useEffect(() => {
    // It changed back before the curtain had closed.
    if (due === celebrating) { if (closing.current) { closing.current = false; held.current = false; dismiss(); } return; }
    // The day ended while the welcome was still waiting; the curtain is closed already.
    if (welcoming.current) { settle(); held.current = false; dismiss(); return; }
    if (busy()) { settle(); if (due) { setNote(true); setLeaf(count => count + 1); } return; }
    cycle.current += 1;
    controller.current?.abort();
    if (fallback.current) clearTimeout(fallback.current);
    if (opening.current) clearTimeout(opening.current);
    shownPhase.current = 'loading';
    isIntro.current = false;
    held.current = true;
    closing.current = true;
    setIntro(false);
    setTurn(due ? 'start' : 'end');
    setSequence(value => value + 1);
    setPhase('loading');
    const closed = setTimeout(() => {
      closing.current = false;
      settle();
      if (due) setGreeting(true);
    }, prefersReducedMotion() ? 0 : 470);
    return () => clearTimeout(closed);
  }, [celebrating, dismiss, due, settle]);
  useEffect(() => {
    if (turn !== 'end' || celebrating || phase !== 'loading') return;
    const thanked = setTimeout(() => { held.current = false; dismiss(); }, 2100);
    return () => clearTimeout(thanked);
  }, [celebrating, dismiss, phase, turn]);

  useCurtainPull(greeting && phase === 'loading', loader, useCallback(() => setParting(true), []), enter);
  useEffect(() => {
    if (!greeting) return;
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape' || (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement))) { event.preventDefault(); enter(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [enter, greeting]);

  const beginNavigation = useCallback(() => {
    cycle.current += 1;
    controller.current?.abort();
    if (fallback.current) clearTimeout(fallback.current);
    if (opening.current) clearTimeout(opening.current);
    started.current = performance.now();
    shownPhase.current = 'loading';
    isIntro.current = false;
    setIntro(false);
    setSequence(value => value + 1);
    setPhase('loading');
    // Also covers aborted/failed navigation, where pathname never changes.
    fallback.current = setTimeout(dismiss, 3500);
  }, [dismiss]);

  useEffect(() => {
    setMounted(true);
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference = () => { if (preference.matches) dismiss(); };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) dismiss(); };
    preference.addEventListener('change', onPreference);
    window.addEventListener('pageshow', restore);
    return () => {
      cycle.current += 1;
      controller.current?.abort();
      if (fallback.current) clearTimeout(fallback.current);
      if (opening.current) clearTimeout(opening.current);
      preference.removeEventListener('change', onPreference);
      window.removeEventListener('pageshow', restore);
    };
  }, [dismiss]);

  useLayoutEffect(() => {
    if (shownPhase.current !== 'loading') beginNavigation();
    const initial = isIntro.current;
    if (!started.current) started.current = performance.now();
    const current = cycle.current;
    const abort = new AbortController();
    controller.current?.abort();
    controller.current = abort;
    if (fallback.current) clearTimeout(fallback.current);
    fallback.current = setTimeout(dismiss, 3500);
    const minimum = prefersReducedMotion() ? 0 : initial ? 1100 : 560;
    void Promise.all([
      wait(Math.max(0, minimum - (performance.now() - started.current)), abort.signal),
      waitForFirstFrame(abort.signal),
    ]).then(() => {
      if (!abort.signal.aborted && cycle.current === current) dismiss();
    });
    return () => abort.abort();
  }, [pathname, beginNavigation, dismiss]);

  const isLoading = phase !== 'idle';
  useLayoutEffect(() => {
    if (!isLoading) return;
    return lockScroll();
  }, [isLoading]);
  return <LoaderContext.Provider value={{isLoading, canReveal: phase !== 'loading' || parting, beginNavigation}}>
    <div className="cinema-page" inert={mounted && isLoading} aria-busy={isLoading} data-loader-phase={phase}>{children}</div>
    {isLoading && <div key={sequence} ref={loader} className={turn ? 'cinema-loader gala' : 'cinema-loader'} data-phase={phase} data-intro={intro}>
      <div className="loader-curtain loader-curtain-left" aria-hidden="true"/>
      <div className="loader-curtain loader-curtain-right" aria-hidden="true"/>
      <div className="loader-valance" aria-hidden="true"/>
      {celebrating || turn ? <AnniversaryCurtain scene={greeting ? 'welcome' : turn === 'start' ? 'soon' : turn === 'end' ? 'farewell' : 'wait'} draw={intro || turn === 'start'} onEnter={enter}/> : <div className="loader-content" aria-hidden="true">
        <div className="loader-badge">
          <span className="loader-ring"/>
          <img src="/images/udayan-logo-loader.png" alt="" width="260" height="236" fetchPriority="high" decoding="sync"/>
        </div>
        <p className="loader-title">{title}</p>
        <div className="loader-track"><span/></div>
        <span className="loader-caption">{caption}</span>
      </div>}
      <div className="sr-only" role="status" aria-live="polite">{phase === 'opening' ? 'Your page is ready.' : 'Udayan Cinema. Preparing your page.'}</div>
      {intro && !greeting && phase === 'loading' && <button className="loader-skip" onClick={dismiss}>Skip intro <span aria-hidden="true">→</span></button>}
    </div>}
    <Release run={leaf}/><GoldLeaf run={leaf}/>
    {note && <AnniversaryNote onClose={() => setNote(false)}/>}
    {party.preview && <PreviewBar/>}
    <noscript><style>{'.cinema-loader{display:none!important}.cinema-page{visibility:visible!important}'}</style></noscript>
  </LoaderContext.Provider>;
}
