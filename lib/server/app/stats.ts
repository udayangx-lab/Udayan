import {createHash} from 'node:crypto';
import {query} from '../db';

export const appEvents = ['open', 'film', 'book', 'remind', 'save', 'directions', 'call', 'chat', 'signup'] as const;
export async function recordAppEvent(event: {name: string; label: string; platform: string; version: string; install: string}) {
  const install = createHash('sha256').update('app:' + event.install).digest('hex').slice(0, 20);
  await query('INSERT INTO app_events (name, label, platform, version, install) VALUES ($1, $2, $3, $4, $5)', [event.name, event.label, event.platform, event.version, install]);
  if (Math.random() < 0.005) await query("DELETE FROM app_events WHERE at < now() - interval '400 days'");
}
const day = `to_char(at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')`;
export async function appSummary(days: number) {
  const since = `at > now() - make_interval(days => $1)`;
  const [[totals], users, films, versions, perDay] = await Promise.all([
    query<{people: number; opens: number; books: number; reminders: number; android: number; ios: number}>(`SELECT count(DISTINCT install)::int AS people, count(*) FILTER (WHERE name = 'open')::int AS opens,
      count(*) FILTER (WHERE name = 'book')::int AS books, count(*) FILTER (WHERE name = 'remind')::int AS reminders,
      count(DISTINCT install) FILTER (WHERE platform = 'android')::int AS android, count(DISTINCT install) FILTER (WHERE platform = 'ios')::int AS ios FROM app_events WHERE ${since}`, [days]),
    query<{total: number; fresh: number}>('SELECT count(*)::int AS total, count(*) FILTER (WHERE created_at > now() - make_interval(days => $1))::int AS fresh FROM app_users', [days]),
    query<{label: string; count: number}>(`SELECT label, count(*)::int AS count FROM app_events WHERE name = 'book' AND label <> '' AND ${since} GROUP BY label ORDER BY count DESC LIMIT 8`, [days]),
    query<{version: string; count: number}>(`SELECT version, count(DISTINCT install)::int AS count FROM app_events WHERE version <> '' AND ${since} GROUP BY version ORDER BY count DESC LIMIT 5`, [days]),
    query<{day: string; people: number}>(`SELECT ${day} AS day, count(DISTINCT install)::int AS people FROM app_events WHERE ${since} GROUP BY 1 ORDER BY 1`, [days]),
  ]);
  return {...totals, accounts: users[0].total, newAccounts: users[0].fresh, films, versions, perDay};
}
