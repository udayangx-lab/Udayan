'use client';

import {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {anniversaryState, defaultAnniversary, samePlan, type AnniversaryFeed, type AnniversaryPlan, type AnniversaryPreview, type AnniversaryWords} from '@/lib/anniversary';

type Party = {
  /** What the page shows. */ on: boolean; words: AnniversaryWords; preview: AnniversaryPreview | null;
  /** What the clock says it should show. When it changes on an open page, the curtain closes first and then calls `settle`. */ due: boolean; settle: () => void;
  /** What this browser remembers once the welcome has been seen. Each preview has its own. */ seenKey: string;
  /** The plan and clock from the minute-by-minute listings, so the admin's switch also reaches pages already open. */ sync: (feed: {plan: AnniversaryPlan; now: number} | null | undefined) => void;
  /** The server's time now. */ clock: () => number; plan: AnniversaryPlan;
};
const PartyContext = createContext<Party>({on: false, due: false, settle: () => {}, words: defaultAnniversary.words, preview: null, seenKey: '', sync: () => {}, clock: () => 0, plan: {mode: 'off', startsAt: '', endsAt: ''}});
export const useAnniversary = () => useContext(PartyContext);

/** Ignores the seconds a page takes to arrive, but corrects a phone or computer whose clock is really wrong. */
const drift = (server: number) => {const gap = server - Date.now(); return Math.abs(gap) < 8000 ? 0 : gap;};

/** Runs the anniversary theme for the whole website: on and off at the set second, even on pages that stay open. */
export function AnniversaryProvider({feed, children}: {feed: AnniversaryFeed; children: ReactNode}) {
  const [plan, setPlan] = useState(feed.plan), [now, setNow] = useState(feed.now), offset = useRef(0);
  const {on: due} = anniversaryState(plan, now), [on, setOn] = useState(due);
  const settle = useCallback(() => setOn(due), [due]);
  const clock = useCallback(() => Date.now() + offset.current, []);

  useEffect(() => {
    // Within seconds of midnight a slightly slow clock would switch the theme off again; there the server's word counts.
    const agree = anniversaryState(feed.plan, Date.now()).on === anniversaryState(feed.plan, feed.now).on;
    offset.current = agree ? drift(feed.now) : feed.now - Date.now();
  }, [feed.now, feed.plan]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const at = clock(), {next} = anniversaryState(plan, at);
      setNow(at);
      // Browsers cut very long waits short, so a far-off start is approached in steps.
      if (next !== null) timer = setTimeout(tick, Math.min(Math.max(next - at, 0) + 15, 6 * 36e5));
    };
    tick();
    // Timers sleep in a background tab; the clock is read again when someone comes back to it.
    const wake = () => {if (!document.hidden) tick();};
    document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake);
    return () => {clearTimeout(timer); document.removeEventListener('visibilitychange', wake); window.removeEventListener('pageshow', wake);};
  }, [clock, plan]);

  // The browser's own bar follows the page's colour.
  useEffect(() => {
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!bar || !on) return;
    const usual = bar.content; bar.content = '#3A0610';
    return () => {bar.content = usual;};
  }, [on]);

  const preview = feed.preview;
  const sync = useCallback<Party['sync']>(next => {
    if (preview || !next?.plan) return;
    offset.current = drift(next.now);
    setPlan(current => samePlan(current, next.plan) ? current : next.plan);
  }, [preview]);
  const seenKey = 'udayan-80:' + (preview ? preview.id : plan.mode === 'on' ? 'on' : plan.startsAt);
  const value = useMemo<Party>(() => ({on, due, settle, words: feed.words, preview, seenKey, sync, clock, plan}), [on, due, settle, feed.words, preview, seenKey, sync, clock, plan]);
  return <PartyContext.Provider value={value}><div className={on ? 'site-root gala' : 'site-root'}>{children}</div></PartyContext.Provider>;
}

/** Shows `party` while the theme is on, and the usual content the rest of the time. */
export function OnAnniversary({party, children = null}: {party?: ReactNode; children?: ReactNode}) {
  const {on} = useAnniversary();
  return on && party ? party : children;
}
