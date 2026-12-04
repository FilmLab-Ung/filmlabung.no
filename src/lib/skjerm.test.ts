// Run with: npm test
// A course page sized by the screen's height uses var(--skjerm, 100svh): the screen's own everywhere, except in Klipperommet's
// overview, which draws the whole page at once in one tall frame and sets --skjerm to a phone's screen (README, "Klipperommet"). A
// size written with svh or vh alone would grow with that frame and draw the part far too tall there. Two are meant to be so: the
// photo zoom, opened over a visitor's own screen; and the old browsers' fallback of Store bilder, which have no svh (the
// @supports that asks for svh is no size).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? files(join(dir, e.name)) : /\.(astro|css)$/.test(e.name) ? [join(dir, e.name)] : []);
const MEANT = ['src/components/course/parts/Photos.astro: 86svh', 'src/components/course/parts/photos/BigPhotos.astro: 82vh'];

test("the course page's sizes by the screen's height go through --skjerm", () => {
  const found = files('src/components/course').flatMap(file => [...readFileSync(file, 'utf8').replaceAll('var(--skjerm, 100svh)', '').replaceAll('@supports (height: 1svh)', '')
    .matchAll(/\b[\d.]+[sdl]?vh\b/g)].map(([size]) => `${file}: ${size}`));
  assert.ok(files('src/components/course').length > 20, 'found no course parts: has the folder moved?');
  assert.deepEqual(found, MEANT);
});
