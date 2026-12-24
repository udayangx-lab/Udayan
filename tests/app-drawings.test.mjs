import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = new URL('../mobile/src', import.meta.url).pathname;
const files = readdirSync(decodeURI(root), {recursive: true}).filter(name => name.endsWith('.tsx')).map(name => join(decodeURI(root), name));

test('gradients in the app give positions that phones can read', () => {
  // Browsers accept offset=".5". The app's drawing library reads it as 0, so shading vanishes on phones only.
  const wrong = files.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/offset="[+-]?\.\d+%?"/g)].map(found => `${file.split('/mobile/')[1]}: ${found[0]}`));
  assert.ok(files.length > 30);
  assert.deepEqual(wrong, []);
});
