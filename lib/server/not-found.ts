import {headers} from 'next/headers';
import {notFound, permanentRedirect, redirect} from 'next/navigation';
import {findRedirect, logNotFound} from './seo';

/** An address with no page: follow a saved redirect, or log the miss and show the 404 page. */
export async function missing(path: string): Promise<never> {
  const match = await findRedirect(path);
  if (match) {
    if (match.permanent) permanentRedirect(match.target);
    redirect(match.target);
  }
  const list = await headers();
  await logNotFound(path, list.get('referer') || '', list.get('user-agent') || '');
  notFound();
}
