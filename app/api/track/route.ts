import {clientIp} from '@/lib/assistant/request';
import {browserOf, deviceOf, isBot, recordEvent, recordLeave, recordPing, recordView, sourceOf, visitorId} from '@/lib/server/analytics';

// Receives the site's own analytics beacons (components/site-analytics.tsx). Requests come from our pages only, are
// small and rate-limited, and never store an IP address. Every answer is an empty 204 so a failure never shows.
export const dynamic = 'force-dynamic';
const events = new Set(['book', 'call', 'directions', 'chat', 'whatsapp', 'email']);
const hits: Map<string, number[]> = ((globalThis as {udayanTrackHits?: Map<string, number[]>}).udayanTrackHits ??= new Map());
const allow = (ip: string) => {
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 90) return false;
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return true;
};
const done = () => new Response(null, {status: 204, headers: {'Cache-Control': 'no-store'}});
const clean = (value: unknown, max: number) => typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, '').slice(0, max) : '';
/** Site paths only, without query strings: "/movies", "/contact". */
const pathOf = (value: unknown) => {
  const path = clean(value, 200).split(/[?#]/)[0];
  return /^\/[\w\-./%]*$/.test(path) && !/^\/(admin|api|_next)(\/|$)/.test(path) ? path : '';
};

export async function POST(request: Request) {
  const host = request.headers.get('host') || '';
  try { if (new URL(request.headers.get('origin') || '').host !== host) return done(); } catch { return done(); }
  const ua = request.headers.get('user-agent') || '';
  const ip = clientIp(request);
  if (isBot(ua) || !allow(ip)) return done();
  let data: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 2000) return done();
    data = JSON.parse(text);
  } catch { return done(); }
  const session = clean(data.s, 40);
  const path = pathOf(data.p);
  if (!/^[\w-]{8,40}$/.test(session) || !path) return done();
  try {
    const visitor = await visitorId(ip, ua);
    const visit = {path, session, visitor, device: deviceOf(ua), browser: browserOf(ua), source: sourceOf(clean(data.r, 300), clean(data.u, 60), host)};
    if (data.t === 'view') await recordView(visit);
    else if (data.t === 'ping') await recordPing(visit);
    else if (data.t === 'leave') await recordLeave(session);
    else if (data.t === 'event' && events.has(String(data.n))) await recordEvent(String(data.n), clean(data.l, 120), path, visitor);
  } catch (error) { console.error('[track]', error instanceof Error ? error.message : error); }
  return done();
}
