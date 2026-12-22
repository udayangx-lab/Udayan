import {address, client, fail, handle, input, ok, preflight, str, token} from '@/lib/server/app/http';
import {readSession} from '@/lib/server/app/accounts';
import {dropDevice, pushToken, saveDevice} from '@/lib/server/app/devices';
import {allow} from '@/lib/server/rate-limit';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

export const POST = handle(async request => {
  const data = await input(request), device = str(data.token, 80);
  if (!pushToken.test(device)) return fail('Unknown device.');
  if (!await allow(`app-device:${await address()}`, 60, 60 * 60 * 1000)) return fail('Please try again later.', 429);
  const user = await readSession(token(request));
  await saveDevice({token: device, userId: user?.id ?? null, platform: client(request).platform, cinema: str(data.cinema, 40)});
  return ok();
});
export const DELETE = handle(async request => {
  const device = str((await input(request)).token, 80);
  if (pushToken.test(device)) await dropDevice(device);
  return ok();
});
