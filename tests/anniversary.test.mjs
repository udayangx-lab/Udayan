import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {anniversaryAhead, anniversaryState, defaultAnniversary, fromIndiaInput, packPreview, previewPlan, readPreview, samePlan, testerPlan, toIndiaInput} from '../lib/anniversary.ts';
import {anniversaryState as appState, drift} from '../mobile/src/lib/anniversary.ts';

const at = text => Date.parse(text), state = (changes, now) => anniversaryState({...defaultAnniversary, ...changes}, now);
test('the theme covers 27 December and the week after it in India, to the second', () => {
  assert.deepEqual(state({}, at('2026-12-26T23:59:59.999+05:30')), {on: false, stage: 'before', next: at('2026-12-27T00:00:00+05:30')});
  assert.deepEqual(state({}, at('2026-12-27T00:00:00+05:30')), {on: true, stage: 'live', next: at('2027-01-04T00:00:00+05:30')});
  assert.equal(state({}, at('2027-01-03T23:59:59.999+05:30')).on, true);
  assert.deepEqual(state({}, at('2027-01-04T00:00:00+05:30')), {on: false, stage: 'after', next: null});
  // Midnight in India is 18:30 the evening before in universal time, which is what the server's clock counts in.
  assert.equal(state({}, at('2026-12-26T18:29:59Z')).on, false); assert.equal(state({}, at('2026-12-26T18:30:00Z')).on, true);
});
test('the switch beats the schedule', () => {
  const during = at('2026-12-27T12:00:00+05:30'), before = at('2026-12-25T12:00:00+05:30'), after = at('2027-01-05T12:00:00+05:30');
  assert.equal(state({mode: 'off'}, during).on, false);
  for (const now of [before, during, after]) assert.deepEqual(state({mode: 'on'}, now), {on: true, stage: 'always', next: null});
});
test('a broken schedule never shows the theme', () => {
  for (const changes of [{startsAt: ''}, {endsAt: 'tomorrow'}, {startsAt: defaultAnniversary.endsAt, endsAt: defaultAnniversary.startsAt}, {endsAt: defaultAnniversary.startsAt}])
    assert.equal(state(changes, at('2026-12-27T12:00:00+05:30')).on, false);
});
test('pages leave the anniversary out once it is over or switched off', () => {
  assert.equal(anniversaryAhead(defaultAnniversary, at('2026-12-25T12:00:00+05:30')), true);
  assert.equal(anniversaryAhead(defaultAnniversary, at('2027-01-04T00:00:00+05:30')), false);
  assert.equal(anniversaryAhead({...defaultAnniversary, mode: 'off'}, at('2026-12-27T12:00:00+05:30')), false);
});
test('date fields always mean the clock in India', () => {
  assert.equal(toIndiaInput(defaultAnniversary.startsAt), '2026-12-27T00:00');
  assert.equal(at(fromIndiaInput('2026-12-27T00:00')), at(defaultAnniversary.startsAt));
  assert.equal(toIndiaInput('2026-12-26T18:30:00Z'), '2026-12-27T00:00');
  for (const wrong of ['', '2026-12-27', '2026-02-31T10:00', '2026-12-27T25:00', '27/12/2026 00:00']) assert.equal(fromIndiaInput(wrong), '', wrong);
});
test('a private preview survives the trip through its cookie, and nothing else does', () => {
  const look = {kind: 'look', id: 'abc123def', startsAt: '', endsAt: ''}, run = {kind: 'rehearsal', id: 'abc123def', startsAt: '2026-12-25T10:00:20.000Z', endsAt: '2026-12-25T10:01:50.000Z'};
  assert.deepEqual(readPreview(packPreview(look)), look); assert.deepEqual(readPreview(packPreview(run)), run);
  assert.equal(anniversaryState(previewPlan(look), 0).on, true);
  assert.deepEqual([at(run.startsAt) - 1, at(run.startsAt), at(run.endsAt)].map(now => anniversaryState(previewPlan(run), now).on), [false, true, false]);
  for (const wrong of [undefined, '', 'on', 'look.', 'look.ABC<script>', 'rehearsal.abc123.1.2', 'look.abc123;x']) assert.equal(readPreview(wrong), null, String(wrong));
});
test('plans compare by what they say', () => {
  assert.ok(samePlan(defaultAnniversary, {...defaultAnniversary, words: {}})); assert.ok(!samePlan(defaultAnniversary, {...defaultAnniversary, mode: 'on'}));
});
test('a test account sees the theme early, rehearses the clock, and joins everyone on the day', () => {
  const quiet = at('2026-12-25T12:00:00+05:30'), trial = {startsAt: '2026-12-25T06:32:00.000Z', endsAt: '2026-12-25T06:35:00.000Z'}, on = (changes, now) => {const own = testerPlan({...defaultAnniversary, ...changes}, now); return anniversaryState(own, now).on;};
  assert.equal(on({}, quiet), true); assert.equal(on({mode: 'off'}, quiet), true);
  assert.deepEqual([at(trial.startsAt) - 1, at(trial.startsAt), at(trial.endsAt) - 1, at(trial.endsAt), quiet + 36e5].map(now => on({trial}, now)), [false, true, true, false, false]);
  const day = at('2026-12-27T00:00:00+05:30');
  for (const changes of [{}, {trial}]) assert.ok(samePlan(testerPlan({...defaultAnniversary, ...changes}, day), defaultAnniversary));
});
test('the app keeps the same time and draws the same emblem as the website', () => {
  const moments = ['2026-12-26T23:59:59.999+05:30', '2026-12-27T00:00:00+05:30', '2026-12-27T12:00:00+05:30', '2027-01-03T23:59:59.999+05:30', '2027-01-04T00:00:00+05:30', '2027-06-01T00:00:00+05:30'].map(at);
  for (const mode of ['schedule', 'on', 'off']) for (const now of moments) for (const changes of [{}, {startsAt: ''}, {endsAt: defaultAnniversary.startsAt}]) {
    const plan = {...defaultAnniversary, mode, ...changes}, {on, next} = anniversaryState(plan, now);
    assert.deepEqual(appState(plan, now), {on, next});
  }
  const site = readFileSync(new URL('../lib/anniversary-art.ts', import.meta.url), 'utf8'), app = readFileSync(new URL('../mobile/src/art/eighty.tsx', import.meta.url), 'utf8');
  for (const name of ['eight', 'zero', 'years', 'drape', 'folds']) {const line = text => new RegExp(`const ${name} = '([^']+)'`).exec(text)?.[1]; assert.ok(line(site)); assert.equal(line(app), line(site), name);}
});
test('the app corrects a wrong clock, but not the time an answer takes', () => {
  assert.equal(drift(1e12 + 4000, 1e12), 0); assert.equal(drift(1e12 - 7000, 1e12), 0);
  assert.equal(drift(1e12 + 6e5, 1e12), 6e5); assert.equal(drift(1e12 - 864e5, 1e12), -864e5);
});
