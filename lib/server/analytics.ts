import {createHash, randomBytes} from 'node:crypto';
import {query} from './db';
import {readSetting, writeSetting} from './content';

/**
 * First-party analytics, stored in our own database.
 * - No cookies, no IP addresses kept. A visitor is sha256(day, IP, browser, secret salt), so the same person counts once
 *   a day and cannot be followed across days. A session is a random ID the tab keeps in sessionStorage.
 * - "Live" means a tab that pinged in the last 45 seconds (tabs ping every 15 s while visible).
 */
export const liveWindowSeconds = 45;
const bots = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|lighthouse|pagespeed|preview|curl|wget|python|httpclient|monitor|uptime/i;
export const isBot = (ua: string) => !ua || bots.test(ua);

const shared = globalThis as typeof globalThis & {udayanSalt?: Promise<string>};
async function salt() {
  shared.udayanSalt ??= (async () => {
    const saved = await readSetting<string>('analytics-salt');
    if (saved) return saved;
    const fresh = randomBytes(32).toString('hex');
    await writeSetting('analytics-salt', fresh);
    return fresh;
  })().catch(error => {shared.udayanSalt = undefined; throw error;});
  return shared.udayanSalt;
}
const istDay = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Kolkata'}).format(new Date());
export async function visitorId(ip: string, ua: string) {
  return createHash('sha256').update(`${istDay()}|${ip}|${ua}|${await salt()}`).digest('hex').slice(0, 20);
}

export function deviceOf(ua: string) {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return 'Tablet';
  if (/mobi|iphone|android/i.test(ua)) return 'Mobile';
  return 'Desktop';
}
export function browserOf(ua: string) {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/samsungbrowser/i.test(ua)) return 'Samsung Internet';
  if (/opr\/|opera/i.test(ua)) return 'Opera';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/chrome|crios/i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Other';
}
/** "google.com", "facebook.com", or '' for direct visits and links within the site. */
export function sourceOf(referrer: string, utm: string, ownHost: string) {
  if (utm) return utm.toLowerCase().slice(0, 60);
  try {
    const host = new URL(referrer).hostname.replace(/^(www|m|l|lm)\./, '');
    if (!host || host === ownHost.replace(/^www\./, '').split(':')[0]) return '';
    if (/(^|\.)google\./.test(host)) return 'google';
    if (/facebook\.com$|fb\.com$/.test(host)) return 'facebook';
    if (/instagram\.com$/.test(host)) return 'instagram';
    if (/whatsapp/.test(host)) return 'whatsapp';
    if (/bing\.com$/.test(host)) return 'bing';
    if (/t\.co$|twitter\.com$|x\.com$/.test(host)) return 'x';
    if (/youtube\.com$/.test(host)) return 'youtube';
    return host.slice(0, 60);
  } catch { return ''; }
}

type Visit = {path: string; source: string; visitor: string; session: string; device: string; browser: string};
export async function recordView(visit: Visit) {
  await query('INSERT INTO pageviews (path, source, visitor, session, device, browser) VALUES ($1, $2, $3, $4, $5, $6)',
    [visit.path, visit.source, visit.visitor, visit.session, visit.device, visit.browser]);
  await recordPing(visit);
  // Keep the tables small: views for about 13 months, presence rows for a day.
  if (Math.random() < 0.004) {
    await query("DELETE FROM pageviews WHERE at < now() - interval '400 days'");
    await query("DELETE FROM site_events WHERE at < now() - interval '400 days'");
    await query("DELETE FROM presence WHERE seen_at < now() - interval '1 day'");
  }
}
export async function recordPing(visit: Visit) {
  await query(`INSERT INTO presence (session, visitor, path, device, source) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (session) DO UPDATE SET path = excluded.path, seen_at = now()`, [visit.session, visit.visitor, visit.path, visit.device, visit.source]);
}
export async function recordLeave(session: string) {await query('DELETE FROM presence WHERE session = $1', [session]);}
export async function recordEvent(name: string, label: string, path: string, visitor: string) {
  await query('INSERT INTO site_events (name, label, path, visitor) VALUES ($1, $2, $3, $4)', [name, label, path, visitor]);
}

/* ------------------------------------------------------------------ reports */
const n = (value: unknown) => Number(value) || 0;
const live = `seen_at > now() - interval '${liveWindowSeconds} seconds'`;

export async function liveNow() {
  const [pages, devices, sources] = await Promise.all([
    query<{path: string; count: string}>(`SELECT path, count(*) AS count FROM presence WHERE ${live} GROUP BY path ORDER BY count DESC, path LIMIT 8`),
    query<{device: string; count: string}>(`SELECT device, count(*) AS count FROM presence WHERE ${live} GROUP BY device ORDER BY count DESC`),
    query<{source: string; count: string}>(`SELECT source, count(*) AS count FROM presence WHERE ${live} AND source <> '' GROUP BY source ORDER BY count DESC LIMIT 5`),
  ]);
  return {
    total: pages.reduce((sum, row) => sum + n(row.count), 0),
    pages: pages.map(row => ({path: row.path, count: n(row.count)})),
    devices: devices.map(row => ({device: row.device, count: n(row.count)})),
    sources: sources.map(row => ({source: row.source, count: n(row.count)})),
    at: new Date().toISOString(),
  };
}
export type LiveNow = Awaited<ReturnType<typeof liveNow>>;

const day = `(at AT TIME ZONE 'Asia/Kolkata')::date`;
const since = (days: number) => `at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') - interval '${days - 1} days') AT TIME ZONE 'Asia/Kolkata'`;

/** Totals for the last `days` days (today included) and the same length of time before, for comparison. */
export async function summary(days: number) {
  const [current] = await query<Record<string, string>>(`SELECT count(*) AS views, count(DISTINCT visitor) AS visitors, count(DISTINCT session) AS sessions FROM pageviews WHERE ${since(days)}`);
  const [previous] = await query<Record<string, string>>(`SELECT count(*) AS views, count(DISTINCT visitor) AS visitors FROM pageviews
    WHERE ${since(days * 2)} AND NOT (${since(days)})`);
  const [events] = await query<Record<string, string>>(`SELECT count(*) FILTER (WHERE name = 'book') AS book, count(*) FILTER (WHERE name = 'call') AS call,
    count(*) FILTER (WHERE name = 'directions') AS directions, count(*) FILTER (WHERE name = 'chat') AS chat FROM site_events WHERE ${since(days)}`);
  return {views: n(current.views), visitors: n(current.visitors), sessions: n(current.sessions),
    previousViews: n(previous.views), previousVisitors: n(previous.visitors),
    book: n(events.book), call: n(events.call), directions: n(events.directions), chat: n(events.chat)};
}

/** One row per day, oldest first, including days with no visits. */
export async function daily(days: number) {
  const rows = await query<{day: string; views: string; visitors: string; book: string}>(`
    WITH days AS (SELECT generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date - ${days - 1}, (now() AT TIME ZONE 'Asia/Kolkata')::date, interval '1 day')::date AS day),
    v AS (SELECT ${day} AS day, count(*) AS views, count(DISTINCT visitor) AS visitors FROM pageviews WHERE ${since(days)} GROUP BY 1),
    e AS (SELECT ${day} AS day, count(*) AS book FROM site_events WHERE name = 'book' AND ${since(days)} GROUP BY 1)
    SELECT to_char(days.day, 'YYYY-MM-DD') AS day, coalesce(v.views, 0) AS views, coalesce(v.visitors, 0) AS visitors, coalesce(e.book, 0) AS book
    FROM days LEFT JOIN v USING (day) LEFT JOIN e USING (day) ORDER BY days.day`);
  return rows.map(row => ({day: row.day, views: n(row.views), visitors: n(row.visitors), book: n(row.book)}));
}

async function top(column: string, days: number, limit = 8, where = '') {
  const rows = await query<{key: string; views: string; visitors: string}>(`SELECT ${column} AS key, count(*) AS views, count(DISTINCT visitor) AS visitors
    FROM pageviews WHERE ${since(days)} ${where} GROUP BY 1 ORDER BY visitors DESC, views DESC LIMIT ${limit}`);
  return rows.map(row => ({key: row.key, views: n(row.views), visitors: n(row.visitors)}));
}
export const topPages = (days: number) => top('path', days, 10);
export const topSources = (days: number) => top(`CASE WHEN source = '' THEN 'Direct' ELSE source END`, days, 8);
export const devices = (days: number) => top('device', days, 4);
export const browsers = (days: number) => top('browser', days, 6);

/** Visits by hour of the day (India time), for "when do people look". */
export async function hours(days: number) {
  const rows = await query<{hour: string; views: string}>(`SELECT extract(hour FROM at AT TIME ZONE 'Asia/Kolkata')::int AS hour, count(*) AS views
    FROM pageviews WHERE ${since(days)} GROUP BY 1`);
  const map = new Map(rows.map(row => [n(row.hour), n(row.views)]));
  return Array.from({length: 24}, (_, hour) => ({hour, views: map.get(hour) || 0}));
}

/** What people tapped to book, call or get directions. */
export async function topEvents(days: number, name: string, limit = 8) {
  const rows = await query<{label: string; count: string}>(`SELECT label, count(*) AS count FROM site_events WHERE name = $1 AND ${since(days)} AND label <> ''
    GROUP BY 1 ORDER BY count DESC LIMIT ${limit}`, [name]);
  return rows.map(row => ({label: row.label, count: n(row.count)}));
}
