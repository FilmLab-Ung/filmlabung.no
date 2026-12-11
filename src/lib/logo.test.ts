// Run with: npm test
// How big a logo is shown (logo.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logoSize, most } from './logo.ts';

test('every logo about the same area, none taller than 48 or wider than 158 pixels, whatever its percent', () => {
  assert.deepEqual(logoSize(3), { w: 110, h: 37 });
  assert.deepEqual(logoSize(3, 110), { w: 120, h: 40 });
  assert.deepEqual(logoSize(1), { w: 48, h: 48 }, 'a square: the height sets it');
  assert.deepEqual(logoSize(10), { w: 158, h: 16 }, 'a long one: the width does');
  assert.equal(logoSize(3, 150).w, 158);
});
test('dragging stops where the logo grows no more', () => {
  assert.equal(most(1), 150);
  assert.equal(most(3), 145);
  assert.deepEqual([logoSize(3, 145).w, logoSize(3, 143).w], [158, 157]);
  assert.equal(most(10), 79);
});
