import {createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {AppState as Phone, Platform} from 'react-native';
import {api, ApiError, setToken, version, type Cinema, type Film, type Listings, type SavedFilm, type Show, type SoonFilm, type Start, type User} from './api';
import {load, loadToken, save, saveToken} from './storage';
import {askNotifications, cancel, exactAllowed, notificationsAllowed, pushAddress, schedule, scheduledIds} from './notify';
import {morningOf, today} from './dates';
import {setMotion} from './motion';

export type Reminder = {key: string; notification: string; title: string; text: string; at: string; film: string; poster: string; /** What the notification says and when it comes, kept so it can be set again if the phone drops it. */ alert?: {title: string; body: string; when: string}};
/** Minutes before a show its reminder comes: an hour, or a quarter of an hour once the show is nearer than that. Nothing if it is about to start. */
export function reminderLead(at: string, now = Date.now()) {const minutes = (Date.parse(at) - now) / 6e4; return minutes > 61 ? 60 : minutes > 16 ? 15 : 0;}
type Prefs = {introSeen: boolean; /** The permission screen has been shown. */ asked: boolean; welcomed: boolean; cinema: string; news: boolean; /** Animations, once someone has chosen; until then the usual. */ motion?: boolean};
const firstPrefs: Prefs = {introSeen: false, asked: false, welcomed: false, cinema: '', news: false};
type Value = {
  /** What the phone had saved has been read. */ booted: boolean; ready: boolean; /** The opening animation has finished. */ opened: boolean; setOpened: (opened: boolean) => void; start: Start | null; listings: Listings | null; offline: boolean; refresh: () => Promise<void>;
  prefs: Prefs; setPrefs: (changes: Partial<Prefs>) => void; cinema: Cinema | null; chooseCinema: (id: string) => void;
  user: User | null; signIn: (result: {token: string; user: User}) => Promise<void>; signOut: () => Promise<void>; setUser: (user: User) => void;
  saved: SavedFilm[]; toggleSaved: (film: SavedFilm) => Promise<boolean>;
  reminders: Reminder[]; remindShow: (film: Film, show: Show, cinema: Cinema) => Promise<'set' | 'removed' | 'blocked' | 'late'>; dropReminder: (key: string) => Promise<void>;
  setNews: (on: boolean) => Promise<boolean>; track: (name: string, label?: string) => void;
};
const Context = createContext<Value | null>(null);
export const useApp = () => {const value = use(Context); if (!value) throw new Error('useApp needs AppProvider'); return value;};
const randomId = () => Array.from({length: 24}, () => Math.floor(Math.random() * 36).toString(36)).join('');

export function AppProvider({children}: {children: ReactNode}) {
  const [booted, setBooted] = useState(false), [ready, setReady] = useState(false), [opened, setOpened] = useState(false), [start, setStart] = useState<Start | null>(null), [listings, setListings] = useState<Listings | null>(null), [offline, setOffline] = useState(false);
  const [prefs, putPrefs] = useState(firstPrefs), [user, putUser] = useState<User | null>(null), [saved, setSaved] = useState<SavedFilm[]>([]), [reminders, setReminders] = useState<Reminder[]>([]);
  const install = useRef(''), device = useRef(''), lastLoad = useRef(0);

  const setPrefs = useCallback((changes: Partial<Prefs>) => putPrefs(current => {const next = {...current, ...changes}; void save('prefs', next); return next;}), []);
  useEffect(() => {if (prefs.motion !== undefined) setMotion(prefs.motion);}, [prefs.motion]);
  const setUser = useCallback((next: User) => {putUser(next); void save('user', next);}, []);
  const track = useCallback((name: string, label = '') => {if (install.current) void api('/event', {method: 'POST', body: {name, label, install: install.current}}).catch(() => {});}, []);

  // Both answers are kept on the phone, so the app opens straight away and still shows the last listings without signal.
  const refresh = useCallback(async () => {
    lastLoad.current = Date.now();
    const [a, b] = await Promise.allSettled([api<Start>('/start'), api<Listings>('/listings')]);
    if (a.status === 'fulfilled') {setStart(a.value); void save('start', a.value);}
    if (b.status === 'fulfilled') {setListings(b.value); void save('listings', b.value);}
    setOffline(a.status === 'rejected' && b.status === 'rejected');
  }, []);
  const endSession = useCallback(() => {setToken(''); putUser(null); void saveToken(''); void save('user', null);}, []);

  useEffect(() => {void (async () => {
    const [p, s, l, u, films, list, id, token] = await Promise.all([load<Prefs>('prefs'), load<Start>('start'), load<Listings>('listings'), load<User>('user'), load<SavedFilm[]>('saved'), load<Reminder[]>('reminders'), load<string>('install'), loadToken()]);
    install.current = id || randomId(); if (!id) void save('install', install.current);
    if (p) {putPrefs({...firstPrefs, ...p}); setMotion(p.motion ?? null);} if (s) setStart(s); if (l) setListings(l); if (films) setSaved(films);
    setReminders((list || []).filter(item => Date.parse(item.at) > Date.now()));
    if (token && u) {setToken(token); putUser(u); void api<{user: User}>('/me').then(result => {setUser(result.user); setSaved(result.user.saved);}).catch(error => {if (error instanceof ApiError && error.status === 401) endSession();});}
    setBooted(true); track('open');
    // With nothing saved yet the first screens wait for the first answer; afterwards it loads behind them.
    if (s && l) void refresh(); else await refresh();
    setReady(true);
  })();}, [endSession, refresh, setUser, track]);

  // Coming back to the app after a few minutes brings fresh showtimes.
  useEffect(() => {
    const listener = Phone.addEventListener('change', state => {if (state === 'active' && Date.now() - lastLoad.current > 5 * 6e4) void refresh();});
    return () => listener.remove();
  }, [refresh]);

  // Opened a moment too early, or in a dead spot: it tries again by itself until the shows arrive.
  useEffect(() => {
    if (!offline) return;
    const timer = setInterval(() => {if (Phone.currentState === 'active') void refresh();}, 12e3);
    return () => clearInterval(timer);
  }, [offline, refresh]);

  const register = useCallback(async (cinema: string) => {
    if (!await notificationsAllowed()) return;
    device.current ||= await pushAddress();
    if (device.current) await api('/device', {method: 'POST', body: {token: device.current, cinema}}).catch(() => {});
  }, []);
  useEffect(() => {if (ready && prefs.news) void register(prefs.cinema);}, [ready, prefs.news, prefs.cinema, user?.id, register]);

  const chooseCinema = useCallback((id: string) => {
    setPrefs({cinema: id});
    if (user) void api<{user: User}>('/me', {method: 'PATCH', body: {cinema: id}}).then(result => setUser(result.user)).catch(() => {});
  }, [setPrefs, setUser, user]);

  const signIn = useCallback(async (result: {token: string; user: User}) => {
    setToken(result.token); await saveToken(result.token); setUser(result.user);
    // Films saved before signing in join the account's list.
    const merged = [...saved, ...result.user.saved.filter(film => !saved.some(item => item.id === film.id))];
    setSaved(merged); void save('saved', merged);
    if (merged.length !== result.user.saved.length) void api('/me', {method: 'PATCH', body: {saved: merged}}).catch(() => {});
    setPrefs({introSeen: true, welcomed: true, ...(result.user.cinema && !prefs.cinema ? {cinema: result.user.cinema} : {})});
  }, [prefs.cinema, saved, setPrefs, setUser]);
  const signOut = useCallback(async () => {
    await api('/auth/logout', {method: 'POST', body: {device: device.current, platform: Platform.OS, cinema: prefs.cinema}}).catch(() => {});
    endSession(); setSaved([]); void save('saved', null);
  }, [endSession, prefs.cinema]);

  const putReminders = useCallback((change: (list: Reminder[]) => Reminder[]) => setReminders(list => {const next = change(list).sort((a, b) => a.at.localeCompare(b.at)); void save('reminders', next); return next;}), []);
  const dropReminder = useCallback(async (key: string) => {
    const found = reminders.find(item => item.key === key);
    if (found) {await cancel(found.notification); putReminders(list => list.filter(item => item.key !== key));}
  }, [putReminders, reminders]);
  const remindShow = useCallback<Value['remindShow']>(async (film, show, cinema) => {
    const key = `show:${show.id}`;
    if (reminders.some(item => item.key === key)) {await dropReminder(key); return 'removed';}
    const lead = reminderLead(show.at), when = new Date(Date.parse(show.at) - lead * 6e4);
    if (!lead) return 'late';
    if (!await askNotifications()) return 'blocked';
    // The show's own time, not "in an hour", so the words stay true even if the phone delivers it late.
    const alert = {title: `${film.title} starts at ${show.time}`, body: `Udayan ${cinema.name}, ${show.screen.toLowerCase().replace(/^./, letter => letter.toUpperCase())}. See you at the cinema!`, when: when.toISOString()};
    const notification = await schedule(alert.title, alert.body, when, `/film/${film.id}`);
    if (!notification) return 'blocked';
    putReminders(list => [...list, {key, notification, title: film.title, text: `${show.time} · Udayan ${cinema.name}`, at: show.at, film: film.id, poster: film.poster, alert}]);
    track('remind', film.title); return 'set';
  }, [dropReminder, putReminders, reminders, track]);

  // Sets again whatever the phone has dropped, and everything once exact alarms are allowed, so a reminder in the list is always one that will come.
  const held = useRef<boolean | null>(null), list = useRef(reminders);
  useEffect(() => {list.current = reminders;}, [reminders]);
  const checkReminders = useCallback(async () => {
    const exact = await exactAllowed(), all = exact && held.current === false;
    held.current = exact;
    if (!await notificationsAllowed()) return;
    const ids = await scheduledIds();
    for (const {alert, notification, film} of list.current)
      if (alert && Date.parse(alert.when) > Date.now() && (all || !ids.includes(notification))) await schedule(alert.title, alert.body, new Date(alert.when), `/film/${film}`, notification);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const check = () => void checkReminders().catch(() => {});
    check();
    const listener = Phone.addEventListener('change', state => {if (state === 'active') check();});
    return () => listener.remove();
  }, [ready, checkReminders]);

  /** Saves or removes a film. A saved film that isn't out yet also gets a reminder on its release morning, if allowed. */
  const toggleSaved = useCallback(async (film: SavedFilm) => {
    const adding = !saved.some(item => item.id === film.id), next = adding ? [film, ...saved] : saved.filter(item => item.id !== film.id), key = `film:${film.id}`;
    setSaved(next); void save('saved', next);
    if (user) void api('/me', {method: 'PATCH', body: {saved: next}}).catch(() => {});
    if (!adding) {await dropReminder(key); return false;}
    track('save', film.title);
    const day = film.releaseDate && film.releaseDate > today() ? film.releaseDate : '';
    // The bell rings first; the phone's question, if there is one, comes once it has settled.
    if (day && !await notificationsAllowed()) await new Promise(done => setTimeout(done, 1100));
    if (day && await askNotifications()) {
      const when = morningOf(day), alert = {title: `${film.title} is out today`, body: 'See today’s shows at your Udayan.', when: when.toISOString()}, notification = await schedule(alert.title, alert.body, when, `/film/${film.id}`);
      if (notification) putReminders(list => [...list, {key, notification, title: film.title, text: 'Release day', at: when.toISOString(), film: film.id, poster: film.poster, alert}]);
    }
    return true;
  }, [dropReminder, putReminders, saved, track, user]);

  const setNews = useCallback(async (on: boolean) => {
    if (on && !await askNotifications()) return false;
    if (!on && device.current) void api('/device', {method: 'DELETE', body: {token: device.current}}).catch(() => {});
    setPrefs({news: on}); return true;
  }, [setPrefs]);

  const cinema = useMemo(() => start?.cinemas.find(item => item.id === prefs.cinema) || start?.cinemas[0] || null, [prefs.cinema, start]);
  const value = useMemo<Value>(() => ({booted, ready, opened, setOpened, start, listings, offline, refresh, prefs, setPrefs, cinema, chooseCinema, user, signIn, signOut, setUser, saved, toggleSaved, reminders, remindShow, dropReminder, setNews, track}),
    [booted, ready, opened, start, listings, offline, refresh, prefs, setPrefs, cinema, chooseCinema, user, signIn, signOut, setUser, saved, toggleSaved, reminders, remindShow, dropReminder, setNews, track]);
  return <Context value={value}>{children}</Context>;
}

/** Ignores shows that began since the listings were loaded. */
export const upcomingShows = (film: Film, now = Date.now()) => film.shows.filter(show => Date.parse(show.at) > now);
export function filmsAt(listings: Listings | null, cinemaId?: string): Film[] {
  return (listings?.venues[cinemaId || '']?.movies || []).map(film => ({...film, shows: upcomingShows(film)})).filter(film => film.shows.length);
}
/** Coming soon, without films that already have shows at either cinema. */
export function soonFilms(listings: Listings | null) {
  const plain = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), playing = Object.values(listings?.venues || {}).flatMap(venue => venue.movies).filter(film => upcomingShows(film).length);
  const ids = new Set(playing.map(film => film.id)), titles = new Set(playing.map(film => plain(film.title)));
  return (listings?.soon || []).filter(film => !ids.has(film.id) && !titles.has(plain(film.title)));
}
export function findFilm(listings: Listings | null, id: string): {film?: Film; soon?: SoonFilm} {
  const film = Object.values(listings?.venues || {}).flatMap(venue => venue.movies).find(item => item.id === id);
  return {film, soon: listings?.soon.find(item => item.id === id)};
}
/** True when this app is older than the oldest version the admin allows. */
export function outdated(min: string) {
  const [a, b] = [version, min].map(value => value.split('.').map(Number));
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0);
  return false;
}
