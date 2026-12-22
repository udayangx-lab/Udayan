import {address, client, fail, handle, input, ok, preflight, str} from '@/lib/server/app/http';
import {appPasswordProblem, endAllAppSessions, findAppUser, profile, startAppSession, updateAppUser, useResetCode} from '@/lib/server/app/accounts';
import {allow} from '@/lib/server/rate-limit';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

export const POST = handle(async request => {
  const data = await input(request), email = str(data.email, 160), code = str(data.code, 6), password = typeof data.password === 'string' ? data.password : '';
  const problem = appPasswordProblem(password);
  if (problem) return fail(problem, 400, {field: 'password'});
  if (!await allow(`app-reset:${await address()}`, 20, 60 * 60 * 1000)) return fail('Too many tries. Please try again in an hour.', 429);
  const user = await findAppUser(email);
  if (!user?.active || !/^\d{6}$/.test(code) || !await useResetCode(user.id, code)) return fail('That code isn’t right, or it has expired. Ask for a new one.', 400, {field: 'code'});
  await updateAppUser(user.id, {password});
  await endAllAppSessions(user.id);
  return ok({token: await startAppSession(user.id, client(request).platform), user: profile(user)});
});
