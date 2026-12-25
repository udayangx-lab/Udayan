import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newOwner, opensOwner, ownerKey, ownerVersion} from '../lib/server/owner-password.ts';
import {hashPassword} from '../lib/server/passwords.ts';

const server = 'first-server-password', chosen = 'my-own-password-1';
const changed = {...newOwner, passwordHash: hashPassword(chosen), replaces: hashPassword(server)};

test('until the owner chooses a password, the server password opens the account', () => {
  assert.ok(opensOwner(newOwner, server, server));
  assert.ok(!opensOwner(newOwner, 'something-else', server));
  assert.equal(ownerKey(newOwner, ''), null);
  assert.ok(!opensOwner(newOwner, '', ''));
});
test('a chosen password replaces the server password', () => {
  assert.ok(opensOwner(changed, chosen, server));
  assert.ok(!opensOwner(changed, server, server));
  assert.ok(opensOwner(changed, chosen, ''));
});
test('a new server password lets a locked-out owner back in, and the forgotten one stops working', () => {
  assert.ok(opensOwner(changed, 'second-server-password', 'second-server-password'));
  assert.ok(!opensOwner(changed, chosen, 'second-server-password'));
});
test('changing the password, or signing out other devices, ends older sessions', () => {
  const versions = [ownerVersion(newOwner, server), ownerVersion(changed, server), ownerVersion({...changed, version: 1}, server), ownerVersion(changed, 'second-server-password')];
  assert.equal(new Set(versions).size, 4);
  assert.ok(versions.every(version => /^p[\w-]{12}$/.test(version)));
  assert.equal(ownerVersion(newOwner, ''), null);
});
