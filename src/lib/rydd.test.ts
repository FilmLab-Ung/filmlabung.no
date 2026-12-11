// What Klipperommet tidies in Om oss's words as they are saved (rydd.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { form, type Config } from './regler.ts';
import { tidied } from './rydd.ts';

const om = form(parse(readFileSync('.pages.yml', 'utf8')) as Config, 'om-oss');

test('spaces and empty lines round the words go, and two spaces become one; line breaks inside a text stay', () => {
  const was = { mission: '  Vi gir  unge\tutstyr. \n\n\n\nHelt gratis.\n', vision: 'Som før.', team: [{ name: ' Kari  Nordmann ', text: 'Veileder.\n', email: '' }], board: [] };
  assert.deepEqual(tidied(was, om), { mission: 'Vi gir unge utstyr.\n\nHelt gratis.', vision: 'Som før.', team: [{ name: 'Kari Nordmann', text: 'Veileder.', email: '' }], board: [] });
});

test('" . " between a person\'s roles becomes " · ", and only there', () => {
  const { team, board } = tidied({ team: [{ role: 'Skuespiller . Kunstner . Veileder', text: 'Har . spilt' }], board: [{ role: 'Styreleder. Kasserer', name: 'A' }] }, om);
  assert.deepEqual(team, [{ role: 'Skuespiller · Kunstner · Veileder', text: 'Har . spilt' }]);
  assert.deepEqual(board, [{ role: 'Styreleder. Kasserer', name: 'A' }]);
});

test('what is not words stays as it is: photos, numbers, choices, and what is not filled in or not in the form', () => {
  const was = { photo: { image: '/src/assets/a  b.jpg', focus: { x: 57, y: 62 } }, team: [{ photo: ' x ', face: { x: 46.6 }, lit: 'wide' }], annet: ' ja ' };
  assert.deepEqual(tidied(was, om), was);
});

test('the fields come in the form\'s order, as the editing tool writes them; the live file already has it', () => {
  const { team } = tidied({ team: [{ lit: 'wide', name: 'A', face: { d: 3, x: 1, y: 2 }, annet: 1 }] }, om);
  assert.equal(JSON.stringify(team), '[{"name":"A","face":{"x":1,"y":2,"d":3},"lit":"wide","annet":1}]');
  const live = JSON.parse(readFileSync('src/data/om-oss.json', 'utf8')), keys = (o: unknown): unknown => o && typeof o === 'object' ? Object.entries(o).map(([k, v]) => [k, keys(v)]) : 0;
  assert.deepEqual(keys(tidied(live, om)), keys(live));
});

test('tidied twice is tidied once, and the live page only loses what is stray', () => {
  const live = JSON.parse(readFileSync('src/data/om-oss.json', 'utf8')), once = tidied(live, om);
  assert.deepEqual(tidied(once, om), once);
  const bare = (o: unknown) => JSON.stringify(o).replace(/\\n|\s|·|\./g, '');
  assert.equal(bare(once), bare(live));
});
