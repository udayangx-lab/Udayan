import {randomBytes} from 'node:crypto';
import {cookies} from 'next/headers';
import {can, getAdmin} from '@/lib/server/auth';
import {packPreview, previewCookie, rehearsal, type AnniversaryPreview} from '@/lib/anniversary';

export const dynamic = 'force-dynamic';

/** Starts or ends a signed-in admin's private preview, kept in this browser only. Visitors and the schedule are untouched. */
export async function GET(request: Request) {
  const go = (to: string) => new Response(null, {status: 303, headers: {Location: to, 'Cache-Control': 'no-store'}});
  const admin = await getAdmin();
  if (!admin || !can(admin, 'content')) return go('/admin/login');
  const show = new URL(request.url).searchParams.get('show'), jar = await cookies();
  if (show !== 'look' && show !== 'rehearsal') {jar.delete(previewCookie); return go('/');}
  // Each preview gets its own id, so its welcome shows again even in a browser that has already seen one.
  const starts = Date.now() + rehearsal.wait * 1000, preview: AnniversaryPreview = {kind: show, id: randomBytes(5).toString('hex'), startsAt: new Date(starts).toISOString(), endsAt: new Date(starts + rehearsal.length * 1000).toISOString()};
  const secure = request.headers.get('x-forwarded-proto') === 'https';
  jar.set(previewCookie, packPreview(preview), {httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: show === 'look' ? 2 * 60 * 60 : 15 * 60});
  return go('/');
}
