// Run with: npm test
// The guide (module E7b; veiledning.md) names the room's buttons and fields in bold, by their words, so she can find them. Each such
// word must be one the room shows: if a button is renamed, this fails until the guide says its new name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const dir = 'src/components/klipperommet';
const room = [...readdirSync(dir).filter(f => /\.ts$/.test(f) && !f.endsWith('.test.ts')).map(f => `${dir}/${f}`),
  'src/pages/klipperommet/index.astro', '.pages.yml'].map(f => readFileSync(f, 'utf8')).join('\n');

test("every word the guide puts in bold is one the room shows", () => {
  const named = [...readFileSync(`${dir}/veiledning.md`, 'utf8').matchAll(/\*\*(.+?)\*\*/g)].map(([, words]) => words);
  assert.ok(named.length > 15, 'found hardly any words in bold: has the guide moved?');
  assert.deepEqual(named.filter(words => !room.includes(words)), []);
});
