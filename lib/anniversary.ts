// Udayan's 80th anniversary: 27 December 1946 to 27 December 2026, celebrated for that day and the week after it. One schedule and one set of words for the website and
// the app, managed under Admin → 80th anniversary. Only data and clock arithmetic here, so every part shares and tests it.
export const anniversaryModes = ['schedule', 'on', 'off'] as const;
export type AnniversaryMode = typeof anniversaryModes[number];
/** When the theme shows. On a schedule it runs from `startsAt` up to, but not including, `endsAt`. */
export type AnniversaryPlan = {mode: AnniversaryMode; startsAt: string; endsAt: string};
/** *Words between stars* are set in gold; a new line is a new line. */
export type AnniversaryWords = {strip: string; bengali: string; welcomeHeading: string; welcomeText: string; welcomeButton: string; heroHeading: string; heroText: string};
export type Anniversary = AnniversaryPlan & {words: AnniversaryWords; /** App accounts that see the theme before everyone else, for trying it on a phone. */ testers: string[]; /** Their own rehearsal of the clock. Empty: they simply see the theme. */ trial: {startsAt: string; endsAt: string}};

export const defaultAnniversary: Anniversary = {
  mode: 'schedule', startsAt: '2026-12-27T00:00:00+05:30', endsAt: '2027-01-04T00:00:00+05:30',
  words: {
    strip: 'UDAYAN TURNS 80. THANK YOU, HOOGHLY.',
    bengali: 'আপনাদের ভালোবাসায় ৮০ বছর',
    welcomeHeading: 'Welcome to our\n*80th anniversary.*',
    welcomeText: 'On 27 December 1946, the first curtain rose at Udayan. Thank you for being part of every show since.',
    welcomeButton: 'Raise the curtain',
    heroHeading: 'Eighty years of\n*movie magic.*',
    heroText: '২৭ ডিসেম্বর ১৯৪৬ থেকে আজ। পাশে থাকার জন্য ধন্যবাদ।',
  },
  testers: [], trial: {startsAt: '', endsAt: ''},
};

export type AnniversaryState = {on: boolean; stage: 'off' | 'always' | 'before' | 'live' | 'after'; /** When it next changes by itself, if it will. */ next: number | null};
export function anniversaryState({mode, startsAt, endsAt}: AnniversaryPlan, now: number): AnniversaryState {
  if (mode === 'on') return {on: true, stage: 'always', next: null};
  if (mode === 'off') return {on: false, stage: 'off', next: null};
  const start = Date.parse(startsAt), end = Date.parse(endsAt);
  if (!(start < end) || now >= end) return {on: false, stage: 'after', next: null};
  return now < start ? {on: false, stage: 'before', next: start} : {on: true, stage: 'live', next: end};
}
/** Showing now, or still to come by itself. Once this is false, pages leave everything about the anniversary out. */
export const anniversaryAhead = (plan: AnniversaryPlan, now: number) => !['off', 'after'].includes(anniversaryState(plan, now).stage);
export const samePlan = (a: AnniversaryPlan, b: AnniversaryPlan) => a.mode === b.mode && a.startsAt === b.startsAt && a.endsAt === b.endsAt;

// Date and time fields carry no time zone. Here they always mean the clock in India, wherever the server or the admin is.
const india = 5.5 * 36e5;
export const toIndiaInput = (iso: string) => {const at = Date.parse(iso); return Number.isNaN(at) ? '' : new Date(at + india).toISOString().slice(0, 16);};
export function fromIndiaInput(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return '';
  const iso = `${value}:00+05:30`;
  // Round trip, so an impossible date such as 31 February is refused rather than moved.
  return toIndiaInput(iso) === value ? iso : '';
}
export const indiaTime = (iso: string) => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'}).format(new Date(iso));

/** A signed-in admin's private look at the theme, or a rehearsal of its clock. Kept in a cookie in that admin's browser only. */
export type AnniversaryPreview = {kind: 'look' | 'rehearsal'; id: string; startsAt: string; endsAt: string};
export const previewCookie = 'udayan_anniversary';
export const rehearsal = {wait: 20, length: 90};
export const packPreview = ({kind, id, startsAt, endsAt}: AnniversaryPreview) => kind === 'look' ? `look.${id}` : `rehearsal.${id}.${Date.parse(startsAt)}.${Date.parse(endsAt)}`;
export function readPreview(value: string | undefined): AnniversaryPreview | null {
  const match = /^(?:look\.([a-z\d]{6,16})|rehearsal\.([a-z\d]{6,16})\.(\d{13})\.(\d{13}))$/.exec(value || '');
  if (!match) return null;
  return match[1] ? {kind: 'look', id: match[1], startsAt: '', endsAt: ''} : {kind: 'rehearsal', id: match[2], startsAt: new Date(Number(match[3])).toISOString(), endsAt: new Date(Number(match[4])).toISOString()};
}
export const previewPlan = (preview: AnniversaryPreview): AnniversaryPlan => preview.kind === 'look' ? {mode: 'on', startsAt: '', endsAt: ''} : {mode: 'schedule', startsAt: preview.startsAt, endsAt: preview.endsAt};

/** Minutes from saving until a rehearsal in the app starts, and how long it lasts: time to pick up the phone and open the app. */
export const appRehearsal = {wait: 2, length: 3};
/** What a test account's app follows. Once the theme is on for everyone, and after a rehearsal, that is the public plan. */
export function testerPlan({mode, startsAt, endsAt, trial}: Anniversary, now: number): AnniversaryPlan {
  const plan = {mode, startsAt, endsAt};
  if (anniversaryState(plan, now).on) return plan;
  if (!trial.startsAt) return {mode: 'on', startsAt: '', endsAt: ''};
  return now < Date.parse(trial.endsAt) ? {mode: 'schedule', ...trial} : plan;
}
/** What the app needs to do the same. `trial` marks a test account, which gets the welcome at every opening. */
export type AppAnniversary = {plan: AnniversaryPlan; words: AnniversaryWords; trial: boolean; now: number};

/** What a page needs to run the theme by itself: the plan, the words and the server's own clock. */
export type AnniversaryFeed = {plan: AnniversaryPlan; words: AnniversaryWords; preview: AnniversaryPreview | null; now: number};
