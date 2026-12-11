// Om oss's film strips (filmstripe.ts): the face placed with two taps, and the five frames cut around it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crop, faceFrom, frames, placed } from './filmstripe.ts';

const UPRIGHT = { width: 800, height: 1000 };

test('two taps, between the eyes and on the chin, give the point midway and the distance', () => {
  assert.deepEqual(faceFrom(UPRIGHT, { x: 46, y: 34 }, { x: 48, y: 54 }), { x: 47, y: 44, d: 20.1 });
  // A head at an angle: as long as it is, counted in the photo's height
  assert.deepEqual(faceFrom({ width: 1000, height: 1000 }, { x: 40, y: 30 }, { x: 55, y: 50 }), { x: 47.5, y: 40, d: 25 });
});

test('the chin over the eyes, beside them, or on the same spot is no face', () => {
  for (const chin of [{ x: 46, y: 20 }, { x: 46, y: 35 }, { x: 90, y: 40 }]) assert.equal(faceFrom(UPRIGHT, { x: 46, y: 34 }, chin), null);
});

test('the portraits on the page: placed, and no frame shows past a photo\'s edge, wherever the face is', () => {
  const { team } = JSON.parse(readFileSync('src/data/om-oss.json', 'utf8'));
  for (const p of team) assert.ok(placed(p.face), p.name);
  assert.ok(!placed(undefined) && !placed({}) && !placed({ x: 1, y: 2 }));
  for (const size of [UPRIGHT, { width: 1600, height: 900 }, { width: 900, height: 900 }]) for (const x of [2, 50, 98]) for (const y of [5, 50, 95]) for (const d of [4, 20, 60]) {
    let before = 0;
    for (const k of [0, 1, 2]) {
      const [s, l, t] = crop(size, { x, y, d }, k).match(/-?[\d.]+(?=;|$)/g)!.map(Number), tall = s * 1.5 * size.height / size.width;
      assert.ok(s >= 1 && tall >= .995 && l <= 0 && t <= 0 && l + s >= .995 && t + tall >= .995, `${JSON.stringify({ size, x, y, d, k })}: ${s} ${l} ${t}`);
      assert.ok(s > before, 'each framing closer than the one before');
      before = s;
    }
  }
});

test('the lit framing is in the middle, the other two mirrored round it', () => {
  assert.deepEqual([frames('wide'), frames('medium'), frames('close'), frames(undefined)], [[2, 1, 0, 1, 2], [2, 0, 1, 0, 2], [1, 0, 2, 0, 1], [2, 1, 0, 1, 2]]);
});
