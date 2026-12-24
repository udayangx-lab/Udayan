import {handle, ok, preflight, token} from '@/lib/server/app/http';
import {appAnniversary} from '@/lib/server/anniversary';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

/** When the app shows the 80th anniversary, and its words. An open app asks once a minute, so the admin's switch reaches it. */
export const GET = handle(async request => ok(await appAnniversary(token(request))));
