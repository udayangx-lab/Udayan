import type {Metadata} from 'next';
import {readListings} from '@/lib/server/listings';
import {districtAppLink} from '@/lib/district-link';
import type {Show} from '@/lib/listings';

// A private checklist for phones: each show's seat page opened a few ways, to see which one the District app (or the
// phone's browser) opens at the exact seat page. Not linked from the site and kept out of search.
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'District app link test', robots: {index: false, follow: false}};

type Row = {label: string; show: Show};

function rows(cinema: string, movies: {title: string; sessions: Show[]}[]): Row[] {
  const now = Date.now();
  const open = movies.flatMap(movie => movie.sessions.filter(show => show.seat && Date.parse(show.startsAt) > now).map(show => ({movie: movie.title, show})))
    .sort((a, b) => a.show.startsAt.localeCompare(b.show.startsAt));
  const day = (date: string) => new Date(date + 'T12:00:00+05:30').toLocaleDateString('en-IN', {weekday: 'long', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata'});
  // The next Hindi show and the next show in another language, so a failure can be told apart from the Hindi issue.
  const picks = [open.find(item => item.show.language === 'Hindi'), open.find(item => item.show.language !== 'Hindi')].filter(Boolean) as {movie: string; show: Show}[];
  return picks.map(({movie, show}) => ({label: `${cinema} · ${movie} · ${show.language} · ${day(show.date)} ${show.time}`, show}));
}

export default async function AppLinkTest() {
  const feed = await readListings();
  const list = [...rows('Sheoraphuli', feed?.venues?.sheoraphuli?.movies || []), ...rows('Tarakeswar', feed?.venues?.tarakeswar?.movies || [])];
  const ways = (show: Show) => [
    {key: 'A', what: 'App link, as the site sends it now (opened from the cinema)', href: districtAppLink(show.districtUrl, show.startsAt)},
    {key: 'B', what: 'Same, opened from the film (how it was on 16–17 December)', href: districtAppLink(show.districtUrl, show.startsAt, {callerType: 'MOVIES'})},
    {key: 'C', what: 'Same as A without the slash after DSTRKT (how it was until 16 December)', href: districtAppLink(show.districtUrl, show.startsAt, {noSlash: true})},
    {key: 'D', what: 'Website seat page, through our page first', href: `/app-link-test/go?to=${encodeURIComponent(show.districtUrl)}`},
    {key: 'E', what: 'Website seat page, direct', href: show.districtUrl},
  ];
  return <main style={{maxWidth: 640, margin: '0 auto', padding: '24px 16px 60px', fontFamily: 'system-ui, sans-serif', color: '#121117'}}>
    <h1 style={{fontSize: 22, margin: '0 0 6px'}}>District app link test</h1>
    <p style={{margin: '0 0 18px', color: '#555', lineHeight: 1.45}}>On your phone, with the District app installed: tap each button, note whether it opened the <b>exact seat page</b> for that show, then come back here. Report it as, for example, “Hindi nearest: A yes, B yes, C no …”. Each cinema has a Hindi show and a show in another language, so we can tell a cinema problem from a language problem.</p>
    {!list.length && <p>No shows with seat links right now.</p>}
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
