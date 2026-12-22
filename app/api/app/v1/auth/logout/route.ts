import {handle, input, ok, preflight, str, token} from '@/lib/server/app/http';
import {endAppSession, readSession} from '@/lib/server/app/accounts';
import {pushToken, saveDevice} from '@/lib/server/app/devices';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

/** Ends this phone's sign-in. Its notifications continue, no longer tied to the account. */
export const POST = handle(async request => {
  const user = await readSession(token(request)), data = await input(request), device = str(data.device, 80);
  if (user && pushToken.test(device)) await saveDevice({token: device, userId: null, platform: str(data.platform, 10), cinema: str(data.cinema, 40)});
  await endAppSession(token(request));
  return ok();
});
