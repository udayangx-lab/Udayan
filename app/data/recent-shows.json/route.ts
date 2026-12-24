import {readRecentShows} from '@/lib/server/listings';

export const dynamic = 'force-dynamic';
/** The last two weeks' shows, for the feedback form's film and show time. */
export async function GET() {return Response.json(await readRecentShows(), {headers: {'Cache-Control': 'no-store'}});}
