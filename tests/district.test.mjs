import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDistrict, parseFilm, parseUpcoming, collectFilmDetails, collectListings, collectUpcoming, sources} from '../scripts/lib/listings.mjs';
import {buildComingSoon, languageMatch} from '../lib/coming-soon.ts';
import {districtAppLink} from '../lib/district-link.ts';
import {dayLabel, titleKey} from '../lib/listings.ts';

const quiet = {log() {}, warn() {}, error() {}};
const source = sources[0];
const cid = Number(source.districtId);
// Shaped like District's real page data (checked against the live pages on 12 November 2026).
function session(sid, showTime, extra = {}) {
  return {sid: String(sid), cid, showTime, lang: 'Hindi', scrnFmt: '3D', audi: 'SCREEN 1', premiumLabel: 'S1 : 2K 3D LASER DOLBY 5.1',
    mid: 'OBE015', entityDataCode: 'rtb7dmwvuo', fid: 'rTb7Dmwvuo', contentId: 176276, encSessionId: `${cid}-${sid}-obe015-rtb7dmwvuo`,
    areas: [{label: 'SILVER', price: 230}, {label: 'GOLD', price: 250}, {label: 'BLOCKED', price: 0}], ...extra};
}
function districtPage({date, sessions, key = date ? source.districtId + date : source.districtId, dates = ['2026-11-12', '2026-11-13', '2026-11-14']}) {
  const state = {serverTime: 0, pageData: {}, data: {sessionDates: dates},
    meta: {cinema: {id: cid, name: 'Udayan Cinema, Sheoraphuli'}, movies: [{contentId: 176276, appImgPath: 'https://b.zmtcdn.com/data/edition_assets/ramayana.jpg'}]},
    arrangedSessions: [{entityCode: 176276, entityName: 'Ramayana', entityUrl: '/ramayana-movie-tickets-in--MV176276', cinemaId: cid,
      data: {label: 'Ramayana', contentId: 176276, censor: 'U', duration: 195, grn: ['Action', 'Drama'], releaseDate: '2026-11-05', lang: 'Hindi', appImgPath: ''}, sessions}]};
  return `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({props: {pageProps: {type: 'cinema', data: {cinemaId: cid, serverState: {[key]: state}}}}})}</script>`;
}

test('reads dated pages, whose schedule District keys by cinema ID plus date', () => {
  const result = parseDistrict(districtPage({date: '2026-11-14', sessions: [session(25877, '2026-11-14T04:30')]}), source);
  assert.equal(result.movies.length, 1);
  assert.equal(result.movies[0].sessions[0].date, '2026-11-14');
  assert.match(result.movies[0].sessions[0].time, /10:00/);
});

test('captures film details, the lowest price, the screen, and the District film page', () => {
  const movie = parseDistrict(districtPage({sessions: [session(1, '2026-11-12T13:00')]}), source).movies[0];
  assert.equal(movie.id, '176276');
  assert.deepEqual([movie.languages, movie.formats], [['Hindi'], ['3D']]);
  assert.equal(movie.poster, 'https://b.zmtcdn.com/data/edition_assets/ramayana.jpg');
  assert.deepEqual([movie.contentId, movie.censor, movie.duration, movie.releaseDate], ['176276', 'U', 195, '2026-11-05']);
  assert.deepEqual(movie.genres, ['Action', 'Drama']);
  assert.equal(movie.filmUrl, 'https://www.district.in/movies/ramayana-movie-tickets-MV176276');
  const show = movie.sessions[0];
  assert.equal(show.price, 230);
  assert.equal(show.screen, 'SCREEN 1');
  assert.equal(show.label, 'S1 : 2K 3D LASER DOLBY 5.1');
});

test('a show gets a seat link only when District’s session ID agrees with the show, otherwise its date page', () => {
  const shows = parseDistrict(districtPage({sessions: [
    session(1, '2026-11-12T13:00', {showDate: '2026-11-12'}),
    session(2, '2026-11-12T13:30', {encSessionId: `${cid}-9-obe015-rtb7dmwvuo`}),
    session(3, '2026-11-12T14:00', {encSessionId: `${cid}-3-obzzzz-rtb7dmwvuo`}),
    session(4, '2026-11-12T14:30', {encSessionId: `${cid}-4-obe015-otherformat`}),
    session(5, '2026-11-12T15:00', {showDate: '2026-11-13'}),
    session(6, '2026-11-12T15:30', {encSessionId: `${cid}-6-obe015-rtb7dmwvuo-x`}),
  ]}), source).movies[0].sessions;
  assert.deepEqual(shows.map(show => show.seat), [true, false, false, false, false, false]);
  for (const show of shows.slice(1)) assert.equal(show.districtUrl, source.url + '?fromdate=2026-11-12');
});

test('a seat link carries the show’s own date in India, as District’s links do (later dates say “Booking closed” without it)', () => {
  // 20:00 UTC on 12 Nov is 1:30 am on 13 Nov in India.
  const [show] = parseDistrict(districtPage({sessions: [session(1, '2026-11-12T20:00')]}), source).movies[0].sessions;
  assert.equal(new URL(show.districtUrl).searchParams.get('fromdate'), '2026-11-13');
});

test('each show links to District seat selection for that show, and never to another cinema’s session', () => {
  const [ok, foreign, unsafe] = parseDistrict(districtPage({sessions: [
    session(1, '2026-11-12T13:00'),
    session(2, '2026-11-12T14:00', {encSessionId: '1102427-2-obe015-rtb7dmwvuo'}),
    session(3, '2026-11-12T15:00', {entityDataCode: 'bad/code'}),
  ]}), source).movies[0].sessions;
  assert.equal(ok.seat, true);
  assert.equal(ok.districtUrl, 'https://www.district.in/movies/seat-layout/rtb7dmwvuo?encsessionid=1102426-1-obe015-rtb7dmwvuo&fromdate=2026-11-12&freeseating=false&fromsessions=true&type=CINEMAS&contentid=176276');
  // District's own spelling of the format ID is kept for app links; shows without a seat link carry none.
  assert.equal(ok.formatId, 'rTb7Dmwvuo');
  for (const show of [foreign, unsafe]) {
    assert.equal(show.seat, false);
    assert.equal(show.formatId, undefined);
    assert.equal(show.districtUrl, source.url + '?fromdate=2026-11-12');
  }
});

test('fetches every date District has opened, and keeps the last good shows for a date District answers wrongly', async () => {
  const now = Date.parse('2026-11-12T06:00:00Z');
  const pages = {
    main: districtPage({sessions: [session(1, '2026-11-12T13:00')]}),
    '2026-11-13': districtPage({date: '2026-11-13', sessions: [session(2, '2026-11-13T13:00')]}),
    // A stale answer: the 12th's page for the 14th.
    '2026-11-14': districtPage({date: '2026-11-12', sessions: [session(1, '2026-11-12T13:00')]}),
  };
  const previous = {venues: {[source.id]: {movies: [{id: '176276', title: 'Ramayana', languages: ['Hindi'], formats: ['3D'], poster: '', sessions: [
    {id: 'old-14', startsAt: '2026-11-14T13:00:00.000Z', date: '2026-11-14', time: '6:30 pm', screen: 'SCREEN 1', districtUrl: source.url},
    {id: 'old-13', startsAt: '2026-11-13T09:00:00.000Z', date: '2026-11-13', time: '2:30 pm', screen: 'SCREEN 1', districtUrl: source.url},
  ]}]}}};
  const requests = [];
  const result = await collectListings({previous, now, log: quiet, retryDelayMs: 0, fetchImpl: async url => {
    requests.push(url);
    if (!url.includes(source.districtId)) return {ok: false, status: 503};
    const date = new URL(url).searchParams.get('fromdate');
    return {ok: true, text: async () => pages[date || 'main']};
  }});
  const venue = result.venues[source.id];
  assert.deepEqual(venue.dates, ['2026-11-12', '2026-11-13', '2026-11-14']);
  assert.deepEqual(venue.failedDates, ['2026-11-14']);
  const shows = venue.movies[0].sessions.map(show => show.id);
  // The 13th comes from District; the 14th keeps the previous show; the 13th's old show is replaced, not kept.
  assert.deepEqual(shows, ['1102426-1', '1102426-2', 'old-14']);
  assert.equal(requests.filter(url => url.includes('fromdate=2026-11-14')).length, 3);
  assert.ok(requests.some(url => url.includes('fromdate=2026-11-14&_=')), 'retries bypass caches');
});

const upcomingHtml = items => `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({props: {pageProps: {data: {serverState: {EDSResponse: {rails: [
  {snippet_type: 'rail_type_movies_poster_grid_v1', items: []},
  {snippet_type: 'rail_type_upcoming_movies_grid_v1', items: items.map(MovieData => ({ItemDetails: {MovieData}}))},
]}}}}}})}</script>`;
// 1 December 2026 00:00 IST = 30 November 18:30 UTC.
const releasing = date => String(Date.parse(date + 'T00:00:00+05:30') / 1000);

test('reads District’s upcoming list with release dates in India and the Kolkata city cookie', async () => {
  const html = upcomingHtml([
    {movie_id: '237820', name: 'Nazarbandi', image: 'https://cdn.district.in/movies-assets/images/cinema/n.jpg', release_date: releasing('2026-11-19'), movie_variants: [{language: 'Bengali'}], description: 'A thriller.', web_url: 'https://www.district.in/movies/nazarbandi-movie-tickets-MV237820', censor: 'UA13+', Duration: 130, genres: ['Thriller']},
    {movie_id: '237820', name: 'Nazarbandi (duplicate)', release_date: releasing('2026-11-19'), movie_variants: []},
    {movie_id: 'x', name: 'Broken id'},
  ]);
  const films = parseUpcoming(html);
  assert.equal(films.length, 1);
  assert.deepEqual(films[0], {id: '237820', title: 'Nazarbandi', poster: 'https://cdn.district.in/movies-assets/images/cinema/n.jpg', releaseDate: '2026-11-19', languages: ['Bengali'],
    description: 'A thriller.', url: 'https://www.district.in/movies/nazarbandi-movie-tickets-MV237820', censor: 'UA13+', duration: 130, genres: ['Thriller']});
  let cookie = '';
  const result = await collectUpcoming({log: quiet, fetchImpl: async (url, options) => { cookie = options.headers.cookie; return {ok: true, text: async () => html}; }});
  assert.equal(result.status, 'success');
  assert.match(decodeURIComponent(cookie), /"cityId":15/);
  const failed = await collectUpcoming({previous: result, log: quiet, fetchImpl: async () => ({ok: false, status: 500})});
  assert.equal(failed.status, 'unavailable');
  assert.equal(failed.films.length, 1, 'a failed fetch keeps the previous list');
  assert.equal(failed.lastSuccessAt, result.lastSuccessAt);
});

const film = (id, title, releaseDate, languages) => ({id, title, poster: '', releaseDate, languages, description: '', url: ''});
test('Coming soon keeps original-language and English or Bengali releases inside the window', () => {
  const settings = {languages: ['Bengali', 'Hindi', 'English'], hidden: ['5'], windowDays: 56};
  const district = [
    film('1', 'Bengali film', '2026-11-20', ['Bengali']),
    film('2', 'Telugu film with a Hindi dub', '2026-11-20', ['Telugu', 'Hindi']),
    film('3', 'Japanese film in English', '2026-11-21', ['Japanese', 'English']),
    film('4', 'Far-off film', '2027-06-01', ['Hindi']),
    film('5', 'Hidden film', '2026-11-22', ['Hindi']),
    film('6', 'Undated film', '', ['Hindi']),
    film('7', 'Released film', '2026-11-01', ['Hindi']),
    film('8', 'Avengers: Doomsday', '2026-12-17', ['English', 'Hindi', 'Tamil']),
  ];
  const curated = [{id: 'c1', title: 'Avengers Doomsday', poster: '/media/a.jpg'}, {id: 'c2', title: 'Old curated', poster: '', releaseDate: '2026-10-01'}];
  const list = buildComingSoon({curated, district, settings, today: '2026-11-12'});
  assert.deepEqual(list.map(item => item.title), ['Bengali film', 'Japanese film in English', 'Avengers Doomsday']);
  const avengers = list.at(-1);
  assert.equal(avengers.source, 'curated');
  assert.equal(avengers.poster, '/media/a.jpg');
  assert.equal(avengers.releaseDate, '2026-12-17', 'a curated title borrows District’s release date');
  assert.equal(list[1].language, 'English');
  assert.deepEqual(languageMatch({languages: ['Hindi', 'Kannada']}, ['Bengali']), []);
});

test('District app link opens the same show and falls back to the seat page', () => {
  const seat = 'https://www.district.in/movies/seat-layout/rtb7dmwvuo?encsessionid=1102426-25877-obe015-rtb7dmwvuo&freeseating=false&fromsessions=true&type=CINEMAS&contentid=176276';
  const link = new URL(districtAppLink(seat, '2026-11-14T19:00:00.000Z'));
  // With the slash: the District app claims only /DSTRKT/* on link.district.in.
  assert.equal(link.origin + link.pathname, 'https://link.district.in/DSTRKT/');
  const params = JSON.parse(link.searchParams.get('link_params'));
  // The keys and order of a link shared from the District app, opened from the cinema so any city setting works.
  assert.deepEqual(Object.entries(params), Object.entries({movie_id: '176276', cinema_id: '1102426', session_id: '25877', show_date: '2026-11-15', format_id: 'rtb7dmwvuo', movie_variant: 'OBE015', is_free_seating: 'false', parent_caller_type: 'CINEMAS', is_tuesday99: 'false'}));
  assert.equal(new URL(link.searchParams.get('deep_link_value').replace('edition://', 'https://x/')).searchParams.get('link_params'), link.searchParams.get('link_params'));
  assert.equal(link.searchParams.get('af_web_dp'), seat);
  assert.equal(new URL(districtAppLink(seat, '2026-11-14T19:00:00.000Z', {noSlash: true})).pathname, '/DSTRKT');
  assert.equal(districtAppLink(source.url, '2026-11-14T19:00:00.000Z'), null);
});

test('labels days in India and matches titles across punctuation', () => {
  const now = Date.parse('2026-11-12T20:00:00Z'); // 13 November, 1:30 am in India
  assert.equal(dayLabel('2026-11-13', now), 'Today');
  assert.equal(dayLabel('2026-11-14', now), 'Tomorrow');
  assert.match(dayLabel('2026-11-15', now), /Sun, 15 Nov/);
  assert.equal(titleKey('Avengers: Doomsday'), titleKey('avengers doomsday'));
});

const filmHtml = (id, movie = {}, schema = {}) => `<script type="application/ld+json">{bad json</script><script type="application/ld+json">${JSON.stringify({'@type': 'Movie', url: `https://www.district.in/movies/ramayana-movie-tickets-MV${id}`,
  director: [{name: 'Nitesh Tiwari'}], actor: [{name: 'Ranbir Kapoor'}, {name: 'Sai Pallavi'}, {name: 'Ranbir Kapoor'}], ...schema})}</script><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({props: {pageProps: {data: {movieData: {meta: {movie: {
  heroTrailer: 'https://youtu.be/7SlptRQ_kPU', horizontal_poster: 'https://cdn.district.in/wide.jpg', description: 'An  epic\nretold.', cast_info: [{cast_name: 'Ranbir Kapoor', cast_image: 'https://cdn.district.in/a.png'}, {cast_name: 'Sai Pallavi', cast_image: 'https://evil.example/b.png'}], ...movie}}}}}}})}</script>`;

test('captures seat types, how full a show is, the trailer and critics’ scores, and drops anything malformed', () => {
  const html = districtPage({sessions: [session(1, '2026-11-12T13:00', {total: 200, avail: 20}), session(2, '2026-11-12T16:00', {total: 10, avail: 50})]})
    .replace('"appImgPath":""', '"appImgPath":"","bannerImageApp":"https://evil.example/x.jpg","appCvrPath":"https://cdn.district.in/wide.jpg","rnr":{"rating":[{"src":"the times of india","val1":"3.5","base":"5"},{"src":"x","val1":"9","base":"5"}]}')
    .replace('"contentId":176276,"appImgPath"', '"contentId":176276,"trailer":"https://youtu.be/7SlptRQ_kPU?si=x","appImgPath"');
  const movie = parseDistrict(html, source).movies[0];
  assert.equal(movie.trailer, 'https://www.youtube.com/watch?v=7SlptRQ_kPU');
  assert.equal(movie.cover, 'https://cdn.district.in/wide.jpg');
  assert.deepEqual(movie.ratings, [{by: 'The Times of India', score: 3.5, of: 5}]);
  assert.deepEqual(movie.sessions[0].classes, [{name: 'Gold', price: 250}, {name: 'Silver', price: 230}]);
  assert.deepEqual(movie.sessions.map(show => [show.seatsLeft, show.seatsTotal]), [[20, 200], [undefined, undefined]]);
});
test('reads a film’s story and cast, only from the right film’s page', () => {
  assert.deepEqual(parseFilm(filmHtml(176276), '176276'), {trailer: 'https://www.youtube.com/watch?v=7SlptRQ_kPU', cover: 'https://cdn.district.in/wide.jpg', description: 'An epic retold.', directors: ['Nitesh Tiwari'], cast: [{name: 'Ranbir Kapoor', photo: 'https://cdn.district.in/a.png'}, {name: 'Sai Pallavi', photo: ''}]});
  assert.throws(() => parseFilm(filmHtml(999), '176276'), /another film/);
});
test('film pages are read once a day, and a failure keeps what was known', async () => {
  const film = {id: '176276', contentId: '176276', filmUrl: 'https://www.district.in/movies/ramayana-movie-tickets-MV176276'}, now = Date.parse('2026-11-12T06:00:00Z');
  let calls = 0; const good = async () => {calls++; return new Response(filmHtml(176276));}, bad = async () => {calls++; return new Response('', {status: 500});};
  const first = await collectFilmDetails({films: [film, {id: '2'}], fetchImpl: good, log: quiet, now});
  assert.equal(first['176276'].description, 'An epic retold.'); assert.equal(calls, 1);
  await collectFilmDetails({films: [film], previous: first, fetchImpl: good, log: quiet, now: now + 36e5}); assert.equal(calls, 1, 'not read again the same day');
  const later = await collectFilmDetails({films: [film], previous: first, fetchImpl: bad, log: quiet, now: now + 25 * 36e5});
  assert.equal(calls, 2); assert.equal(later['176276'].description, 'An epic retold.');
  assert.deepEqual(await collectFilmDetails({films: [], previous: first, fetchImpl: good, log: quiet, now}), {}, 'films that left are forgotten');
});
