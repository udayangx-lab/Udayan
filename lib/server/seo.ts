import {query, iso} from './db';
import {merge, readSetting, writeSetting} from './content';
import {defaultSeo, type BuiltinPage, type PageSeo, type SeoSettings} from '@/lib/seo';

export async function readSeo(): Promise<SeoSettings> {
  const saved = await readSetting<Partial<SeoSettings>>('seo') || {};
  const settings = merge(defaultSeo, saved);
  // Per-page settings are a sparse map; keep only the known fields of each.
  const pages: SeoSettings['pages'] = {};
  for (const [page, value] of Object.entries(saved.pages || {})) {
    if (!value || typeof value !== 'object') continue;
    const clean: Partial<PageSeo> = {};
    for (const key of ['title', 'description', 'keyword', 'image', 'canonical'] as const) if (typeof value[key] === 'string') clean[key] = value[key];
    if (typeof value.noindex === 'boolean') clean.noindex = value.noindex;
    pages[page as BuiltinPage] = clean;
  }
  settings.pages = pages;
  settings.blog.perPage = Math.min(30, Math.max(3, Number(settings.blog.perPage) || 9));
  return settings;
}
export async function saveSeo(update: Partial<SeoSettings>) {
  await writeSetting('seo', {...await readSeo(), ...update});
  cachedRedirects = null;
}

/* ---------- redirects ---------- */
export type Redirect = {id: number; source: string; target: string; permanent: boolean; hits: number; lastHitAt: string | null; note: string; createdAt: string};
type RedirectRow = {id: number; source: string; target: string; permanent: boolean; hits: number; last_hit_at: unknown; note: string; created_at: unknown};
const parseRedirect = (row: RedirectRow): Redirect => ({id: Number(row.id), source: row.source, target: row.target, permanent: row.permanent, hits: Number(row.hits), lastHitAt: iso(row.last_hit_at), note: row.note, createdAt: iso(row.created_at)!});

/** "/Old-Page/?x=1" and "https://udayancinema.com/old-page/" both become "/old-page". */
export function normalizePath(value: string) {
  let path = value.trim();
  try {if (/^https?:\/\//i.test(path)) path = new URL(path).pathname;} catch {return '';}
  path = path.split(/[?#]/)[0];
  try {path = decodeURI(path);} catch {}
  path = ('/' + path.replace(/^\/+/, '')).replace(/\/+$/, '') || '/';
  return path.toLowerCase().slice(0, 300);
}

let cachedRedirects: {at: number; map: Map<string, {id: number; target: string; permanent: boolean}>} | null = null;
async function redirectMap() {
  if (cachedRedirects && Date.now() - cachedRedirects.at < 30000) return cachedRedirects.map;
  const rows = await query<RedirectRow>('SELECT * FROM redirects');
  cachedRedirects = {at: Date.now(), map: new Map(rows.map(row => [row.source, {id: Number(row.id), target: row.target, permanent: row.permanent}]))};
  return cachedRedirects.map;
}
/** The redirect for an address that has no page, counting the hit. */
// Exact addresses win; otherwise the closest "/old-section/*" rule covers everything under it.
export async function findRedirect(path: string) {
  const map = await redirectMap();
  const clean = normalizePath(path);
  let match = map.get(clean) ?? map.get(clean + '/*');
  for (let prefix = clean; !match && prefix.lastIndexOf('/') > 0;) {
    prefix = prefix.slice(0, prefix.lastIndexOf('/'));
    match = map.get(prefix + '/*');
  }
  if (!match) return null;
  query('UPDATE redirects SET hits = hits + 1, last_hit_at = now() WHERE id = $1', [match.id]).catch(() => {});
  return match;
}
export async function listRedirects() {return (await query<RedirectRow>('SELECT * FROM redirects ORDER BY created_at DESC')).map(parseRedirect);}
export async function saveRedirect(source: string, target: string, permanent: boolean, note = '') {
  await query(`INSERT INTO redirects (source, target, permanent, note) VALUES ($1, $2, $3, $4)
    ON CONFLICT (source) DO UPDATE SET target = excluded.target, permanent = excluded.permanent, note = excluded.note`, [source, target, permanent, note]);
  // A redirect means the address is handled: it no longer belongs in the 404 log.
  if (source.endsWith('/*')) await query(`DELETE FROM not_found WHERE path = $1 OR starts_with(path, $2)`, [source.slice(0, -2), source.slice(0, -1)]);
  else await query('DELETE FROM not_found WHERE path = $1', [source]);
  cachedRedirects = null;
}
export async function deleteRedirect(id: number) {await query('DELETE FROM redirects WHERE id = $1', [id]); cachedRedirects = null;}

/* ---------- 404 log ---------- */
export type Missing = {path: string; hits: number; referrer: string; bot: boolean; firstAt: string; lastAt: string};
const botPattern = /bot|crawl|spider|slurp|headless|python|curl|wget|httpclient|scanner|semrush|ahrefs|bytespider|go-http|java\//i;
// Scanners probe for software we don't run; logging those would bury the real broken links.
const probePattern = /\.(php|asp|aspx|jsp|cgi|env|git|sql|bak|ini|xml\.gz)$|^\/(wp-|xmlrpc|\.well-known\/(?!security)|cgi-bin|phpmyadmin|vendor\/|\.)/i;
export async function logNotFound(path: string, referrer: string, userAgent: string) {
  const clean = normalizePath(path);
  if (!clean || clean === '/' || probePattern.test(clean)) return;
  const bot = botPattern.test(userAgent);
  await query(`INSERT INTO not_found (path, referrer, bot) VALUES ($1, $2, $3)
    ON CONFLICT (path) DO UPDATE SET hits = not_found.hits + 1, last_at = now(), referrer = CASE WHEN excluded.referrer <> '' THEN excluded.referrer ELSE not_found.referrer END,
    bot = not_found.bot AND excluded.bot`, [clean, referrer.slice(0, 300), bot]).catch(() => {});
  if (Math.random() < .02) await query(`DELETE FROM not_found WHERE path IN (SELECT path FROM not_found ORDER BY last_at DESC OFFSET 2000)`).catch(() => {});
}
export async function listNotFound(limit = 300) {
  const rows = await query<{path: string; hits: number; referrer: string; bot: boolean; first_at: unknown; last_at: unknown}>('SELECT * FROM not_found ORDER BY last_at DESC LIMIT $1', [limit]);
  return rows.map(row => ({path: row.path, hits: Number(row.hits), referrer: row.referrer, bot: row.bot, firstAt: iso(row.first_at)!, lastAt: iso(row.last_at)!}));
}
export async function clearNotFound(path?: string) {
  if (path) await query('DELETE FROM not_found WHERE path = $1', [path]); else await query('DELETE FROM not_found');
}
