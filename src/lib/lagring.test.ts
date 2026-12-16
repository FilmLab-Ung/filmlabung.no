// Run with: npm test
// Lagre and Publiser in Klipperommet (lagring.ts): what the server refuses before anything goes to GitHub, and what it saves where:
// the page, or its draft of its own (module E10).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { lagre, opened, SIDES, type Saver } from './lagring.ts';
import type { Change } from './github.ts';
import { form, type Config } from './regler.ts';

const config: Config = parse(readFileSync('.pages.yml', 'utf8'));
// The practice pages, not the live content files a real edit changes (checks/pages.ts, PRACTICE)
const KURS = readFileSync('checks/ovingssider/kurs.json', 'utf8'), BASE = 'b'.repeat(40), DRAFT = 'f'.repeat(40);
const WHO = { name: 'Bilge', at: '2027-01-09T13:03:00.000Z' };

// GitHub, played: what was saved, and the page and its draft as saved elsewhere if it says so
function github(outdated = false, draft: string | null = null) {
  const saved: { changes: Change[]; said: string }[] = [];
  const saver: Saver = {
    commit: async (changes, said) => {
      saved.push({ changes, said });
      return outdated ? 'utdatert' : { commit: 'd'.repeat(40), versions: Object.fromEntries(changes.filter(c => typeof c.text === 'string').map(c => [c.file, 'c'.repeat(40)])) };
    },
    read: async file => file.includes('/utkast/') ? draft === null ? null : { text: draft, version: DRAFT } : { text: '{}\n', version: 'e'.repeat(40) },
  };
  return { saved, saver };
}
const edited = (change: (d: Record<string, any>) => void) => { const d = JSON.parse(KURS); change(d); return JSON.stringify(d); };

test('every page the room saves can only be read in the editing tool, and is open in the room; the course switch, not in the room, stays open', () => {
  for (const { form: name } of Object.values(SIDES)) {
    const entry: Config['content'][number] & { actions?: unknown[] } = config.content.find(e => e.name === name)!;
    assert.deepEqual(entry.fields!.filter(f => f.readonly !== true).map(f => f.name), [], `${name}: a field the tool would let her change`);
    assert.equal(entry.actions, undefined, `${name}: a button in the tool that changes the page past the room`);
    assert.deepEqual(form(config, name).fields!.filter(f => f.readonly).map(f => f.name), [], `${name}: a field closed in the room`);
  }
  assert.ok(config.content.find(e => e.name === 'kurssiden')!.fields!.every(f => !f.readonly), 'the switch for /kurs/');
  // Deeper down the mark still holds in the room: a film's file name is changed by nobody, so no film is added or taken away there
  const films = form(config, 'hjem').fields!.find(f => f.name === 'films')!;
  assert.deepEqual(films.fields!.filter(f => f.readonly).map(f => f.name), ['slug']);
});

test('a good draft is saved to the page, laid out as the editing tool lays out its files, in place of the version it began from', async () => {
  const { saved, saver } = github(), text = edited(d => { d.course.name = 'Sommerkurs 2027'; });
  const answer = await lagre({ side: 'kurset', text, base: BASE, utkast: '', til: 'siden' }, config, 'none', saver, WHO);
  assert.deepEqual(answer, { status: 200, body: { commit: 'd'.repeat(40), version: 'c'.repeat(40) } });
  assert.deepEqual(saved, [{ said: 'Lagret', changes: [
    { file: 'src/data/kurs.json', version: BASE, text: KURS.replace('"name": "Vinterkurs 2027"', '"name": "Sommerkurs 2027"') },
    { file: 'src/data/utkast/kurs.json', version: '', text: null },   // and there must be no draft, or it is said
  ] }]);
  const between = github();
  await lagre({ side: 'mellom-kursene', text: readFileSync('checks/ovingssider/mellom-kursene.json', 'utf8'), base: BASE }, config, 'none', between.saver, WHO);
  assert.deepEqual(between.saved[0].changes.map(c => c.file), ['src/data/mellom-kursene.json', 'src/data/utkast/mellom-kursene.json']);
});

test('a room from before E10, which says nothing of drafts, saves the page as it did', async () => {
  const { saved, saver } = github();
  assert.equal((await lagre({ side: 'kurset', text: KURS, base: BASE }, config, 'none', saver, WHO)).status, 200);
  assert.deepEqual(saved[0].changes.map(({ file, version }) => [file, version]), [['src/data/kurs.json', BASE], ['src/data/utkast/kurs.json', '']]);
});

test('to the draft: a file of its own, with the version of the page it began from, who saved it and when; the page itself only held to its version', async () => {
  const { saved, saver } = github(), text = edited(d => { d.course.lead = 'Bli med'; });
  const answer = await lagre({ side: 'kurset', text, base: BASE, utkast: '', til: 'utkast' }, config, 'course', saver, WHO);
  assert.deepEqual(answer, { status: 200, body: { commit: 'd'.repeat(40), version: 'c'.repeat(40), base: BASE, by: 'Bilge', saved: WHO.at } });
  const [{ said, changes: [page, draft] }] = saved;
  assert.equal(said, 'Lagret som utkast');
  assert.deepEqual(page, { file: 'src/data/kurs.json', version: BASE });
  assert.deepEqual([draft.file, draft.version], ['src/data/utkast/kurs.json', '']);
  assert.equal(draft.text, `${JSON.stringify({ base: BASE, by: 'Bilge', saved: WHO.at, page: JSON.parse(text) }, null, 2)}\n`);
  // As the room is handed it again: the page laid out as its content file, its version, and the rest
  assert.deepEqual(opened({ text: draft.text!, version: DRAFT }), { text: `${JSON.stringify(JSON.parse(text), null, 2)}\n`, version: DRAFT, base: BASE, by: 'Bilge', saved: WHO.at });
  // A draft saved before: replaced, at its version
  const again = github();
  await lagre({ side: 'kurset', text, base: BASE, utkast: DRAFT, til: 'utkast' }, config, 'course', again.saver, WHO);
  assert.equal(again.saved[0].changes[1].version, DRAFT);
});

test('published: the page /kurs/ shows written from the draft, and the draft taken away with it', async () => {
  const { saved, saver } = github(), text = edited(d => { d.course.lead = 'Bli med'; });
  assert.equal((await lagre({ side: 'kurset', text, base: BASE, utkast: DRAFT, til: 'siden' }, config, 'course', saver, WHO)).status, 200);
  assert.equal(saved[0].said, 'Publisert');
  assert.deepEqual(saved[0].changes.map(({ file, version, text: t }) => [file, version, t === null ? null : typeof t]),
    [['src/data/kurs.json', BASE, 'string'], ['src/data/utkast/kurs.json', DRAFT, null]]);
});

test('an unknown page or file: refused, nothing saved', async () => {
  for (const side of ['katalog', 'alle-delene', '../.pages.yml', 'src/data/kurs.json', 'constructor', '__proto__', undefined, 3]) {
    const { saved, saver } = github();
    assert.equal((await lagre({ side, text: KURS, base: BASE }, config, 'none', saver, WHO)).status, 404, String(side));
    assert.deepEqual(saved, []);
  }
  for (const sent of [null, 'kurset', [], 42]) assert.equal((await lagre(sent, config, 'none', github().saver, WHO)).status, 404, String(sent));
});

test('anything else than a draft, or no version to replace: refused, nothing saved', async () => {
  const { saved, saver } = github();
  for (const sent of [{ side: 'kurset' }, { side: 'kurset', text: KURS }, { side: 'kurset', text: KURS, base: 'main' },
    { side: 'kurset', text: 'ikke json', base: BASE }, { side: 'kurset', text: '[1]', base: BASE }, { side: 'kurset', text: 'null', base: BASE },
    { side: 'kurset', text: ' '.repeat(200_001), base: BASE }, { side: 'kurset', text: KURS, base: BASE, utkast: 'main' },
    { side: 'kurset', text: KURS, base: BASE, utkast: 3 }, { side: 'kurset', text: KURS, base: BASE, til: 'live' }]) {
    assert.equal((await lagre(sent, config, 'none', saver, WHO)).status, 400, JSON.stringify(sent)?.slice(0, 80));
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
    const answer = await lagre({ side: 'kurset', text: edited(change), base: BASE }, config, 'none', saver, WHO);
    assert.equal(answer.status, 422, change.toString());
    assert.match(answer.body.melding!, /^Ikke lagret: ett felt må rettes først\.$/);
    assert.ok((answer.body.feil as { no: string }[])[0].no);
  }
  assert.deepEqual(saved, []);
});

test('a page /kurs/ shows must be one that can be shown; on its hidden page alone the mistakes are only listed', async () => {
  const text = edited(d => { d.course.end = '2020-01-01'; });   // the form can't see this one; the build can
  const shown = github();
  const answer = await lagre({ side: 'kurset', text, base: BASE }, config, 'course', shown.saver, WHO);
  assert.equal(answer.status, 422);
  assert.match(answer.body.melding!, /vises på filmlabung\.no\/kurs\/.*siste dag er før første dag/);
  assert.deepEqual(shown.saved, []);
  const hidden = github();
  assert.equal((await lagre({ side: 'kurset', text, base: BASE }, config, 'between', hidden.saver, WHO)).status, 200, 'not shown: saved');
  const draft = github();
  assert.equal((await lagre({ side: 'kurset', text, base: BASE, til: 'utkast' }, config, 'course', draft.saver, WHO)).status, 200, 'a draft: saved');
});

// A save of hers the checks stopped is set aside: main is at the version before it again, or not yet. The stand-in's page is at e…, its
// draft, if it has one, at DRAFT
test('a save after one that was stopped replaces whichever version of hers main has now; one she has not seen is never replaced', async () => {
  const NOW = 'e'.repeat(40), OTHER = 'a'.repeat(40), file = `${JSON.stringify({ base: NOW, by: 'Bilge', saved: WHO.at, page: {} })}\n`;
  const held = async (sent: object, draft: string | null = null) => {
    const { saved, saver } = github(false, draft), { status, body } = await lagre({ side: 'kurset', text: KURS, base: BASE, ...sent }, config, 'none', saver, WHO);
    assert.equal(status, 200, JSON.stringify(body));
    return saved[0].changes.map(c => c.version);
  };
  assert.deepEqual(await held({ eller: { side: [NOW, OTHER], utkast: [''] } }), [NOW, ''], 'undone: the version before hers');
  assert.deepEqual(await held({ eller: { side: [OTHER], utkast: [''] } }), [BASE, ''], 'saved elsewhere: held to the one it began from, so GitHub refuses it');
  assert.deepEqual(await held({ utkast: '', eller: { side: [], utkast: ['', DRAFT] } }, file), [BASE, DRAFT], 'the draft her save took away is back');
  assert.deepEqual(await held({ utkast: OTHER, eller: { side: [], utkast: [''] } }), [BASE, ''], 'the draft she saved is gone again');
  assert.deepEqual(await held({ utkast: '', eller: { side: [NOW], utkast: [''] } }, file), [NOW, ''], 'a draft somebody else has saved: not hers to replace');
  // A draft says the version it was really saved on, so it isn't taken for one from before a change in the form
  const { saved, saver } = github(), answer = await lagre({ side: 'kurset', text: KURS, base: BASE, til: 'utkast', eller: { side: [NOW], utkast: [] } }, config, 'course', saver, WHO);
  assert.equal(answer.body.base, NOW);
  assert.equal(JSON.parse(saved[0].changes[1].text!).base, NOW);
  for (const eller of [{ side: 'main' }, { side: ['main'] }, { utkast: [3] }, { side: Array(51).fill(NOW) }]) {
    assert.equal((await lagre({ side: 'kurset', text: KURS, base: BASE, eller }, config, 'none', github().saver, WHO)).status, 400, JSON.stringify(eller).slice(0, 60));
  }
});

test('saved elsewhere since: refused by GitHub, and the room is handed the page and its draft as saved now', async () => {
  const { saver } = github(true);
  const answer = await lagre({ side: 'kurset', text: KURS, base: BASE }, config, 'none', saver, WHO);
  assert.equal(answer.status, 409);
  assert.deepEqual([answer.body.text, answer.body.version, answer.body.utkast], ['{}\n', 'e'.repeat(40), null]);
  assert.match(answer.body.melding!, /lagret et annet sted/);
  const file = `${JSON.stringify({ base: 'e'.repeat(40), by: 'Christopher', saved: WHO.at, page: { course: { name: 'Sommerkurs' } } }, null, 2)}\n`;
  const drafted = await lagre({ side: 'kurset', text: KURS, base: BASE, til: 'utkast' }, config, 'course', github(true, file).saver, WHO);
  assert.deepEqual(drafted.body.utkast, { text: '{\n  "course": {\n    "name": "Sommerkurs"\n  }\n}\n', version: DRAFT, base: 'e'.repeat(40), by: 'Christopher', saved: WHO.at });
});

test('Om oss, which visitors always see: Lagre keeps a draft of its own, Publiser puts it on the page, whatever /kurs/ shows', async () => {
  const text = readFileSync('checks/ovingssider/om-oss.json', 'utf8'), sent = { side: 'om-oss', text, base: BASE, utkast: '' };
  const drafted = github(), published = github();
  assert.equal((await lagre({ ...sent, til: 'utkast' }, config, 'none', drafted.saver, WHO)).status, 200);
  assert.deepEqual(drafted.saved.map(s => [s.said, ...s.changes.map(c => c.file)]), [['Lagret som utkast', 'src/data/om-oss.json', 'src/data/utkast/om-oss.json']]);
  assert.equal(drafted.saved[0].changes[0].text, undefined, 'the page itself only held to its version');
  assert.equal((await lagre({ ...sent, til: 'siden' }, config, 'none', published.saver, WHO)).status, 200);
  assert.deepEqual(published.saved, [{ said: 'Publisert', changes: [{ file: 'src/data/om-oss.json', version: BASE, text }, { file: 'src/data/utkast/om-oss.json', version: '', text: null }] }]);
  // Published, held to its form, as the course pages are
  const nameless = JSON.parse(text);
  nameless.team[0].name = '';
  const answer = await lagre({ ...sent, text: JSON.stringify(nameless), til: 'siden' }, config, 'none', github().saver, WHO);
  assert.deepEqual([answer.status, answer.body.feil], [422, [{ path: ['team', 0, 'name'], no: 'Må fylles ut.' }]]);
});

test('Om oss: a draft may be saved before it is finished (a person without a portrait); published, everything must be there, the face placed too', async () => {
  const om = JSON.parse(readFileSync('checks/ovingssider/om-oss.json', 'utf8'));
  om.team.push({ name: 'Kari Nordmann', lit: 'medium' });
  const sent = { side: 'om-oss', text: JSON.stringify(om), base: BASE, utkast: '' };
  const drafted = github(), answer = await lagre({ ...sent, til: 'utkast' }, config, 'none', drafted.saver, WHO);
  assert.equal(answer.status, 200);
  const published = github(), refused = await lagre({ ...sent, til: 'siden' }, config, 'none', published.saver, WHO);
  assert.equal(refused.status, 422);
  assert.deepEqual((refused.body.feil as { path: (string | number)[] }[]).map(f => f.path.join('.')), ['team.2.role', 'team.2.text', 'team.2.photo', 'team.2.face']);
  assert.deepEqual(published.saved, []);
  // What is wrong, not only missing, is refused in a draft too
  om.team[2].website = 'navn.no';
  assert.equal((await lagre({ ...sent, text: JSON.stringify(om), til: 'utkast' }, config, 'none', github().saver, WHO)).status, 422);
});
