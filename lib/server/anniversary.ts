import {cache} from 'react';
import {cookies} from 'next/headers';
import {connection} from 'next/server';
import {can, getAdmin} from './auth';
import {merge, readSetting, writeSetting} from './content';
import {anniversaryModes, defaultAnniversary, previewCookie, previewPlan, readPreview, samePlan, testerPlan, type Anniversary, type AnniversaryFeed, type AppAnniversary} from '@/lib/anniversary';
import {currentYears} from '@/lib/since';
import {readSession} from './app/accounts';

export async function readAnniversary(): Promise<Anniversary> {
  const saved = currentYears(merge(defaultAnniversary, await readSetting<Partial<Anniversary>>('anniversary')));
  return {...saved, mode: anniversaryModes.includes(saved.mode) ? saved.mode : defaultAnniversary.mode, testers: saved.testers.filter(item => typeof item === 'string')};
}
export async function saveAnniversary(update: Partial<Anniversary>) {await writeSetting('anniversary', {...await readAnniversary(), ...update});}

/** The plan everyone follows, with the server's clock. Never the reason a page or the listings fail. */
export async function publicPlan() {
  try {const {mode, startsAt, endsAt} = await readAnniversary(); return {plan: {mode, startsAt, endsAt}, now: Date.now()};}
  catch (error) {console.error('[anniversary]', error); return null;}
}

/** For the app: the public plan, or the trial for a signed-in test account. */
export async function appAnniversary(token: string): Promise<AppAnniversary> {
  const settings = await readAnniversary(), {mode, startsAt, endsAt, words, testers} = settings, now = Date.now(), plan = {mode, startsAt, endsAt};
  const user = testers.length && token ? await readSession(token) : null;
  const own = user && testers.includes(user.email.toLowerCase()) ? testerPlan(settings, now) : plan;
  return {plan: own, words, trial: !samePlan(own, plan), now};
}

/** For the website's pages: the public plan, or a signed-in admin's own preview of it. */
export const siteAnniversary = cache(async (): Promise<AnniversaryFeed> => {
  await connection();
  const [settings, jar] = await Promise.all([readAnniversary().catch(error => {console.error('[anniversary]', error); return defaultAnniversary;}), cookies()]);
  const asked = readPreview(jar.get(previewCookie)?.value), admin = asked && await getAdmin(), preview = asked && admin && can(admin, 'content') ? asked : null;
  const {mode, startsAt, endsAt, words} = settings;
  return {plan: preview ? previewPlan(preview) : {mode, startsAt, endsAt}, words, preview, now: Date.now()};
});
