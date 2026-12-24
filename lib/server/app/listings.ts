import {publicFeed, readFilmDetails, readListings} from '../listings';
import {districtAppLink} from '@/lib/district-link';
import {liveForMs, plainStory} from '@/lib/listings';

/**
 * The website's own stored showtimes, shaped for the app. Booking links are made here, not in the app: if District
 * changes how its links work, fixing the website fixes every installed app without a store update.
 * Ticket prices are left out on purpose: they change from show to show, so people see them on District, where they are final.
 */
export async function appListings() {
  const feed = await readListings();
  if (!feed) return null;
  const [full, details] = await Promise.all([publicFeed(feed), readFilmDetails()]), now = Date.now();
  const listed = new Set([...Object.values(full.venues).flatMap(venue => venue.movies.map(movie => movie.id)), ...(full.upcoming || []).map(film => film.id)]);
  return {
    at: new Date(now).toISOString(),
    venues: Object.fromEntries(Object.entries(full.venues).map(([id, venue]) => [id, {
      updatedAt: venue.lastSuccessAt || null, live: Boolean(venue.lastSuccessAt && now - Date.parse(venue.lastSuccessAt) < liveForMs),
      movies: venue.movies.map(movie => ({
        id: movie.id, title: movie.title, poster: movie.poster, languages: movie.languages, formats: movie.formats, censor: movie.censor || '',
        duration: movie.duration || 0, genres: movie.genres || [], releaseDate: movie.releaseDate || '', cover: movie.cover || '', trailer: movie.trailer || '', ratings: movie.ratings || [],
        shows: movie.sessions.filter(show => Date.parse(show.startsAt) > now).map(show => ({
          id: show.id, at: show.startsAt, date: show.date, time: show.time, language: show.language, format: show.format, screen: show.screen, label: show.label || '', seatTypes: (show.classes || []).map(item => item.name), seats: show.seatsTotal ? {left: show.seatsLeft || 0, total: show.seatsTotal} : null,
          web: show.districtUrl, app: show.seat ? districtAppLink(show.districtUrl, show.startsAt) || '' : '',
        })),
      })).filter(movie => movie.shows.length),
    }])),
    details: Object.fromEntries(Object.entries(details).filter(([id]) => listed.has(id)).map(([id, {description, directors, cast, trailer, cover}]) => [id, {description: plainStory(description), directors, cast, trailer: trailer || '', cover: cover || ''}])),
    soon: (full.upcoming || []).map(({id, title, poster, releaseDate, language, description, censor, duration, genres}) =>
      ({id, title, poster, releaseDate: releaseDate || '', language: language || '', description: plainStory(description), censor: censor || '', duration: duration || 0, genres: genres || []})),
  };
}
