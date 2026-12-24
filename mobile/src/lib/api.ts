import Constants from 'expo-constants';
import {Platform} from 'react-native';

export const siteUrl = (process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiUrl || 'https://udayancinema.com').replace(/\/+$/, '');
export const version = Constants.expoConfig?.version || '1.0.0';
/** Photos come as site paths ("/media/…") or full addresses. */
export const asset = (path: string) => !path ? '' : /^https?:/.test(path) ? path : siteUrl + encodeURI(path);

export type Cinema = {id: string; name: string; tagline: string; since: string; address: string; phone: string; parking: string; district: string; maps: string; image: string; coordinates: {latitude: number; longitude: number}};
export type Show = {id: string; at: string; date: string; time: string; language: string; format: string; screen: string; label: string; seatTypes?: string[]; seats?: {left: number; total: number} | null; web: string; app: string};
export type Film = {id: string; title: string; poster: string; languages: string[]; formats: string[]; censor: string; duration: number; genres: string[]; releaseDate: string; cover?: string; trailer?: string; ratings?: {by: string; score: number; of: number}[]; shows: Show[]};
export type FilmDetails = {description: string; directors: string[]; cast: {name: string; photo: string}[]; trailer?: string; cover?: string};
export type SoonFilm = {id: string; title: string; poster: string; releaseDate: string; language: string; description: string; censor: string; duration: number; genres: string[]};
export type Venue = {updatedAt: string | null; live: boolean; movies: Film[]};
export type Listings = {at: string; venues: Record<string, Venue>; details?: Record<string, FilmDetails>; soon: SoonFilm[]};
export type Photo = {id: string; src: string; alt: string};
export type Feature = {id: string; icon: string; label: string; title: string; text: string};
export type FormField = {name: string; label: string; type: 'text' | 'tel' | 'email' | 'textarea' | 'select' | 'cinema' | 'date' | 'number' | 'checkboxes' | 'rating' | 'file' | 'film' | 'showtime'; required: boolean; placeholder?: string; hint?: string; allCinemas?: string; min?: number; max?: number; options?: string[]};
export type FormSpec = {type: string; noun: string; submitLabel: string; successTitle: string; successMessage: string; fields: FormField[]};
export type Scene = 'projector' | 'ticket' | 'reminder' | 'cinemas';
export type Start = {
  settings: {
    intro: {enabled: boolean; slides: {scene: Scene; title: string; text: string}[]};
    home: {announcement: string; popup?: boolean; legacy?: {enabled: boolean; number: string; heading: string; text: string; english: string}; banner: {enabled: boolean; image: string; title: string; text: string; link: string}; sections: Record<'comingSoon' | 'experience' | 'cafe' | 'blog' | 'heritage', boolean>};
    accounts: {guests: boolean; signUp: boolean; resets: boolean};
    status: {maintenance: boolean; message: string; minVersion: string; androidUrl: string; iosUrl: string};
  };
  contactEmail: string; facebook: string; cinemas: Cinema[];
  experience: {image: string; features: Feature[]; heading: string; text: string; note: string};
  heritage: {year: string; heading: string; text: string};
  about: {image: string; heading: string; text: string; timeline: {id: string; year: string; title: string; text: string}[]};
  faq: {id: string; question: string; answer: string}[];
  cafe: {image: string; heading: string; text: string; photos: Photo[]}; gallery: Photo[];
  career: {image: string; heading: string; text: string}; advertising: {image: string; heading: string; text: string; formats: Feature[]};
  copy: Record<string, {title: string; heading: string; description: string}>; forms: FormSpec[];
};
export type SavedFilm = {id: string; title: string; poster: string; releaseDate?: string};
export type User = {id: number; name: string; email: string; avatar: string; cinema: string; saved: SavedFilm[]; since: string};
export type PostCard = {slug: string; title: string; excerpt: string; cover: string; category: string; at: string; minutes: number};
export type DocNode = {type: string; attrs?: Record<string, unknown>; content?: DocNode[]; marks?: {type: string; attrs?: Record<string, unknown>}[]; text?: string};
export type Post = PostCard & {author: string; body: DocNode; faq: {id: string; question: string; answer: string}[]; audio: {src: string; durationMs: number} | null};

/** An answer from the server that isn't a success. `field` names the form field to point at. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly field = '', readonly errors: Record<string, string> = {}) {super(message);}
}
let token = '';
export const setToken = (value: string) => {token = value;};
export const hasToken = () => Boolean(token);

/**
 * Sends a form with a file from a phone. Expo's fetch turns away the {uri} files React Native forms carry before anything
 * leaves the phone, so photos and CVs go by XMLHttpRequest, which reads them straight from storage.
 */
function upload(url: string, method: string, headers: Record<string, string>, body: FormData, timeout: number) {
  return new Promise<{ok: boolean; status: number; json: () => Promise<unknown>}>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, url); request.timeout = timeout;
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    request.onload = () => resolve({ok: request.status >= 200 && request.status < 300, status: request.status, json: async () => JSON.parse(request.responseText)});
    request.onerror = request.ontimeout = request.onabort = () => reject(new Error('upload'));
    request.send(body);
  });
}
type Options = {method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; timeout?: number};
export async function api<T>(path: string, {method = 'GET', body, timeout = 15000}: Options = {}): Promise<T> {
  const form = typeof FormData !== 'undefined' && body instanceof FormData;
  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), timeout);
  const url = `${siteUrl}/api/app/v1${path}`, headers = {Accept: 'application/json', 'X-App': `${Platform.OS}/${version}`, ...(body !== undefined && !form ? {'Content-Type': 'application/json'} : {}), ...(token ? {Authorization: `Bearer ${token}`} : {})};
  let response: Pick<Response, 'ok' | 'status'> & {json: () => Promise<any>}; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    response = form && Platform.OS !== 'web' ? await upload(url, method, headers as Record<string, string>, body as FormData, timeout)
      : await fetch(url, {method, signal: abort.signal, body: body === undefined ? undefined : form ? body as FormData : JSON.stringify(body), headers: headers as Record<string, string>});
  } catch {throw new ApiError('You seem to be offline. Check your connection and try again.', 0);} finally {clearTimeout(timer);}
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ApiError(data?.error || 'Something went wrong. Please try again.', response.status, data?.field, data?.errors);
  return data as T;
}
