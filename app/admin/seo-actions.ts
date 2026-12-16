'use server';

import {revalidatePath} from 'next/cache';
import {requireAdmin} from '@/lib/server/auth';
import {logActivity} from '@/lib/server/activity';
import {back, field, isWebUrl} from '@/lib/server/admin-helpers';
import {clearNotFound, deleteRedirect, normalizePath, readSeo, saveRedirect, saveSeo} from '@/lib/server/seo';
import {readContent} from '@/lib/server/content';
import {builtinSeoDefaults, type BuiltinPage, type SeoSettings} from '@/lib/seo';
import {builtinPages} from '@/lib/server/builtin-analysis';
import {after} from 'next/server';
import {isVoice} from '@/lib/narration';
import {syncNarrations} from '@/lib/server/narration';


const image = (value: string) => value === '' || /^(\/media\/|\/images\/|https:\/\/)/.test(value);

export async function saveBuiltinSeo(formData: FormData) {
  const admin = await requireAdmin('content');
  const page = field(formData, 'page', 40) as BuiltinPage;
  if (!builtinPages.includes(page)) back('/admin/pages', {error: 'Unknown page.'});
  const target = `/admin/pages/site/${page}`;
  const values = {title: field(formData, 'title', 160), description: field(formData, 'description', 320), keyword: field(formData, 'keyword', 80),
    image: field(formData, 'image', 2000), canonical: field(formData, 'canonical', 500), noindex: formData.get('noindex') === 'on'};
  if (!image(values.image)) back(target, {error: 'Upload the share image here, or use an https address.'});
  if (values.canonical && !/^(https:\/\/|\/)/.test(values.canonical)) back(target, {error: 'The canonical address must start with https:// or /.'});
  const seo = await readSeo();
  const defaults = builtinSeoDefaults[page];
  // Store only what differs from the tuned defaults, so improved defaults still reach untouched fields.
  const changed = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== defaults[key as keyof typeof defaults]));
  await saveSeo({pages: {...seo.pages, [page]: changed}});
  await logActivity(admin, `Updated the search settings of ${page === 'home' ? 'the home page' : '/' + page}`);
  revalidatePath('/', 'layout');
  back(target, {notice: 'seo-saved'});
}

export async function resetBuiltinSeo(formData: FormData) {
  const admin = await requireAdmin('content');
  const page = field(formData, 'page', 40) as BuiltinPage;
  const seo = await readSeo();
  const pages = {...seo.pages};
  delete pages[page];
  await saveSeo({pages});
  await logActivity(admin, `Reset the search settings of ${page}`);
  revalidatePath('/', 'layout');
  back(`/admin/pages/site/${page}`, {notice: 'seo-saved'});
}

export async function saveSeoSettings(formData: FormData) {
  const admin = await requireAdmin('content');
  const tab = field(formData, 'tab', 20);
  const target = `/admin/seo?tab=${tab}`;
  const seo = await readSeo();
  const cinemas = (await readContent()).cinemas;
  const update: Partial<SeoSettings> = {};
  if (tab === 'general') {
    const separator = field(formData, 'separator', 3) || '|';
    const defaultImage = field(formData, 'defaultImage', 2000);
    if (!image(defaultImage)) back(target, {error: 'Upload the default share image here, or use an https address.'});
    let bing = field(formData, 'bing', 400);
    bing = bing.match(/content=["']([^"']+)["']/)?.[1] || bing;
    if (bing && !/^[A-Za-z0-9_-]{8,100}$/.test(bing)) back(target, {error: 'That Bing code doesn’t look right. Paste the meta tag or just its content value.'});
    const robots = field(formData, 'robots', 2000);
    Object.assign(update, {separator, defaultImage, bing, robots});
  } else if (tab === 'local') {
    const business: Record<string, string> = {}, hours: Record<string, string> = {}, areas: Record<string, string> = {};
    for (const cinema of cinemas) {
      business[cinema.id] = field(formData, `business.${cinema.id}`, 500);
      hours[cinema.id] = field(formData, `hours.${cinema.id}`, 200);
      areas[cinema.id] = field(formData, `areas.${cinema.id}`, 600);
      if (business[cinema.id] && !isWebUrl(business[cinema.id])) back(target, {error: `The Google Business link for ${cinema.name} must be a web address.`});
      if (hours[cinema.id] && !/^[A-Za-z0-9 ,:\-]+$/.test(hours[cinema.id])) back(target, {error: `Write ${cinema.name}’s hours like “Mo-Su 09:00-23:30”.`});
    }
    Object.assign(update, {business, hours, areas, priceRange: field(formData, 'priceRange', 10)});
  } else if (tab === 'social') {
    const social = {instagram: field(formData, 'instagram', 300), youtube: field(formData, 'youtube', 300), x: field(formData, 'x', 300), whatsapp: field(formData, 'whatsapp', 300)};
    for (const [name, value] of Object.entries(social)) if (value && !isWebUrl(value)) back(target, {error: `The ${name} link must be a full web address.`});
    update.social = social;
  } else if (tab === 'blog') {
    update.blog = {title: field(formData, 'title', 160) || seo.blog.title, heading: field(formData, 'heading', 120) || seo.blog.heading,
      intro: field(formData, 'intro', 400), description: field(formData, 'description', 320), perPage: Number(field(formData, 'perPage', 3)) || 9,
      voice: isVoice(field(formData, 'voice', 20)) ? field(formData, 'voice', 20) : seo.blog.voice};
    // A new narrator re-records every post in the background.
    if (update.blog.voice !== seo.blog.voice) after(() => syncNarrations());
  } else back('/admin/seo', {error: 'Unknown settings.'});
  await saveSeo(update);
  await logActivity(admin, `Updated SEO settings (${tab})`);
  revalidatePath('/', 'layout');
  back(target, {notice: 'seo-saved'});
}

export async function addRedirectAction(formData: FormData) {
  const admin = await requireAdmin('content');
  const source = normalizePath(field(formData, 'source', 500));
  let target = field(formData, 'target', 500);
  const permanent = field(formData, 'type', 10) !== 'temporary';
  const back404 = field(formData, 'from', 10) === '404' ? '/admin/seo?tab=404' : '/admin/seo?tab=redirects';
  if (!source || source === '/') back(back404, {error: 'Enter the old address to redirect, e.g. /about-us.'});
  if (!target) back(back404, {error: 'Enter where it should go, e.g. /about.'});
  if (!/^https?:\/\//.test(target)) target = '/' + target.replace(/^\/+/, '');
  if (normalizePath(target) === source) back(back404, {error: 'An address can’t redirect to itself.'});
  await saveRedirect(source, target.slice(0, 500), permanent, field(formData, 'note', 120));
  await logActivity(admin, `Added a redirect ${source} → ${target}`);
  back(back404, {notice: 'redirect-added'});
}
export async function deleteRedirectAction(formData: FormData) {
  const admin = await requireAdmin('content');
  await deleteRedirect(Number(field(formData, 'id', 12)));
  await logActivity(admin, 'Removed a redirect');
  back('/admin/seo?tab=redirects', {notice: 'redirect-deleted'});
}
export async function clearNotFoundAction(formData: FormData) {
  await requireAdmin('content');
  const path = field(formData, 'path', 300);
  await clearNotFound(path || undefined);
  back('/admin/seo?tab=404', {notice: 'log-cleared'});
}
