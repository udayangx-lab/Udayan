import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filmsOn, rememberShows, showLabel, watchable} from '../lib/recent-shows.ts';

const now = Date.parse('2026-12-24T11:00:00Z'); // 4:30 pm in India
const show = (startsAt, extra = {}) => ({id: startsAt, startsAt, date: startsAt.slice(0, 10), time: '4:00 pm', language: 'Hindi', format: '2D', screen: 'SCREEN 1', districtUrl: '', ...extra});
const feed = (...sessions) => ({venues: {sheoraphuli: {movies: [{id: 'king', title: 'King', poster: 'k.jpg', languages: [], formats: [], releaseDate: '2026-12-24', sessions}]}}});

test('a show stays remembered after District stops listing it', () => {
  const first = rememberShows({}, feed(show('2026-12-24T10:30:00Z'), show('2026-12-24T14:45:00Z')), now - 36e5);
  const later = rememberShows(first, feed(show('2026-12-24T14:45:00Z')), now);
  assert.deepEqual(later.sheoraphuli[0].shows.map(item => item.at), ['2026-12-24T10:30:00Z', '2026-12-24T14:45:00Z']);
});
test('a cancelled show is forgotten, and the same show is never kept twice', () => {
  const first = rememberShows({}, feed(show('2026-12-24T14:45:00Z'), show('2026-12-24T17:45:00Z')), now);
  const later = rememberShows(first, feed(show('2026-12-24T17:45:00Z')), now);
  assert.deepEqual(later.sheoraphuli[0].shows.map(item => item.at), ['2026-12-24T17:45:00Z']);
});
test('a film that has left the listings is kept for two weeks, then dropped', () => {
  const first = rememberShows({}, feed(show('2026-12-24T10:30:00Z')), now), empty = {venues: {sheoraphuli: {movies: []}}};
  assert.equal(rememberShows(first, empty, now + 10 * 864e5).sheoraphuli.length, 1);
  assert.equal(rememberShows(first, empty, now + 16 * 864e5).sheoraphuli.length, 0);
});
test('only shows that have started can be rated', () => {
  const films = watchable(rememberShows({}, feed(show('2026-12-24T10:30:00Z'), show('2026-12-24T14:45:00Z')), now), now).sheoraphuli;
  assert.deepEqual(films[0].shows.map(item => item.at), ['2026-12-24T10:30:00Z']);
  assert.equal(showLabel(films[0].shows[0]), '4:00 pm · Hindi 2D · Screen 1');
});
test('a day with nothing remembered still offers the recent films', () => {
  const films = [{id: 'a', title: 'A', poster: '', shows: [{at: '', date: '2026-12-24', time: '', language: '', format: '', screen: ''}]}, {id: 'b', title: 'B', poster: '', shows: []}];
  assert.deepEqual(filmsOn(films, '2026-12-24').map(film => film.id), ['a']);
  assert.deepEqual(filmsOn(films, '2026-12-20').map(film => film.id), ['a', 'b']);
});
