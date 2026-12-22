import {createHash, randomBytes, randomInt, timingSafeEqual} from 'node:crypto';
import {iso, query} from '../db';
import {hashPassword, verifyPassword} from '../passwords';

// Customer accounts made in the mobile app. These never give access to the admin panel (that is lib/server/users.ts).
export type SavedFilm = {id: string; title: string; poster: string; releaseDate?: string};
export type AppUser = {id: number; name: string; email: string; avatar: string; cinema: string; saved: SavedFilm[]; active: boolean; passwordHash: string; createdAt: string; lastSeenAt: string};
type Row = {id: number; name: string; email: string; avatar: string; cinema: string; saved: SavedFilm[]; active: boolean; password_hash: string; created_at: unknown; last_seen_at: unknown};
const parse = (row: Row): AppUser => ({id: Number(row.id), name: row.name, email: row.email, avatar: row.avatar, cinema: row.cinema, saved: Array.isArray(row.saved) ? row.saved : [],
  active: Boolean(row.active), passwordHash: row.password_hash, createdAt: iso(row.created_at)!, lastSeenAt: iso(row.last_seen_at)!});
/** What the phone receives. */
export const profile = (user: AppUser) => ({id: user.id, name: user.name, email: user.email, avatar: user.avatar, cinema: user.cinema, saved: user.saved, since: user.createdAt});

export const minAppPassword = 8;
export const appPasswordProblem = (password: string) => password.length < minAppPassword ? `Use at least ${minAppPassword} characters.` : password.length > 200 ? 'Use 200 characters or fewer.' : null;
const digest = (value: string) => createHash('sha256').update(value).digest('hex');

export async function findAppUser(email: string) {
  const [row] = await query<Row>('SELECT * FROM app_users WHERE lower(email) = lower($1)', [email]);
  return row ? parse(row) : null;
}
export async function getAppUser(id: number) {
  if (!Number.isInteger(id) || id < 1) return null;
  const [row] = await query<Row>('SELECT * FROM app_users WHERE id = $1', [id]);
  return row ? parse(row) : null;
}
/** Null when the email is already taken (also when two sign-ups race). */
export async function createAppUser(user: {name: string; email: string; password: string; cinema: string}) {
  const [row] = await query<Row>(`INSERT INTO app_users (name, email, password_hash, cinema) VALUES ($1, $2, $3, $4)
    ON CONFLICT (lower(email)) DO NOTHING RETURNING *`, [user.name, user.email.toLowerCase(), hashPassword(user.password), user.cinema]);
  return row ? parse(row) : null;
}
export async function checkAppPassword(email: string, password: string) {
  const user = await findAppUser(email);
  // Hash anyway for unknown emails, so response time does not reveal who has an account.
  const valid = verifyPassword(password, user?.passwordHash || 'scrypt$16384$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
  return user && valid ? user : null;
}
export async function updateAppUser(id: number, changes: {name?: string; cinema?: string; avatar?: string; saved?: SavedFilm[]; password?: string; active?: boolean}) {
  const columns: string[] = [], params: unknown[] = [];
  const set = (column: string, value: unknown, cast = '') => {params.push(value); columns.push(`${column} = $${params.length}${cast}`);};
  if (changes.name !== undefined) set('name', changes.name);
  if (changes.cinema !== undefined) set('cinema', changes.cinema);
  if (changes.avatar !== undefined) set('avatar', changes.avatar);
  if (changes.saved !== undefined) set('saved', JSON.stringify(changes.saved), '::jsonb');
  if (changes.password !== undefined) set('password_hash', hashPassword(changes.password));
  if (changes.active !== undefined) set('active', changes.active);
  if (columns.length) {params.push(id); await query(`UPDATE app_users SET ${columns.join(', ')} WHERE id = $${params.length}`, params);}
}
/** Removes the account with everything tied to it: sign-ins, reset codes and the profile photo. */
export async function deleteAppUser(user: Pick<AppUser, 'id' | 'avatar'>) {
  await query('DELETE FROM app_users WHERE id = $1', [user.id]);
  await dropAvatar(user.avatar);
}
/** Profile photos are only ever set by saveAvatar, so the path always names a file this account owns. */
export async function dropAvatar(path: string) {
  const id = /^\/media\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/.exec(path)?.[1];
  if (id) await query("DELETE FROM files WHERE id = $1 AND kind = 'image'", [id]);
}

/* ---------- signed-in phones ---------- */
const sessionDays = 180;
export async function startAppSession(userId: number, platform: string) {
  const token = randomBytes(32).toString('base64url');
  await query('INSERT INTO app_sessions (token_hash, user_id, platform) VALUES ($1, $2, $3)', [digest(token), userId, platform]);
  return token;
}
/** The active account a token belongs to. Sessions end after 180 days without use. */
export async function readSession(token: string): Promise<AppUser | null> {
  if (!token) return null;
  const [row] = await query<Row & {used_at: unknown}>(`SELECT u.*, s.used_at FROM app_sessions s JOIN app_users u ON u.id = s.user_id
    WHERE s.token_hash = $1 AND u.active AND s.used_at > now() - interval '${sessionDays} days'`, [digest(token)]);
  if (!row) return null;
  // Once an hour is enough to know when someone was last here.
  if (Date.now() - Date.parse(iso(row.used_at)!) > 36e5) {
    await query('UPDATE app_sessions SET used_at = now() WHERE token_hash = $1', [digest(token)]);
    await query('UPDATE app_users SET last_seen_at = now() WHERE id = $1', [row.id]);
  }
  return parse(row);
}
export async function endAppSession(token: string) {if (token) await query('DELETE FROM app_sessions WHERE token_hash = $1', [digest(token)]);}
export async function endAllAppSessions(userId: number, except = '') {await query('DELETE FROM app_sessions WHERE user_id = $1 AND token_hash <> $2', [userId, except ? digest(except) : '']);}

/* ---------- forgotten passwords: a six-digit code by email ---------- */
export async function makeResetCode(userId: number) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await query(`INSERT INTO app_resets (user_id, code_hash, expires_at) VALUES ($1, $2, now() + interval '15 minutes')
    ON CONFLICT (user_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0`, [userId, digest(`${userId}:${code}`)]);
  return code;
}
/** True once for the right code. Five wrong tries or 15 minutes end it. */
export async function useResetCode(userId: number, code: string) {
  const [row] = await query<{code_hash: string}>('UPDATE app_resets SET tries = tries + 1 WHERE user_id = $1 AND expires_at > now() AND tries < 5 RETURNING code_hash', [userId]);
  if (!row || !timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(digest(`${userId}:${code}`)))) return false;
  await query('DELETE FROM app_resets WHERE user_id = $1', [userId]);
  return true;
}

/* ---------- for the admin panel ---------- */
export async function listAppUsers({search = '', page = 1, perPage = 25}: {search?: string; page?: number; perPage?: number}) {
  const like = `%${search.trim()}%`;
  const [{total}] = await query<{total: number}>('SELECT count(*)::int AS total FROM app_users WHERE name ILIKE $1 OR email ILIKE $1', [like]);
  const rows = await query<Row>('SELECT * FROM app_users WHERE name ILIKE $1 OR email ILIKE $1 ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3', [like, perPage, (Math.max(1, page) - 1) * perPage]);
  return {total, users: rows.map(parse)};
}
