import {clientAddress} from '../rate-limit';
import {readSession, type AppUser} from './accounts';

// Helpers for /api/app/v1, the mobile app's API. The app sends no cookies: a signed-in phone carries its own token in
// the Authorization header, so there is no cross-site request to defend against and no Origin check is needed.
const dev = process.env.NODE_ENV === 'development';
// Browsers need these only when the app is previewed on a computer (expo start --web) against a local website.
const cors: Record<string, string> = dev ? {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-App', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS'} : {};
const base = {'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...cors};

export const ok = (data: unknown = {}, status = 200) => Response.json(data, {status, headers: base});
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) => Response.json({error, ...extra}, {status, headers: base});
export const preflight = () => new Response(null, {status: 204, headers: base});
export const withCors = (response: Response) => { for (const [key, value] of Object.entries(cors)) response.headers.set(key, value); return response; };

export async function input(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > 60_000) return {};
  try { const data = JSON.parse(text); return data && typeof data === 'object' && !Array.isArray(data) ? data : {}; } catch { return {}; }
}
export const str = (value: unknown, max: number) => typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max) : '';
/** "android/1.0.0" from the app's X-App header. */
export function client(request: Request) {
  const [platform = '', version = ''] = (request.headers.get('x-app') || '').split('/');
  return {platform: ['android', 'ios', 'web'].includes(platform) ? platform : '', version: /^\d{1,3}(\.\d{1,3}){2}$/.test(version) ? version : ''};
}
export const token = (request: Request) => /^Bearer ([\w-]{40,60})$/.exec(request.headers.get('authorization') || '')?.[1] || '';
export const address = clientAddress;

type Handler = (request: Request, context: {params: Promise<Record<string, string>>}) => Promise<Response>;
/** Turns an unexpected error into a plain JSON answer the app can show. */
export const handle = (run: Handler): Handler => async (request, context) => {
  try { return await run(request, context); } catch (error) {
    console.error('[app api]', new URL(request.url).pathname, error);
    return fail('Something went wrong on our side. Please try again.', 500);
  }
};
export const signedIn = (run: (request: Request, user: AppUser) => Promise<Response>): Handler => handle(async request => {
  const user = await readSession(token(request));
  return user ? run(request, user) : fail('Please sign in again.', 401);
});
