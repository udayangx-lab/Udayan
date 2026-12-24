import {createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode} from 'react';
import {AppState as Phone} from 'react-native';
import {anniversaryState, drift, type Anniversary, type AnniversaryPlan, type AnniversaryWords} from './anniversary';
import {api} from './api';
import {useApp} from './app-state';
import {load, save} from './storage';
import {galaTop, redTop, rubyGrad, velvetGrad} from './theme';

/** The curtain: at the opening of the app, or closing over an open app because the day starts or ends. */
export type Act = 'open' | 'start' | 'end';
type Value = {
  /** What the app shows. */ on: boolean; /** What the clock says it should show. On an open app the curtain closes first and then calls `settle`. */ due: boolean; settle: () => void;
  words: AnniversaryWords; /** This phone hasn't had the welcome yet. */ greet: boolean; /** It has been shown since the app was opened. */ welcomed: boolean; welcome: () => void;
  /** The saved plan has been read. */ read: boolean; /** Whether it is on is certain enough to open the app. */ known: boolean; act: Act | null; setAct: (act: Act | null) => void;
};
const none: AnniversaryPlan = {mode: 'off', startsAt: '', endsAt: ''}, silent: AnniversaryWords = {strip: '', bengali: '', welcomeHeading: '', welcomeText: '', welcomeButton: '', heroHeading: '', heroText: ''};
const Context = createContext<Value>({on: false, due: false, settle: () => {}, words: silent, greet: false, welcomed: false, welcome: () => {}, read: false, known: false, act: null, setAct: () => {}});
export const useParty = () => use(Context);
/** The colours of the day: ruby bars and red page tops, or velvet ones on the anniversary. */
export const useDye = () => {const {on} = useParty(); return on ? {on, bar: velvetGrad, top: galaTop} : {on, bar: rubyGrad, top: redTop};};

/**
 * Udayan's 80th anniversary, scheduled and switched under Admin → 80th anniversary. The plan is kept on the phone, so it
 * starts and ends to the second without signal too; an open app asks once a minute, so the admin's switch reaches it.
 */
export function PartyProvider({children}: {children: ReactNode}) {
  const {booted, user} = useApp(), [feed, setFeed] = useState<Anniversary | null>(null), [skew, setSkew] = useState(0), [read, setRead] = useState(false), [known, setKnown] = useState(false);
  const [seen, setSeen] = useState(''), [welcomed, setWelcomed] = useState(false), [act, setAct] = useState<Act | null>(null), [now, setNow] = useState(Date.now), [on, setOn] = useState(false);

  useEffect(() => {
    void Promise.all([load<Anniversary>('anniversary'), load<string>('anniversary-seen')]).then(([saved, key]) => {if (saved) {setFeed(saved); setKnown(true);} setSeen(key || ''); setNow(Date.now()); setRead(true);});
    // A slow connection never holds the opening up for this.
    const late = setTimeout(() => setKnown(true), 3500);
    return () => clearTimeout(late);
  }, []);
  const check = useCallback(async () => {
    const answer = await api<Anniversary & {now: number}>('/anniversary', {timeout: 8000}).catch(() => null);
    if (answer?.plan) {
      const {now: server, ...next} = answer;
      setSkew(drift(server, Date.now()));
      setFeed(current => {if (JSON.stringify(current) === JSON.stringify(next)) return current; void save('anniversary', next); return next;});
    }
    setKnown(true);
  }, []);
  // Again when someone signs in or out, because a test account has a plan of its own.
  useEffect(() => {
    if (!booted) return;
    void check();
    const timer = setInterval(() => {if (Phone.currentState === 'active') void check();}, 6e4), listener = Phone.addEventListener('change', state => {if (state === 'active') void check();});
    return () => {clearInterval(timer); listener.remove();};
  }, [booted, check, user?.id]);

  const plan = feed?.plan || none, due = read && anniversaryState(plan, now).on;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const at = Date.now() + skew, {next} = anniversaryState(plan, at);
      setNow(at);
      if (next !== null) timer = setTimeout(tick, Math.min(Math.max(next - at, 0) + 15, 6e5));
    };
    tick();
    // Timers sleep while the phone does; the clock is read again when someone comes back.
    const listener = Phone.addEventListener('change', state => {if (state === 'active') tick();});
    return () => {clearTimeout(timer); listener.remove();};
  }, [plan, skew]);

  // A test account is welcomed at every opening and again when a rehearsal starts, so its welcomes are only remembered until the app closes.
  const trial = Boolean(feed?.trial), key = (trial ? 'trial ' : '') + (plan.mode === 'on' ? 'on' : plan.startsAt), greet = due && seen !== key;
  const settle = useCallback(() => setOn(due), [due]);
  const welcome = useCallback(() => {setWelcomed(true); setSeen(key); if (!trial) void save('anniversary-seen', key);}, [trial, key]);
  const words = feed?.words || silent;
  const value = useMemo<Value>(() => ({on, due, settle, words, greet, welcomed, welcome, read, known, act, setAct}), [on, due, settle, words, greet, welcomed, welcome, read, known, act]);
  return <Context value={value}>{children}</Context>;
}
