import type {Metadata} from 'next';
import {readListings} from '@/lib/server/listings';
import {districtAppLink} from '@/lib/district-link';
import type {Show} from '@/lib/listings';

// A private checklist for phones: each show's seat page opened five ways, to see which one the District app (or the
// phone's browser) opens at the exact seat page. Not linked from the site and kept out of search.
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'District app link test', robots: {index: false, follow: false}};

type Row = {label: string; show: Show};

function rows(movies: {title: string; sessions: Show[]}[]): Row[] {
  const now = Date.now();
  const film = [...movies].sort((a, b) => b.sessions.length - a.sessions.length)[0];
  if (!film) return [];
  const open = film.sessions.filter(show => show.seat && Date.parse(show.startsAt) > now);
  const days = [...new Set(open.map(show => show.date))].sort();
  const first = days[0], last = days.at(-1);
  const pick = (date: string | undefined, language: string) => open.find(show => show.date === date && show.language === language);
  const day = (date: string) => new Date(date + 'T12:00:00+05:30').toLocaleDateString('en-IN', {weekday: 'long', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata'});
  const out: Row[] = [];
  for (const [date, language, note] of [[first, 'Hindi', 'nearest date'], [first, 'English', 'nearest date, same day'], [last, 'Hindi', 'furthest date']] as const) {
    const show = pick(date, language);
    if (show) out.push({label: `${film.title} · ${language} · ${day(show.date)} ${show.time} (${note})`, show});
  }
  return out;
}

export default async function AppLinkTest() {
  const feed = await readListings();
  const venue = feed?.venues?.sheoraphuli;
  const list = venue ? rows(venue.movies) : [];
  const ways = (show: Show) => [
    {key: 'A', what: 'App link, as the site sends it now (adds the language and District’s names for the version)', href: districtAppLink(show.districtUrl, show.startsAt, {language: show.language})},
    {key: 'H', what: 'App link as it was before 17 December (English worked, Hindi didn’t)', href: districtAppLink(show.districtUrl, show.startsAt, {plain: true})},
    {key: 'B', what: 'App link with District’s exact format ID', href: show.formatId ? districtAppLink(show.districtUrl, show.startsAt, {formatId: show.formatId}) : null},
    {key: 'C', what: 'App link, opened from the film instead of the cinema', href: districtAppLink(show.districtUrl, show.startsAt, {callerType: 'MOVIES'})},
    {key: 'F', what: 'App link with the show’s language added', href: districtAppLink(show.districtUrl, show.startsAt, {extra: {language: show.language, lang: show.language, selected_language: show.language}})},
    {key: 'G', what: 'Exact format ID, opened from the film', href: show.formatId ? districtAppLink(show.districtUrl, show.startsAt, {formatId: show.formatId, callerType: 'MOVIES'}) : null},
    {key: 'D', what: 'Website seat page, through our page first', href: `/app-link-test/go?to=${encodeURIComponent(show.districtUrl)}`},
    {key: 'E', what: 'Website seat page, direct', href: show.districtUrl},
  ];
  return <main style={{maxWidth: 640, margin: '0 auto', padding: '24px 16px 60px', fontFamily: 'system-ui, sans-serif', color: '#121117'}}>
    <h1 style={{fontSize: 22, margin: '0 0 6px'}}>District app link test</h1>
    <p style={{margin: '0 0 18px', color: '#555', lineHeight: 1.45}}>On your phone, with the District app installed: tap each button, note whether it opened the <b>exact seat page</b> for that show, then come back here. Report it as, for example, “Hindi nearest: A no, B no, C yes …”. The Hindi and English shows on the same day tell us whether it is the language or the date.</p>
    {!list.length && <p>No Sheoraphuli shows with seat links right now.</p>}
    {list.map(({label, show}) => <section key={show.id} style={{border: '1px solid #ddd', borderRadius: 14, padding: 14, margin: '0 0 14px'}}>
      <h2 style={{fontSize: 16, margin: '0 0 4px'}}>{label}</h2>
      <p style={{fontSize: 12, color: '#777', margin: '0 0 10px', wordBreak: 'break-all'}}>Session {show.id.split('-')[1]} · {show.districtUrl.split('?')[0].split('/').pop()}</p>
      {ways(show).map(way => way.href
        ? <a key={way.key} href={way.href} target="_blank" rel="noopener noreferrer" style={{display: 'flex', gap: 10, alignItems: 'center', padding: '11px 12px', margin: '6px 0', borderRadius: 10, background: '#FFF5F6', border: '1px solid #F3C2C9', color: '#121117', textDecoration: 'none'}}>
          <b style={{background: '#E3122D', color: '#fff', borderRadius: 8, minWidth: 28, textAlign: 'center', padding: '3px 0'}}>{way.key}</b>{way.what}</a>
        : <p key={way.key} style={{padding: '11px 12px', margin: '6px 0', color: '#999'}}><b>{way.key}</b> {way.what}: available after the next listings update</p>)}
    </section>)}
  </main>;
}
