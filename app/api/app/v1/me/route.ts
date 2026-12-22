import {fail, input, ok, preflight, signedIn, str, token} from '@/lib/server/app/http';
import {checkAppPassword, deleteAppUser, getAppUser, profile, updateAppUser, type SavedFilm} from '@/lib/server/app/accounts';
import {readContent} from '@/lib/server/content';
import {allow} from '@/lib/server/rate-limit';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

export const GET = signedIn(async (_request, user) => ok({user: profile(user)}));

export const PATCH = signedIn(async (request, user) => {
  const data = await input(request), changes: Parameters<typeof updateAppUser>[1] = {};
  if ('name' in data) {changes.name = str(data.name, 80); if (!changes.name) return fail('Enter your name.', 400, {field: 'name'});}
  if ('cinema' in data) {
    const cinema = str(data.cinema, 40);
    if ((await readContent()).cinemas.some(item => item.id === cinema)) changes.cinema = cinema;
  }
  if (Array.isArray(data.saved)) changes.saved = data.saved.slice(0, 100).map((film): SavedFilm => ({id: str(film?.id, 80), title: str(film?.title, 200), poster: /^(https:\/\/|\/)/.test(str(film?.poster, 500)) ? str(film?.poster, 500) : '',
    releaseDate: /^\d{4}-\d{2}-\d{2}$/.test(str(film?.releaseDate, 10)) ? str(film?.releaseDate, 10) : ''})).filter(film => film.id && film.title);
  await updateAppUser(user.id, changes);
  return ok({user: profile((await getAppUser(user.id))!)});
});

/** Deletes the account for good. The password is asked again, since the phone may be in someone else's hand. */
export const DELETE = signedIn(async (request, user) => {
  if (!await allow(`app-delete:${user.id}`, 8, 60 * 60 * 1000)) return fail('Too many tries. Please try again in an hour.', 429);
  const {password} = await input(request);
  if (!await checkAppPassword(user.email, typeof password === 'string' ? password : '')) return fail('That password isn’t right.', 403, {field: 'password'});
  await deleteAppUser(user);
  return ok();
});
