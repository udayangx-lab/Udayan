// When Udayan's 80th anniversary shows in the app. The same arithmetic as lib/anniversary.ts on the website, copied because
// the app is built from this folder alone; tests/anniversary.test.mjs holds the two together.
export type AnniversaryPlan = {mode: 'schedule' | 'on' | 'off'; startsAt: string; endsAt: string};
/** *Words between stars* are set in gold; a new line is a new line. */
export type AnniversaryWords = {strip: string; bengali: string; welcomeHeading: string; welcomeText: string; welcomeButton: string; heroHeading: string; heroText: string};
/** What the server says. `trial`: this account is trying it before everyone else, and is welcomed at every opening. */
export type Anniversary = {plan: AnniversaryPlan; words: AnniversaryWords; trial: boolean};

/** Whether it shows at this moment, and when that next changes by itself. */
export function anniversaryState({mode, startsAt, endsAt}: AnniversaryPlan, now: number): {on: boolean; next: number | null} {
  if (mode !== 'schedule') return {on: mode === 'on', next: null};
  const start = Date.parse(startsAt), end = Date.parse(endsAt);
  if (!(start < end) || now >= end) return {on: false, next: null};
  return now < start ? {on: false, next: start} : {on: true, next: end};
}
/** Ignores the moments an answer takes to arrive, but corrects a phone whose clock is really wrong. */
export const drift = (server: number, now: number) => Math.abs(server - now) < 8000 ? 0 : server - now;
