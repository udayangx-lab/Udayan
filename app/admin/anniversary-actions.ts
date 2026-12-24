'use server';

import {requireAdmin} from '@/lib/server/auth';
import {logActivity} from '@/lib/server/activity';
import {back, emailList, field, isEmail} from '@/lib/server/admin-helpers';
import {saveAnniversary} from '@/lib/server/anniversary';
import {anniversaryModes, appRehearsal, defaultAnniversary, fromIndiaInput, indiaTime, type AnniversaryMode, type AnniversaryWords} from '@/lib/anniversary';

// Everything under Admin → 80th anniversary. Open pages follow the change within a minute; new visits at once.
const page = '/admin/anniversary';

export async function setAnniversaryMode(formData: FormData) {
  const admin = await requireAdmin('content');
  const mode = field(formData, 'mode', 20) as AnniversaryMode;
  if (!anniversaryModes.includes(mode)) back(page, {error: 'Choose Off, On schedule or On now.'});
  await saveAnniversary({mode});
  await logActivity(admin, {off: 'Switched the anniversary theme off', schedule: 'Set the anniversary theme to follow its schedule', on: 'Switched the anniversary theme on for everyone'}[mode]);
  back(page, {notice: `anniversary-${mode}`});
}

export async function saveAnniversarySchedule(formData: FormData) {
  const admin = await requireAdmin('content');
  const original = formData.get('original') === 'yes', {startsAt, endsAt} = original ? defaultAnniversary : {startsAt: fromIndiaInput(field(formData, 'startsAt', 20)), endsAt: fromIndiaInput(field(formData, 'endsAt', 20))};
  if (!startsAt || !endsAt) back(page + '#schedule', {error: 'Choose a full start and end date with a time.'});
  if (Date.parse(endsAt) <= Date.parse(startsAt)) back(page + '#schedule', {error: 'The end must be later than the start.'});
  if (Date.parse(endsAt) <= Date.now()) back(page + '#schedule', {error: 'That end time has already passed. Choose a later one.'});
  await saveAnniversary({mode: 'schedule', startsAt, endsAt});
  await logActivity(admin, `Scheduled the anniversary theme from ${indiaTime(startsAt)} to ${indiaTime(endsAt)}`);
  back(page + '#schedule', {notice: 'anniversary-schedule'});
}

export async function saveAnniversaryWords(formData: FormData) {
  const admin = await requireAdmin('content');
  const limits: Record<keyof AnniversaryWords, number> = {strip: 90, bengali: 60, welcomeHeading: 80, welcomeText: 220, welcomeButton: 32, heroHeading: 70, heroText: 120};
  const words = Object.fromEntries(Object.entries(limits).map(([key, limit]) => [key, field(formData, key, limit).replace(/\r\n?/g, '\n')])) as AnniversaryWords;
  if (!words.bengali || !words.welcomeHeading || !words.welcomeButton || !words.heroHeading) back(page + '#words', {error: 'The Bengali line, both headings and the button need words.'});
  await saveAnniversary({words});
  await logActivity(admin, 'Updated the words of the anniversary theme');
  back(page + '#words', {notice: 'anniversary-words'});
}

export async function saveAnniversaryTesters(formData: FormData) {
  const admin = await requireAdmin('content');
  const testers = emailList(field(formData, 'testers', 600));
  const wrong = testers.find(email => !isEmail(email));
  if (wrong) back(page + '#test', {error: `“${wrong}” is not an email address.`});
  if (testers.length > 10) back(page + '#test', {error: 'Add up to 10 accounts.'});
  const rehearse = field(formData, 'show', 20) === 'rehearsal', from = Math.ceil(Date.now() / 6e4 + appRehearsal.wait) * 6e4;
  if (rehearse && !testers.length) back(page + '#test', {error: 'Add the email of an app account first.'});
  await saveAnniversary({testers, trial: rehearse ? {startsAt: new Date(from).toISOString(), endsAt: new Date(from + appRehearsal.length * 6e4).toISOString()} : defaultAnniversary.trial});
  const who = `${testers.length} app ${testers.length === 1 ? 'account' : 'accounts'}`;
  await logActivity(admin, !testers.length ? 'Ended the anniversary trial in the app' : rehearse ? `Started an anniversary rehearsal for ${who}` : `Let ${who} try the anniversary theme`);
  back(page + '#test', {notice: !testers.length ? 'anniversary-no-testers' : rehearse ? 'anniversary-rehearsal' : 'anniversary-testers'});
}
