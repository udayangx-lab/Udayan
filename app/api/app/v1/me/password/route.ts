import {fail, input, ok, preflight, signedIn, token} from '@/lib/server/app/http';
import {appPasswordProblem, checkAppPassword, endAllAppSessions, updateAppUser} from '@/lib/server/app/accounts';
import {allow} from '@/lib/server/rate-limit';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

/** Changes the password and signs every other phone out. */
export const POST = signedIn(async (request, user) => {
  if (!await allow(`app-password:${user.id}`, 8, 60 * 60 * 1000)) return fail('Too many tries. Please try again in an hour.', 429);
  const data = await input(request), current = typeof data.current === 'string' ? data.current : '', next = typeof data.password === 'string' ? data.password : '';
  const problem = appPasswordProblem(next);
  if (problem) return fail(problem, 400, {field: 'password'});
  if (!await checkAppPassword(user.email, current)) return fail('Your current password isn’t right.', 403, {field: 'current'});
  await updateAppUser(user.id, {password: next});
  await endAllAppSessions(user.id, token(request));
  return ok();
});
