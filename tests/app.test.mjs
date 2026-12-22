import assert from 'node:assert/strict';
import test from 'node:test';
import {defaultAppSettings, homeSections, introScenes, isAppLink, versionPattern} from '../lib/app-settings.ts';

test('app banners and notifications only lead to app screens or secure web addresses', () => {
  for (const link of ['', '/movies', '/movies?tab=soon', '/film/176735', '/blog/king-movie-cast', 'https://udayancinema.com/gallery']) assert.ok(isAppLink(link), link);
  for (const link of ['javascript:alert(1)', 'http://example.com/page', '/admin', '//evil.example', 'https://a.b/"><script>', '/film/../../admin']) assert.ok(!isAppLink(link), link);
});
test('default app settings are complete', () => {
  assert.ok(defaultAppSettings.intro.slides.every(slide => introScenes.includes(slide.scene) && slide.title && slide.text));
  assert.deepEqual(Object.keys(defaultAppSettings.home.sections), [...homeSections]);
  assert.ok(versionPattern.test(defaultAppSettings.status.minVersion));
  assert.equal(defaultAppSettings.accounts.guests, true, 'the app works without an account');
});
