// Opens a District seat page from our own page rather than straight from a tap, for /app-link-test (variant D).
// Only District seat-layout addresses are accepted, so this never redirects anywhere else.
export const dynamic = 'force-dynamic';
const seatPage = /^https:\/\/www\.district\.in\/movies\/seat-layout\/[\w-]+\?[\w=&%.~-]+$/;

export function GET(request: Request) {
  const to = new URL(request.url).searchParams.get('to') || '';
  if (!seatPage.test(to)) return new Response('Not a District seat page', {status: 400, headers: {'X-Robots-Tag': 'noindex'}});
  const target = JSON.stringify(to).replace(/</g, '\\u003c');
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Opening District…</title><p style="font-family:system-ui;padding:24px">Opening District… <a href="${to.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">Tap here if nothing happens</a>.</p>
<script>location.replace(${target})</script>`;
  return new Response(html, {headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex'}});
}
