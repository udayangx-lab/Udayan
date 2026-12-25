import {readSetting} from './content';
import {query} from './db';
import {newOwner, type OwnerProfile} from './owner-password';

/** Backups leave its password hashes out: see app/admin/backup. */
export const ownerSetting = 'owner-profile';
export const readOwner = async (): Promise<OwnerProfile> => ({...newOwner, ...await readSetting<Partial<OwnerProfile>>(ownerSetting)});
/** Only the changed fields are written, in one step, so signing in on one device can't undo a change made on another. */
export async function updateOwner(changes: Partial<OwnerProfile>) {
  await query(`INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET value = settings.value || EXCLUDED.value, updated_at = now()`, [ownerSetting, JSON.stringify(changes)]);
  return readOwner();
}
