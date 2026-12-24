import {describeRefresh, publicFeed, readListings, readSyncSettings, recordRun, refreshListings} from '@/lib/server/listings';
import {publicPlan} from '@/lib/server/anniversary';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function visitorRefresh() {
  const result = await refreshListings();
  if (result) await recordRun({trigger: 'visitor', status: 'completed', at: new Date().toISOString(), detail: describeRefresh(result)});
  return result;
}

// Serves the stored showtimes (with admin corrections) and the Coming soon list. Visitors never trigger a District fetch:
// only the scheduled sync (every 30 minutes) talks to District, so a busy site doesn't multiply requests to District.
// The single exception is a brand-new database with nothing stored yet.
export async function GET() {
  let feed = await readListings();
  const {automatic} = await readSyncSettings();
  // A brand-new database has nothing to show yet, so the first visitor waits for the first fetch.
  if (!feed && automatic) feed = await visitorRefresh().catch(error => {console.error('[listings]', error); return null;});
  if (!feed) return Response.json({error: 'Listings are refreshing'}, {status: 503, headers: {'Cache-Control': 'no-store'}});
  // Open pages read this every minute, so the anniversary switch in the admin reaches them too.
  const [listings, anniversary] = await Promise.all([publicFeed(feed), publicPlan()]);
  return Response.json({...listings, anniversary}, {headers: {'Cache-Control': 'no-store'}});
}
