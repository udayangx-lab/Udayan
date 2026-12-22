import {fail, ok, preflight, signedIn} from '@/lib/server/app/http';
import {dropAvatar, getAppUser, profile, updateAppUser} from '@/lib/server/app/accounts';
import {maxImageBytes, saveImage} from '@/lib/server/uploads';
import {allow} from '@/lib/server/rate-limit';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

export const POST = signedIn(async (request, user) => {
  if (Number(request.headers.get('content-length')) > maxImageBytes + 20_000) return fail('Choose a photo smaller than 3 MB.', 413);
  if (!await allow(`app-avatar:${user.id}`, 20, 60 * 60 * 1000)) return fail('You’ve changed your photo many times. Please try again in an hour.', 429);
  const file = (await request.formData().catch(() => null))?.get('file');
  if (!(file instanceof File) || !file.size) return fail('Choose a photo.');
  const saved = await saveImage(file);
  if ('error' in saved) return fail(saved.error);
  await updateAppUser(user.id, {avatar: saved.path});
  await dropAvatar(user.avatar);
  return ok({user: profile((await getAppUser(user.id))!)});
});

export const DELETE = signedIn(async (_request, user) => {
  await updateAppUser(user.id, {avatar: ''});
  await dropAvatar(user.avatar);
  return ok({user: profile({...user, avatar: ''})});
});
