// District's own app link (AppsFlyer OneLink, the format District uses when someone shares a show) for one showtime.
//
// A seat link such as
//   https://www.district.in/movies/seat-layout/rtb7dmwvuo?encsessionid=1102426-25877-obe015-rtb7dmwvuo&contentid=176276
// carries everything the District app needs to open that show's seat page:
//   cinema 1102426 · session 25877 · variant OBE015 · format rtb7dmwvuo · film 176276 (+ the show's date in India).
// On phones the District app claims www.district.in links but cannot open seat-layout pages (it lands on its home
// screen). With the app installed this link opens the seat page in the app; without it, District's link server opens
// the same seat page on the website, never an app store.
const oneLink = 'https://link.district.in/DSTRKT';

/** Variants for /app-link-test only; the site always uses the defaults. */
export type AppLinkOptions = {callerType?: 'CINEMAS' | 'MOVIES'; formatId?: string; language?: string; plain?: boolean; extra?: Record<string, string>};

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
  const showDate = date.toLocaleDateString('en-CA', {timeZone: 'Asia/Kolkata'});
  const variant = parts[2].toUpperCase();
  const params = JSON.stringify({
    movie_id: movie, cinema_id: parts[0], session_id: parts[1], show_date: showDate,
    format_id: options.formatId && options.formatId.toLowerCase() === format ? options.formatId : format, movie_variant: variant, is_free_seating: url.searchParams.get('freeseating') === 'true' ? 'true' : 'false',
    // CINEMAS makes the app load the show from this cinema's sessions, whatever city the app is set to.
    parent_caller_type: options.callerType || 'CINEMAS', is_tuesday99: 'false',
    // The app opened English shows at their seat page but Hindi shows at the film page: it found the session but not
    // which language version it belongs to, and fell back to the film's default (English). So the version and format
    // are also given under the names District's own data and seat URLs use (movie code, frmtid, format group,
    // encsessionid), with the show's language. Keys the app doesn't read are ignored.
    ...(options.plain ? {} : {movie_code: variant, mid: variant, frmtid: format, fmt_grp_id: format, encsessionid: url.searchParams.get('encsessionid') || ''}),
    ...(options.language && !options.plain ? {language: options.language} : {}),
    ...options.extra,
  });
  const query = new URLSearchParams({
    pid: 'udayancinema', c: 'showtimes', link_type: 'open_movie_seat_page', link_params: params,
    deep_link_value: 'edition://resolve-onelink?link_type=open_movie_seat_page&link_params=' + encodeURIComponent(params),
    af_dp: 'edition://resolve-onelink', af_force_deeplink: 'true',
    // No app, or a desktop: the same seat page on District's website.
    af_web_dp: seatUrl, af_android_url: seatUrl, af_ios_url: seatUrl,
  });
  return `${oneLink}?${query}`;
}

/** Phones and tablets, where the District app may be installed. */
export const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
