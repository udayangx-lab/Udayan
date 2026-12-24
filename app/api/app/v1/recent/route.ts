import {handle, ok, preflight} from '@/lib/server/app/http';
import {readRecentShows} from '@/lib/server/listings';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';
/** The last two weeks' shows, so feedback can name the film and the exact show. */
export const GET = handle(async () => ok({venues: await readRecentShows()}));
