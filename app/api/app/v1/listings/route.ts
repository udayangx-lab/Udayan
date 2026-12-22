import {fail, handle, ok, preflight} from '@/lib/server/app/http';
import {appListings} from '@/lib/server/app/listings';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

/** The stored showtimes. Like the website, opening the app never triggers a fetch from District. */
export const GET = handle(async () => {
  const listings = await appListings();
  return listings ? ok(listings) : fail('Showtimes are being refreshed. Please try again in a minute.', 503);
});
