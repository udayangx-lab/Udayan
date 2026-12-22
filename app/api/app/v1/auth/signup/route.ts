import {address, client, fail, handle, input, ok, preflight, str} from '@/lib/server/app/http';
import {appPasswordProblem, createAppUser, profile, startAppSession} from '@/lib/server/app/accounts';
import {readAppSettings} from '@/lib/server/app/settings';
import {isEmail} from '@/lib/server/admin-helpers';
import {allow} from '@/lib/server/rate-limit';
import {readContent} from '@/lib/server/content';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

export const POST = handle(async request => {
  if (!(await readAppSettings()).accounts.signUp) return fail('New accounts are paused for now. You can keep using the app without one.', 403);
  const data = await input(request);
  const name = str(data.name, 80), email = str(data.email, 160).toLowerCase(), password = typeof data.password === 'string' ? data.password : '';
  if (!name) return fail('Enter your name.', 400, {field: 'name'});
  if (!isEmail(email)) return fail('Enter a valid email address.', 400, {field: 'email'});
  const problem = appPasswordProblem(password);
  if (problem) return fail(problem, 400, {field: 'password'});
  if (!await allow(`app-signup:${await address()}`, 8, 60 * 60 * 1000)) return fail('Too many accounts were made from this connection. Please try again later.', 429);
  const cinema = str(data.cinema, 40), known = (await readContent()).cinemas.some(item => item.id === cinema);
  const user = await createAppUser({name, email, password, cinema: known ? cinema : ''});
  if (!user) return fail('There is already an account with this email. Sign in instead.', 409, {field: 'email'});
  return ok({token: await startAppSession(user.id, client(request).platform), user: profile(user)}, 201);
});
