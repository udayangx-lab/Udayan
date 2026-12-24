import {defaultContent, type SiteContent} from '../data';
import {isLive, type FilmDetails, type ListingsFeed} from '../listings';
import {readContent} from '../server/content';
import {publicFeed, readFilmDetails, readListings} from '../server/listings';
import {swr} from './cache';

export type Venue = {id: string; shortName: string; city: string; lat: number; lng: number};
export type Screening = {title: string; start: string; format: string; language: string; auditorium: string; price?: number; seats?: {left: number; total: number}; url: string; poster: string};
export type Movie = {id?: string; description?: string; duration?: number; trailer?: string; ratings?: {by: string; score: number; of: number}[]; title: string; poster: string; cinemaIds: string[]; genres?: string[]; censor?: string; language?: string; releaseDate?: string; advance?: boolean};
// `stale` holds the cinemas whose last successful District sync is older than 35 minutes: their saved shows are still used, with a note.
export type AssistantData = {content: SiteContent; venues: Venue[]; movies: Movie[]; upcoming: Movie[]; shows: Map<string, Screening[]>; stale: Set<string>; /** Story, cast and director by film ID. */ details: Record<string, FilmDetails>};

function assemble(content: SiteContent, feed?: ListingsFeed, details: Record<string, FilmDetails> = {}): AssistantData {
  const venues = content.cinemas.map(c => ({id:c.id, shortName:'Udayan '+c.name, city:c.name, lat:c.coordinates.latitude, lng:c.coordinates.longitude}));
  const movies = new Map<string, Movie>();
  const shows = new Map<string, Screening[]>();
  const stale = new Set<string>();
  for (const cinema of venues) {
    const venue = feed?.venues[cinema.id];
    const events: Screening[] = [];
    if (venue && !isLive(venue, Date.now())) stale.add(cinema.id);
    if (venue) {
      for (const film of venue.movies) {
        const sessions = film.sessions.filter(s => Date.parse(s.startsAt)>Date.now());
        if (!sessions.length) continue;
        const movie = movies.get(film.id) || {id:film.id, duration:film.duration, trailer:film.trailer, ratings:film.ratings, title:film.title, poster:film.poster, genres:film.genres, censor:film.censor, releaseDate:film.releaseDate, language:film.languages.join(', '), cinemaIds:[]};
        movie.cinemaIds.push(cinema.id);
        // The cinemas can play a film in different languages, so its languages are those of every show.
        movie.language = [...new Set([...(movie.language ? movie.language.split(', ') : []), ...film.languages, ...sessions.map(s => s.language)].filter(Boolean))].join(', ');
        movies.set(film.id,movie);
        for (const s of sessions) events.push({title:movie.title, start:s.startsAt, format:s.format, language:s.language, auditorium:s.screen, price:s.price, seats:s.seatsTotal?{left:s.seatsLeft||0,total:s.seatsTotal}:undefined, url:s.districtUrl, poster:movie.poster});
      }
    }
    shows.set(cinema.id,events);
  }
  return {content,venues,shows,stale,details,movies:[...movies.values()],upcoming:(feed?.upcoming || content.upcoming).map(m=>({...m,cinemaIds:[]}))};
}

async function load() {
  const [content, raw, details] = await Promise.all([readContent(),readListings(),readFilmDetails()]);
  const feed = await publicFeed(raw || {version:2, refreshIntervalMinutes:30, lastAttemptAt:'', venues:{}});
  return assemble(content,feed,details);
}

export const assistantData = () => swr('assistant',60000,load,{waitMs:1500,fallback:()=>assemble(defaultContent)});
