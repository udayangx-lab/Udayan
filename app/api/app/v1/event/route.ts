import {address, client, handle, input, ok, preflight, str} from '@/lib/server/app/http';
import {appEvents, recordAppEvent} from '@/lib/server/app/stats';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

const hits = new Map<string, number[]>();
/** Counts app use for Admin → Application. No phone details and no IP address are stored. */
export const POST = handle(async request => {
  const ip = await address(), now = Date.now(), recent = (hits.get(ip) || []).filter(at => now - at < 60_000);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...recent, now]);
  const data = await input(request), name = str(data.name, 20), install = str(data.install, 60);
  if (recent.length < 60 && (appEvents as readonly string[]).includes(name) && /^[\w-]{16,60}$/.test(install)) await recordAppEvent({name, install, label: str(data.label, 120), ...client(request)});
  return ok();
});
