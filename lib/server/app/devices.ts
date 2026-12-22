import {iso, query} from '../db';

// Push notifications through Expo's push service, which passes them to Google (Android) and Apple (iPhone).
export const pushToken = /^Expo(nent)?PushToken\[[\w-]{10,60}\]$/;
export async function saveDevice(device: {token: string; userId: number | null; platform: string; cinema: string}) {
  await query(`INSERT INTO app_devices (token, user_id, platform, cinema) VALUES ($1, $2, $3, $4)
    ON CONFLICT (token) DO UPDATE SET user_id = excluded.user_id, platform = excluded.platform, cinema = excluded.cinema, seen_at = now()`, [device.token, device.userId, device.platform, device.cinema]);
}
export async function dropDevice(token: string) {await query('DELETE FROM app_devices WHERE token = $1', [token]);}
export async function deviceCounts() {
  const rows = await query<{cinema: string; platform: string; count: number}>('SELECT cinema, platform, count(*)::int AS count FROM app_devices GROUP BY cinema, platform');
  const sum = (match: (row: typeof rows[number]) => boolean) => rows.filter(match).reduce((total, row) => total + row.count, 0);
  return {all: sum(() => true), android: sum(row => row.platform === 'android'), ios: sum(row => row.platform === 'ios'), cinema: (id: string) => sum(row => row.cinema === id)};
}

export type AppNotice = {id: number; title: string; body: string; link: string; audience: string; sent: number; failed: number; sentBy: string; createdAt: string};
export async function listNotices(limit = 20): Promise<AppNotice[]> {
  const rows = await query<{id: number; title: string; body: string; link: string; audience: string; sent: number; failed: number; sent_by: string; created_at: unknown}>('SELECT * FROM app_notices ORDER BY id DESC LIMIT $1', [limit]);
  return rows.map(row => ({id: Number(row.id), title: row.title, body: row.body, link: row.link, audience: row.audience, sent: row.sent, failed: row.failed, sentBy: row.sent_by, createdAt: iso(row.created_at)!}));
}

/** Sends to every phone that allowed notifications (or one cinema's), and forgets phones that removed the app. */
export async function sendNotice(notice: {title: string; body: string; link: string; audience: string; sentBy: string}) {
  const rows = notice.audience === 'all' ? await query<{token: string}>('SELECT token FROM app_devices')
    : await query<{token: string}>('SELECT token FROM app_devices WHERE cinema = $1', [notice.audience]);
  let sent = 0, failed = 0;
  for (let at = 0; at < rows.length; at += 100) {
    const batch = rows.slice(at, at + 100);
    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST', signal: AbortSignal.timeout(20_000), headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify(batch.map(row => ({to: row.token, title: notice.title, body: notice.body, sound: 'default', channelId: 'news', data: {link: notice.link}}))),
      });
      const result = await response.json().catch(() => ({})) as {data?: {status: string; details?: {error?: string}}[]};
      if (!response.ok || !Array.isArray(result.data)) {failed += batch.length; continue;}
      for (const [index, ticket] of result.data.entries()) {
        if (ticket.status === 'ok') {sent++; continue;}
        failed++;
        if (ticket.details?.error === 'DeviceNotRegistered' && batch[index]) await dropDevice(batch[index].token);
      }
    } catch (error) {console.error('[app push]', error); failed += batch.length;}
  }
  await query('INSERT INTO app_notices (title, body, link, audience, sent, failed, sent_by) VALUES ($1, $2, $3, $4, $5, $6, $7)', [notice.title, notice.body, notice.link, notice.audience, sent, failed, notice.sentBy]);
  return {sent, failed};
}
