import {address, client, fail, handle, input, ok, preflight, str} from '@/lib/server/app/http';
import {checkAppPassword, profile, startAppSession} from '@/lib/server/app/accounts';
import {recordFailure, tooManyFailures} from '@/lib/server/rate-limit';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

const window = 15 * 60 * 1000;
export const POST = handle(async request => {
  const data = await input(request), email = str(data.email, 160).toLowerCase(), password = typeof data.password === 'string' ? data.password.slice(0, 200) : '';
  // Counted per connection and per account, so neither one phone nor many can keep guessing one password.
  const keys = [`app-login:${await address()}`, `app-login:${email}`];
  if (await tooManyFailures(keys[0], 10, window) || await tooManyFailures(keys[1], 10, window)) return fail('Too many tries. Please wait 15 minutes, or reset your password.', 429);
  const user = await checkAppPassword(email, password);
  if (!user) {await Promise.all(keys.map(recordFailure)); return fail('That email or password isn’t right.', 401);}
  if (!user.active) return fail('This account has been paused. Please contact the cinema.', 403);
  return ok({token: await startAppSession(user.id, client(request).platform), user: profile(user)});
});
