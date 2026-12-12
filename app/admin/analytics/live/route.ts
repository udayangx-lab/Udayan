import {getAdmin} from '@/lib/server/auth';
import {liveNow} from '@/lib/server/analytics';

// Polled by the Live now card (components/admin/charts.tsx). Signed-in staff only.
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!await getAdmin()) return new Response('Unauthorized', {status: 401});
  return Response.json(await liveNow(), {headers: {'Cache-Control': 'no-store'}});
}
