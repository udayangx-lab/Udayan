import {createHash, timingSafeEqual} from 'node:crypto';
import {verifyPassword} from './passwords.ts';

/** The main owner's account, kept in the settings table. `replaces` is a hash of the ADMIN_PASSWORD that `passwordHash` took over from. */
export type OwnerProfile = {name: string; email: string; avatar: string; passwordHash: string; replaces: string; version: number; lastLoginAt: string | null};
export const newOwner: OwnerProfile = {name: 'Owner', email: '', avatar: '', passwordHash: '', replaces: '', version: 0, lastLoginAt: null};

const usable = (password?: string): password is string => (password?.length ?? 0) >= 8;
const checked = new Map<string, boolean>();
/**
 * Which password opens the main owner's account. One set under My account replaces ADMIN_PASSWORD, which then stops
 * working. Setting a different ADMIN_PASSWORD on the server takes over again, so a forgotten password never locks the owner out.
 */
export function ownerKey(profile: OwnerProfile, server = process.env.ADMIN_PASSWORD): {saved: string} | {server: string} | null {
  if (profile.passwordHash) {
    if (!usable(server)) return {saved: profile.passwordHash};
    // scrypt is slow on purpose and this runs on every request, so each answer is worked out once.
    const pair = createHash('sha256').update(`${server}\n${profile.replaces}`).digest('base64');
    if (!checked.has(pair)) checked.set(pair, verifyPassword(server, profile.replaces));
    if (checked.get(pair)) return {saved: profile.passwordHash};
  }
  return usable(server) ? {server} : null;
}
const digest = (value: string) => createHash('sha256').update(value).digest();
export function opensOwner(profile: OwnerProfile, password: string, server = process.env.ADMIN_PASSWORD) {
  const key = ownerKey(profile, server);
  if (!key) return false;
  return 'saved' in key ? verifyPassword(password, key.saved) : timingSafeEqual(digest(password), digest(key.server));
}
/** Part of every session: it changes with the password and with “sign out other devices”, which ends the older sessions. */
export function ownerVersion(profile: OwnerProfile, server = process.env.ADMIN_PASSWORD) {
  const key = ownerKey(profile, server);
  if (!key) return null;
  return 'p' + createHash('sha256').update('udayan-owner:' + ('saved' in key ? 'saved:' + key.saved : key.server) + (profile.version ? `:${profile.version}` : '')).digest('base64url').slice(0, 12);
}
