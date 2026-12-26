import assert from 'node:assert/strict';
import test from 'node:test';
import {currentYears, since} from '../lib/since.ts';

test('the first cinema has been entertaining since 1946; a later one says when it opened', () => {
  assert.equal(since('1946'), 'Entertaining since 1946');
  assert.equal(since('2025'), 'Since 2025');
  assert.equal(currentYears('UDAYAN TURNS 80 TODAY. THANK YOU, HOOGHLY.'), 'UDAYAN TURNS 80. THANK YOU, HOOGHLY.');
});
test('earlier standard wording is brought up to date, and the cinema\u2019s own words are left alone', () => {
  const saved = {announcement: 'ENTERTAINING GENERATIONS. SINCE 1946 – 2026.', footer: {tagline: 'Great stories. Shared memories.\r\nYour cinema, since 1946.'}, list: ['Since 1946', 'Our own line since 1946!'], email: 'Warm regards,\nUdayan Cinema\nEntertaining since 1946 – 2026', count: 2, off: null};
  assert.deepEqual(currentYears(saved), {announcement: 'ENTERTAINING SINCE 1946', footer: {tagline: 'Great stories. Shared memories.\nEntertaining since 1946.'}, list: ['Entertaining since 1946', 'Our own line since 1946!'], email: 'Warm regards,\nUdayan Cinema\nEntertaining since 1946', count: 2, off: null});
});
