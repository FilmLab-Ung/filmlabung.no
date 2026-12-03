// Run with: npm test
// Lagre in Klipperommet (lagring.ts): what the server refuses before anything goes to GitHub, and what it saves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { lagre, type Saver } from './lagring.ts';
import type { Config } from './regler.ts';

const config: Config = parse(readFileSync('.pages.yml', 'utf8'));
const KURS = readFileSync('src/data/kurs.json', 'utf8'), BASE = 'b'.repeat(40);

// GitHub, played: what was saved, and the page as saved elsewhere if it says so
function github(outdated = false) {
  const saved: { file: string; text: string; base: string }[] = [];
  const saver: Saver = {
    save: async (file, text, base) => { saved.push({ file, text, base }); return outdated ? 'utdatert' : { version: 'c'.repeat(40), commit: 'd'.repeat(40) }; },
    read: async () => ({ text: '{}\n', version: 'e'.repeat(40) }),
  };
  return { saved, saver };
}
const edited = (change: (d: Record<string, any>) => void) => { const d = JSON.parse(KURS); change(d); return JSON.stringify(d); };

test('a good draft is saved, laid out as the editing tool lays out its files, in place of the version it began from', async () => {
  const { saved, saver } = github(), text = edited(d => { d.course.name = 'Sommerkurs 2027'; });
  const answer = await lagre({ side: 'kurset', text, base: BASE }, config, 'none', saver);
  assert.deepEqual(answer, { status: 200, body: { version: 'c'.repeat(40), commit: 'd'.repeat(40) } });
  assert.deepEqual(saved, [{ file: 'src/data/kurs.json', text: KURS.replace('"name": "Vinterkurs 2027"', '"name": "Sommerkurs 2027"'), base: BASE }]);
  const between = github();
  await lagre({ side: 'mellom-kursene', text: readFileSync('src/data/mellom-kursene.json', 'utf8'), base: BASE }, config, 'none', between.saver);
  assert.equal(between.saved[0].file, 'src/data/mellom-kursene.json');
});

test('an unknown page or file: refused, nothing saved', async () => {
  for (const side of ['katalog', 'alle-delene', '../.pages.yml', 'src/data/kurs.json', 'constructor', '__proto__', undefined, 3]) {
    const { saved, saver } = github();
    assert.equal((await lagre({ side, text: KURS, base: BASE }, config, 'none', saver)).status, 404, String(side));
    assert.deepEqual(saved, []);
  }
  for (const sent of [null, 'kurset', [], 42]) assert.equal((await lagre(sent, config, 'none', github().saver)).status, 404, String(sent));
});

test('anything else than a draft, or no version to replace: refused, nothing saved', async () => {
  const { saved, saver } = github();
  for (const sent of [{ side: 'kurset' }, { side: 'kurset', text: KURS }, { side: 'kurset', text: KURS, base: 'main' },
    { side: 'kurset', text: 'ikke json', base: BASE }, { side: 'kurset', text: '[1]', base: BASE }, { side: 'kurset', text: 'null', base: BASE },
    { side: 'kurset', text: ' '.repeat(200_001), base: BASE }]) {
    assert.equal((await lagre(sent, config, 'none', saver)).status, 400, JSON.stringify(sent)?.slice(0, 80));
  }
  assert.deepEqual(saved, []);
});

test('a value the form would refuse: refused, with where and why in Norwegian, nothing saved', async () => {
  const { saved, saver } = github();
  for (const change of [
    (d: any) => { d.course.name = 'x'.repeat(200); },             // past its limit
    (d: any) => { d.look.colour = 'pink'; },                     // a choice the form doesn't offer
    (d: any) => { d.sections.push({ _block: 'virus' }); },       // a kind of part the form doesn't have
    (d: any) => { d.secret = 'x'; },                             // a field the form doesn't know
    (d: any) => { d.course.seats = 'mange'; },                   // a number that isn't
  ]) {
    const answer = await lagre({ side: 'kurset', text: edited(change), base: BASE }, config, 'none', saver);
    assert.equal(answer.status, 422, change.toString());
    assert.match(answer.body.melding!, /^Ikke lagret: ett felt må rettes først\.$/);
    assert.ok((answer.body.feil as { no: string }[])[0].no);
  }
  assert.deepEqual(saved, []);
});

test('a page /kurs/ shows must be one that can be shown; on its hidden page alone the mistakes are only listed', async () => {
  const text = edited(d => { d.course.end = '2020-01-01'; });   // the form can't see this one; the build can
  const shown = github();
  const answer = await lagre({ side: 'kurset', text, base: BASE }, config, 'course', shown.saver);
  assert.equal(answer.status, 422);
  assert.match(answer.body.melding!, /vises på filmlabung\.no\/kurs\/.*siste dag er før første dag/);
  assert.deepEqual(shown.saved, []);
  const hidden = github();
  assert.equal((await lagre({ side: 'kurset', text, base: BASE }, config, 'between', hidden.saver)).status, 200, 'not shown: saved');
});

test('saved elsewhere since: refused by GitHub, and the room is handed the page as saved now', async () => {
  const { saver } = github(true);
  const answer = await lagre({ side: 'kurset', text: KURS, base: BASE }, config, 'none', saver);
  assert.equal(answer.status, 409);
  assert.deepEqual([answer.body.text, answer.body.version], ['{}\n', 'e'.repeat(40)]);
  assert.match(answer.body.melding!, /lagret et annet sted/);
});
