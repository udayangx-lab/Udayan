import {publicFeed, readListings} from '../listings';
import {districtAppLink} from '@/lib/district-link';
import {liveForMs} from '@/lib/listings';

/**
 * The website's own stored showtimes, shaped for the app. Booking links are made here, not in the app: if District
 * changes how its links work, fixing the website fixes every installed app without a store update.
 */
export async function appListings() {
  const feed = await readListings();
  if (!feed) return null;
  const full = await publicFeed(feed), now = Date.now();
  return {
    at: new Date(now).toISOString(),
    venues: Object.fromEntries(Object.entries(full.venues).map(([id, venue]) => [id, {
      updatedAt: venue.lastSuccessAt || null, live: Boolean(venue.lastSuccessAt && now - Date.parse(venue.lastSuccessAt) < liveForMs),
      movies: venue.movies.map(movie => ({
        id: movie.id, title: movie.title, poster: movie.poster, languages: movie.languages, formats: movie.formats, censor: movie.censor || '',
        duration: movie.duration || 0, genres: movie.genres || [], releaseDate: movie.releaseDate || '',
        shows: movie.sessions.filter(show => Date.parse(show.startsAt) > now).map(show => ({
          id: show.id, at: show.startsAt, date: show.date, time: show.time, language: show.language, format: show.format, screen: show.screen, label: show.label || '', price: show.price || 0,
          web: show.districtUrl, app: show.seat ? districtAppLink(show.districtUrl, show.startsAt) || '' : '',
        })),
      })).filter(movie => movie.shows.length),
    }])),
    soon: (full.upcoming || []).map(({id, title, poster, releaseDate, language, description, censor, duration, genres}) =>
      ({id, title, poster, releaseDate: releaseDate || '', language: language || '', description: description || '', censor: censor || '', duration: duration || 0, genres: genres || []})),
  };
}
