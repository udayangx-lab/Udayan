'use server';

import {requireAdmin} from '@/lib/server/auth';
import {logActivity} from '@/lib/server/activity';
import {back, field} from '@/lib/server/admin-helpers';
import {allow} from '@/lib/server/rate-limit';
import {readContent} from '@/lib/server/content';
import {readAppSettings, saveAppSettings} from '@/lib/server/app/settings';
import {sendNotice} from '@/lib/server/app/devices';
import {appPasswordProblem, deleteAppUser, endAllAppSessions, getAppUser, updateAppUser} from '@/lib/server/app/accounts';
import {homeSections, introScenes, isAppLink, versionPattern, type HomeSection, type IntroScene} from '@/lib/app-settings';

// Everything under Admin → Application.
const on = (formData: FormData, key: string) => formData.get(key) === 'on';
/** A link picked from the list, or typed under "Other". */
const link = (formData: FormData) => field(formData, 'link', 400) === 'other' ? field(formData, 'customLink', 400) : field(formData, 'link', 400);

export async function saveAppIntro(formData: FormData) {
  const admin = await requireAdmin('content');
  const slides = [0, 1, 2, 3].map(index => ({scene: field(formData, `scene-${index}`, 20) as IntroScene, title: field(formData, `title-${index}`, 80), text: field(formData, `text-${index}`, 180)}))
    .filter(slide => introScenes.includes(slide.scene) && slide.title);
  if (!slides.length) back('/admin/app/screens#intro', {error: 'Keep at least one intro screen with a title.'});
  await saveAppSettings({intro: {enabled: on(formData, 'enabled'), slides}});
  await logActivity(admin, 'Updated the app’s intro screens');
  back('/admin/app/screens#intro', {notice: 'app-saved'});
}

export async function saveAppHome(formData: FormData) {
  const admin = await requireAdmin('content');
  const target = link(formData), image = field(formData, 'image', 400), enabled = on(formData, 'banner'), title = field(formData, 'title', 80);
  if (!isAppLink(target)) back('/admin/app/screens#home', {error: 'Choose where the banner leads, or enter an address starting with https://.'});
  if (image && !/^\/(media|images)\/[\w.\-/]+$/.test(image)) back('/admin/app/screens#home', {error: 'Upload the banner photo again.'});
  if (enabled && !title) back('/admin/app/screens#home', {error: 'Give the banner a title before switching it on.'});
  const legacy = {enabled: on(formData, 'legacy'), number: field(formData, 'legacyNumber', 6), heading: field(formData, 'legacyHeading', 60), text: field(formData, 'legacyText', 120), english: field(formData, 'legacyEnglish', 120)};
  if (legacy.enabled && !legacy.heading) back('/admin/app/screens#home', {error: 'Write a heading for the heritage card, or switch it off.'});
  await saveAppSettings({home: {announcement: field(formData, 'announcement', 140), popup: on(formData, 'popup'), legacy, banner: {enabled, image, title, text: field(formData, 'text', 160), link: target},
    sections: Object.fromEntries(homeSections.map(section => [section, on(formData, `section-${section}`)])) as Record<HomeSection, boolean>}});
  await logActivity(admin, 'Updated the app’s home screen');
  back('/admin/app/screens#home', {notice: 'app-saved'});
}

export async function saveAppStatus(formData: FormData) {
  const admin = await requireAdmin('settings');
  const minVersion = field(formData, 'minVersion', 12) || '1.0.0', androidUrl = field(formData, 'androidUrl', 300), iosUrl = field(formData, 'iosUrl', 300);
  if (!versionPattern.test(minVersion)) back('/admin/app/settings', {error: 'Write the version like 1.0.0.'});
  if (androidUrl && !androidUrl.startsWith('https://play.google.com/')) back('/admin/app/settings', {error: 'The Play Store link must start with https://play.google.com/.'});
  if (iosUrl && !iosUrl.startsWith('https://apps.apple.com/')) back('/admin/app/settings', {error: 'The App Store link must start with https://apps.apple.com/.'});
  const {status} = await readAppSettings();
  await saveAppSettings({accounts: {guests: on(formData, 'guests'), signUp: on(formData, 'signUp')},
    status: {maintenance: on(formData, 'maintenance'), message: field(formData, 'message', 200) || status.message, minVersion, androidUrl, iosUrl}});
  await logActivity(admin, `Updated app settings${on(formData, 'maintenance') ? ' (app paused)' : ''}`);
  back('/admin/app/settings', {notice: 'app-saved'});
}

export async function sendAppNotice(formData: FormData) {
  const admin = await requireAdmin('content');
  const title = field(formData, 'title', 60), body = field(formData, 'body', 180), target = link(formData), audience = field(formData, 'audience', 40);
  if (!title || !body) back('/admin/app/notifications', {error: 'Write a title and a message.'});
  if (!isAppLink(target)) back('/admin/app/notifications', {error: 'Choose what it opens, or enter an address starting with https://.'});
  if (audience !== 'all' && !(await readContent()).cinemas.some(cinema => cinema.id === audience)) back('/admin/app/notifications', {error: 'Choose who receives it.'});
  if (!await allow('app-notice', 6, 60 * 60 * 1000)) back('/admin/app/notifications', {error: 'Six notifications went out in the last hour. Please wait before sending more.'});
  const {sent, failed} = await sendNotice({title, body, link: target, audience, sentBy: admin.name});
  await logActivity(admin, `Sent the app notification “${title}” to ${sent} phones`);
  back('/admin/app/notifications', sent || !failed ? {notice: 'app-sent'} : {error: 'No phone accepted the notification. Check that push notifications are set up for the app.'});
}

async function customer(formData: FormData) {
  const user = await getAppUser(Number(formData.get('id')));
  if (!user) back('/admin/app/users', {error: 'That account no longer exists.'});
  return user;
}
export async function setAppUserActive(formData: FormData) {
  const admin = await requireAdmin('settings'), user = await customer(formData), active = formData.get('active') === '1';
  await updateAppUser(user.id, {active});
  if (!active) await endAllAppSessions(user.id);
  await logActivity(admin, `${active ? 'Restored' : 'Paused'} the app account ${user.email}`);
  back('/admin/app/users', {notice: 'app-user'});
}
export async function resetAppUserPassword(formData: FormData) {
  const admin = await requireAdmin('settings'), user = await customer(formData), password = String(formData.get('password') ?? '');
  const problem = appPasswordProblem(password);
  if (problem) back('/admin/app/users', {error: `${user.name}: ${problem}`});
  await updateAppUser(user.id, {password});
  await endAllAppSessions(user.id);
  await logActivity(admin, `Reset the app password for ${user.email}`);
  back('/admin/app/users', {notice: 'app-password'});
}
export async function removeAppUser(formData: FormData) {
  const admin = await requireAdmin('settings'), user = await customer(formData);
  await deleteAppUser(user);
  await logActivity(admin, `Deleted the app account ${user.email}`);
  back('/admin/app/users', {notice: 'user-deleted'});
}
