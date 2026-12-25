'use server';

import {revalidatePath} from 'next/cache';
import {requireAdmin, startSession, type Admin} from '@/lib/server/auth';
import {logActivity} from '@/lib/server/activity';
import {back, field, isEmail, isUpload} from '@/lib/server/admin-helpers';
import {dropAvatar} from '@/lib/server/app/accounts';
import {readOwner, updateOwner} from '@/lib/server/owner';
import {opensOwner} from '@/lib/server/owner-password';
import {hashPassword, passwordProblem, verifyPassword} from '@/lib/server/passwords';
import {recordFailure, tooManyFailures} from '@/lib/server/rate-limit';
import {saveImage} from '@/lib/server/uploads';
import {bumpSession, findUserByEmail, getUser, updateUser} from '@/lib/server/users';

// Everyone's own account. The main owner (id 0) is kept in the settings table, everyone else in `users`.
const page = '/admin/account';
/** The name and photo are in the bar on every admin page. */
const refresh = () => revalidatePath('/admin', 'layout');

async function confirmPassword(admin: Admin, formData: FormData) {
  const key = `account:${admin.id}`, password = String(formData.get('current') ?? '');
  if (await tooManyFailures(key, 6, 15 * 60 * 1000)) back(page, {error: 'Too many wrong passwords. Please wait 15 minutes and try again.'});
  const right = admin.id ? verifyPassword(password, (await getUser(admin.id))!.passwordHash) : opensOwner(await readOwner(), password);
  if (!right) {await recordFailure(key); back(page, {error: 'Your current password is not correct.'});}
  return password;
}

export async function saveOwnName(formData: FormData) {
  const admin = await requireAdmin(), name = field(formData, 'name', 80);
  if (!name) back(page, {error: 'Enter your name.'});
  if (admin.id) await updateUser(admin.id, {name}); else await updateOwner({name});
  if (name !== admin.name) await logActivity({...admin, name}, `Changed their name from ${admin.name}`);
  refresh();
  back(page, {notice: 'own-name'});
}

export async function saveOwnEmail(formData: FormData) {
  const admin = await requireAdmin(), email = field(formData, 'email', 160).toLowerCase();
  // The main owner can go back to signing in as “admin” only; everyone else needs an address.
  if (!(email === '' && admin.id === 0) && !isEmail(email)) back(page, {error: 'Enter a valid email address.'});
  await confirmPassword(admin, formData);
  const other = email ? await findUserByEmail(email) : null, owner = await readOwner();
  if ((other && other.id !== admin.id) || (admin.id && email === owner.email)) back(page, {error: 'Another account already uses that email.'});
  if (admin.id) await updateUser(admin.id, {email}); else await updateOwner({email});
  await logActivity(admin, email ? `Changed their sign-in email to ${email}` : 'Removed their sign-in email');
  refresh();
  back(page, {notice: email ? 'own-email' : 'own-email-off'});
}

export async function saveOwnPassword(formData: FormData) {
  const admin = await requireAdmin(), current = await confirmPassword(admin, formData), password = String(formData.get('password') ?? '');
  const problem = passwordProblem(password);
  if (problem) back(page, {error: problem});
  if (password !== formData.get('confirm')) back(page, {error: 'The new passwords do not match.'});
  if (password === current) back(page, {error: 'Choose a password that is different from the current one.'});
  if (admin.id) await updateUser(admin.id, {password});
  else await updateOwner({passwordHash: hashPassword(password), replaces: process.env.ADMIN_PASSWORD ? hashPassword(process.env.ADMIN_PASSWORD) : ''});
  await logActivity(admin, 'Changed their password');
  // Every older sign-in has just ended; this browser stays in.
  await startSession(admin);
  back(page, {notice: 'own-password'});
}

export async function signOutOthers() {
  const admin = await requireAdmin();
  if (admin.id) await bumpSession(admin.id); else await updateOwner({version: (await readOwner()).version + 1});
  await logActivity(admin, 'Signed out of their other devices');
  await startSession(admin);
  back(page, {notice: 'own-devices'});
}

async function setPhoto(admin: Admin, avatar: string) {
  if (admin.id) await updateUser(admin.id, {avatar}); else await updateOwner({avatar});
  if (admin.avatar) await dropAvatar(admin.avatar);
  await logActivity(admin, avatar ? 'Changed their photo' : 'Removed their photo');
  refresh();
  return {};
}
export async function saveOwnPhoto(formData: FormData): Promise<{error?: string}> {
  const admin = await requireAdmin(), photo = formData.get('photo');
  if (!isUpload(photo)) return {error: 'Choose a photo.'};
  const saved = await saveImage(photo);
  return 'error' in saved ? {error: saved.error} : setPhoto(admin, saved.path);
}
export async function removeOwnPhoto(): Promise<{error?: string}> {return setPhoto(await requireAdmin(), '');}
