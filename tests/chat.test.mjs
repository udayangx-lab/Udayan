import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {test} from 'node:test';

// The site's own files import each other without ".ts", which only the website's build understands.
registerHooks({resolve: (name, context, next) => next(/^\.\.?\//.test(name) && !/\.\w+$/.test(name) ? `${name}.ts` : name, context)});
const {agent} = await import('../lib/assistant/agent.ts'), {filmAnswer, unknownFilm} = await import('../lib/assistant/films.ts'), {understand} = await import('../lib/assistant/lang.ts');

// 24 December 2026, 9 am in India.
const now = Date.parse('2026-12-24T09:00:00+05:30');
const show = (title, start, language = 'Hindi', extra = {}) => ({title, start: `2026-12-${start}:00+05:30`, format: '2D', language, auditorium: 'AUDI 1', url: 'https://www.district.in/movies/seat-layout/x', poster: '', ...extra});
const venue = (id, name) => ({id, shortName: `Udayan ${name}`, city: name, lat: 22.8, lng: 88.2});
const data = {
  content: {}, stale: new Set(), venues: [venue('sheoraphuli', 'Sheoraphuli'), venue('tarakeswar', 'Tarakeswar')],
  movies: [{id: '1', title: 'King', poster: '', cinemaIds: ['tarakeswar'], language: 'Hindi', censor: 'UA16+', duration: 197, genres: ['Action'], releaseDate: '2026-12-24', trailer: 'https://www.youtube.com/watch?v=x', ratings: []}],
  upcoming: [{id: '2', title: 'Golmaal 5', poster: '', cinemaIds: [], language: 'Hindi', releaseDate: '2027-01-08'}, {id: '1', title: 'King', poster: '', cinemaIds: [], releaseDate: '2026-12-24'}],
  shows: new Map([['sheoraphuli', []], ['tarakeswar', [show('King', '24T13:05', 'Hindi', {seats: {left: 30, total: 100}}), show('King', '24T20:15'), show('King', '25T09:15')]]]),
  details: {1: {description: 'A story.', directors: ['Siddharth Anand'], cast: [{name: 'Shah Rukh Khan', photo: ''}, {name: 'Suhana Khan', photo: ''}], checkAfter: ''}},
};
const hints = {cinemaId: 'tarakeswar'}, fact = (question, prev = {}) => filmAnswer(question, prev, data, {app: true}, now)?.reply, ask = (question, prev = {}) => agent(question, prev, hints, data, now);

test('questions about a film are answered from its listing', () => {
  assert.match(fact('Who is in King?'), /Shah Rukh Khan and Suhana Khan/);
  assert.match(fact('How long is King?'), /3 hours 17 minutes/);
  assert.match(fact('Is King suitable for kids?'), /UA16\+.*under 16/);
  assert.match(fact('who is the director', {film: 'King'}), /Siddharth Anand/);
  assert.match(fact('when is Golmaal 5 releasing'), /8 January 2027/);
  assert.match(fact('reviews of King'), /don’t have critics’ scores/);
});
test('questions about shows are left to the booking agent', () => {
  for (const question of ['King tonight', 'What about King tomorrow?', 'Bengali movies', 'kids movies', 'book 2 tickets for King', 'is there parking']) assert.equal(filmAnswer(question, {}, data, {app: true}, now), null, question);
});
test('a language the film is not playing in is said plainly', () => {
  assert.match(ask('King in English').reply, /no English shows here; it’s playing in Hindi/);
  assert.equal(ask('King in Hindi').shows.length, 2);
});
test('first show, seats left and coming soon are exact', () => {
  assert.match(ask('first show tomorrow').reply, /King at 9:15 AM/);
  assert.match(ask('seats left for King today').reply, /1:05 PM: Filling fast/);
  assert.deepEqual(ask('what is coming soon').films.map(film => film.title), ['Golmaal 5']);
});
test('films Udayan does not have are named, and ordinary words are not taken for films', () => {
  assert.equal(unknownFilm('Pathaan showtimes', understand('Pathaan showtimes')), 'Pathaan');
  for (const question of ['late night shows', 'what is playing today', 'book tickets for tomorrow evening', 'is there parking']) assert.equal(unknownFilm(question, understand(question)), '', question);
});
