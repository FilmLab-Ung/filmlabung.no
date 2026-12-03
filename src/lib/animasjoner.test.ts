// Run with: npm test
// An animation's name (@keyframes) is shared by the whole site: Astro scopes a component's styles, not its animation names. Two
// components with the same name means one of them gets the other's animation (2026-12-03: Løpebånd stood still, playing
// Utstyrsliste's "tick"). So every name is used by one file only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? files(join(dir, e.name)) : /\.(astro|css)$/.test(e.name) ? [join(dir, e.name)] : []);

test('every animation name belongs to one file', () => {
  const owner = new Map<string, string>(), clashes: string[] = [];
  for (const file of files('src')) {
    for (const [, name] of readFileSync(file, 'utf8').matchAll(/@keyframes\s+([\w-]+)/g)) {
      const first = owner.get(name);
      if (first && first !== file) clashes.push(`${name}: ${first} and ${file}`);
      else owner.set(name, file);
    }
  }
  assert.ok(owner.size > 0, 'found no animations: has the folder moved?');
  assert.deepEqual(clashes, []);
});
