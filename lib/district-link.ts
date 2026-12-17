// District's own app link (AppsFlyer OneLink) for one showtime, in the format of the link the District app makes
// when someone shares a show.
//
// A seat link such as
//   https://www.district.in/movies/seat-layout/rtb7dmwvuo?encsessionid=1102426-25877-obe015-rtb7dmwvuo&contentid=176276
// carries everything the District app needs to open that show's seat page:
//   cinema 1102426 · session 25877 · variant OBE015 · format rtb7dmwvuo · film 176276 (+ the show's date in India).
//
// The path must be `/DSTRKT/` WITH the slash: the District app claims only `/DSTRKT/*` on link.district.in, so a link
// to `/DSTRKT?…` opens in the phone's browser instead, which falls back to the web seat page, and the app opens a web
// seat page at the film's default language version (English shows worked, Hindi shows opened the film page). With the
// slash the app receives the link itself and opens the exact version. Without the app, District's link server opens
// the same seat page on the website (af_web_dp), never an app store.
const oneLink = 'https://link.district.in/DSTRKT/';

/** Variants for /app-link-test only; the site always uses the defaults. */
export type AppLinkOptions = {callerType?: 'CINEMAS' | 'MOVIES'; noSlash?: boolean};

export function districtAppLink(seatUrl: string, startsAt: string, options: AppLinkOptions = {}): string | null {
  let url: URL;
  try { url = new URL(seatUrl); } catch { return null; }
  if (url.hostname !== 'www.district.in' || !url.pathname.startsWith('/movies/seat-layout/')) return null;
  const format = url.pathname.split('/').filter(Boolean)[2];
  const parts = (url.searchParams.get('encsessionid') || '').split('-');
  const movie = url.searchParams.get('contentid');
  if (parts.length < 4 || !format || !movie || !/^\d+$/.test(parts[0]) || !parts[1] || !parts[2]) return null;
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) return null;
  // The keys and order of District's own shared show links. The caller is CINEMAS, as when a show is opened from a
  // cinema's page: the app then loads that cinema's sessions wherever the app's city is set. With MOVIES (a show
  // opened from a film's page) it looks the show up only in the app's current city, and District files each of our
  // cinemas under its own city (Sheoraphuli 973, Tarakeswar 2078), so a phone set to one city missed the other's shows.
  const params = JSON.stringify({
    movie_id: movie, cinema_id: parts[0], session_id: parts[1], show_date: date.toLocaleDateString('en-CA', {timeZone: 'Asia/Kolkata'}),
    format_id: format, movie_variant: parts[2].toUpperCase(), is_free_seating: url.searchParams.get('freeseating') === 'true' ? 'true' : 'false',
    parent_caller_type: options.callerType || 'CINEMAS', is_tuesday99: 'false',
  });
  const query = new URLSearchParams({
    pid: 'udayancinema', c: 'showtimes', link_type: 'open_movie_seat_page', link_params: params, source_caller: 'api_v2',
    deep_link_value: 'edition://resolve-onelink?link_type=open_movie_seat_page&link_params=' + encodeURIComponent(params) + '&utm_source=udayancinema',
    af_dp: 'edition://resolve-onelink', af_force_deeplink: 'true',
    // No app, or a desktop: the same seat page on District's website.
    af_web_dp: seatUrl, af_android_url: seatUrl, af_ios_url: seatUrl,
  });
  return `${options.noSlash ? oneLink.slice(0, -1) : oneLink}?${query}`;
}

/** Phones and tablets, where the District app may be installed. */
export const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
