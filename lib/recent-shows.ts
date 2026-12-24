// Shows that have already started, kept for two weeks so patron feedback can name the exact one. District only lists what is still to come.
// Keep this module free of runtime imports so Node's test runner can load it directly.
import type {LiveListings} from './listings';

export type PastShow = {at: string; date: string; time: string; language: string; format: string; screen: string};
export type PastFilm = {id: string; title: string; poster: string; releaseDate?: string; shows: PastShow[]};
/** Films by cinema, each with its shows, oldest first. */
export type RecentShows = Record<string, PastFilm[]>;

export const keptDays = 15;
const day = 864e5, hour = 36e5;
const keyOf = (show: PastShow) => [show.at, show.screen, show.language, show.format].join('|');

/**
 * The shows remembered so far plus those in the latest listings. A show that is still to come is taken only from the
 * listings, so one that is cancelled is forgotten; District stops listing a show shortly before it starts, so those stay.
 */
export function rememberShows(before: RecentShows, feed: Pick<LiveListings, 'venues'>, now = Date.now()): RecentShows {
  const result: RecentShows = {};
  for (const cinema of new Set([...Object.keys(before), ...Object.keys(feed.venues)])) {
    const films = new Map<string, PastFilm>(), seen = new Map<string, Set<string>>();
    const put = (film: Omit<PastFilm, 'shows'>, shows: PastShow[]) => {
      const kept = films.get(film.id) || {...film, shows: []}, keys = seen.get(film.id) || new Set<string>();
      for (const show of shows) {const key = keyOf(show); if (!keys.has(key)) {keys.add(key); kept.shows.push(show);}}
      films.set(film.id, {...kept, ...film, shows: kept.shows}); seen.set(film.id, keys);
    };
    for (const film of before[cinema] || []) {
      const {shows, ...about} = film, stay = shows.filter(show => {const at = Date.parse(show.at); return at > now - keptDays * day && at < now + .75 * hour;});
      if (stay.length) put(about, stay);
    }
    for (const movie of feed.venues[cinema]?.movies || []) {
      const near = movie.sessions.filter(show => {const at = Date.parse(show.startsAt); return at > now - keptDays * day && at < now + 36 * hour;});
      put({id: movie.id, title: movie.title, poster: movie.poster, releaseDate: movie.releaseDate || ''},
        near.map(({startsAt, date, time, language, format, screen}) => ({at: startsAt, date, time, language, format, screen})));
    }
    result[cinema] = [...films.values()].map(film => ({...film, shows: film.shows.sort((a, b) => a.at.localeCompare(b.at))}));
  }
  return result;
}

/** What someone could have watched by now: shows that have started, and films already out, busiest first. */
export function watchable(recent: RecentShows, now = Date.now()): RecentShows {
  const today = new Date(now + 5.5 * hour).toISOString().slice(0, 10);
  return Object.fromEntries(Object.entries(recent).map(([cinema, films]) => [cinema, films
    .map(film => ({...film, shows: film.shows.filter(show => Date.parse(show.at) <= now)}))
    .filter(film => film.shows.length || (film.releaseDate && film.releaseDate <= today))
    .sort((a, b) => b.shows.length - a.shows.length || a.title.localeCompare(b.title))]));
}

/** The films to choose from for a visit. When nothing is remembered for that day, every recent film at the cinema. */
export function filmsOn(films: PastFilm[], date: string): PastFilm[] {
  const that = date ? films.map(film => ({...film, shows: film.shows.filter(show => show.date === date)})).filter(film => film.shows.length) : [];
  return that.length ? that : films;
}
export const otherFilm = 'Another film';
/** Offered when the exact show times of that day aren't known. */
export const partsOfDay = ['Morning show', 'Afternoon show', 'Evening show', 'Night show'];
export const showLabel = (show: PastShow) => [show.time, [show.language, show.format].filter(Boolean).join(' '), show.screen.toLowerCase().replace(/^./, letter => letter.toUpperCase())].filter(Boolean).join(' · ');
