// Run with: npm test
// Klipperommet's earlier versions (versjoner.ts): a page's saves made into the room's list, and what changed in each, in her words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { versions, changes, MANY } from './versjoner.ts';
import { undoMessage } from './angre.ts';
import type { Saved } from './github.ts';

const save = (n: number, time: string, message: string, text: string | null = `{"n": ${n}}`): Saved & { cursor: string } =>
  ({ commit: String(n % 10).repeat(40), time, name: 'Bilge', message, text, cursor: `c${n}` });
const ROOM = (said: string) => `Update src/data/kurs.json (via Klipperommet)\n\n${said} av Bilge i Klipperommet.`;
const draft = (page: object) => JSON.stringify({ base: 'b'.repeat(40), by: 'Bilge', saved: '2026-12-06T10:00:00Z', page }, null, 2);

test('each save says what was done and where: in the room, in the form, or in the code', () => {
  const { versjoner } = versions({ page: [
    save(1, '2026-12-05T16:16:00Z', ROOM('Publisert')),
    save(2, '2026-12-05T15:37:00Z', ROOM('Lagret')),
    save(3, '2026-12-02T19:23:00Z', 'Update src/data/kurs.json (via Pages CMS)'),
    save(4, '2026-12-01T18:51:00Z', 'Start the course page switched off, with a page between courses for Bilge\n\nChristopher, seeing K2: …'),
  ], draft: [] });
  assert.deepEqual(versjoner.map(v => [v.sa, v.hvor, v.av, v.utkast]), [
    ['Publisert', 'Klipperommet', 'Bilge', false], ['Lagret', 'Klipperommet', 'Bilge', false], ['Lagret', 'skjemaet', 'Bilge', false], ['Endret', '', 'Bilge', false],
  ]);
  assert.deepEqual(versjoner[0], { commit: '1'.repeat(40), tid: '2026-12-05T16:16:00Z', av: 'Bilge', sa: 'Publisert', hvor: 'Klipperommet', utkast: false, stoppet: false, tekst: '{"n": 1}' });
});

test("the draft's saves, read as its page, merged in by time; only those since a draft was last taken away", () => {
  const { versjoner } = versions({
    page: [save(1, '2026-12-05T12:00:00Z', 'Update src/data/kurs.json (via Pages CMS)'), save(2, '2026-12-03T12:00:00Z', ROOM('Publisert'))],
    draft: [
      save(5, '2026-12-06T10:00:00Z', 'Update src/data/utkast/kurs.json (via Klipperommet)\n\nLagret som utkast av Bilge i Klipperommet.', draft({ name: 'Ny' })),
      save(6, '2026-12-04T10:00:00Z', 'Create src/data/utkast/kurs.json (via Klipperommet)\n\nLagret som utkast av Bilge i Klipperommet.', draft({ name: 'Første' })),
      save(7, '2026-12-03T12:00:00Z', ROOM('Publisert'), null),   // the draft before, taken away as it was published
      save(8, '2026-12-01T10:00:00Z', 'Create src/data/utkast/kurs.json (via Klipperommet)', draft({ name: 'Gammel' })),
    ],
  });
  assert.deepEqual(versjoner.map(v => [v.commit[0], v.sa, v.utkast]), [['5', 'Lagret som utkast', true], ['1', 'Lagret', false], ['6', 'Lagret som utkast', true], ['2', 'Publisert', false]]);
  assert.equal(versjoner[0].tekst, '{\n  "name": "Ny"\n}\n', 'the page, laid out as its content file');
});

test('a list of MANY, with where the next starts and the page before the last; the last list has neither', () => {
  const found = Array.from({ length: MANY + 1 }, (_, i) => save(i, `2026-11-${String(30 - i).padStart(2, '0')}T12:00:00Z`, ROOM('Lagret')));
  const full = versions({ page: found, draft: [] });
  assert.equal(full.versjoner.length, MANY);
  assert.equal(full.eldre, `c${MANY - 1}`, 'the next list starts after the last one shown');
  assert.equal(full.forrige, `{"n": ${MANY}}`);
  const last = versions({ page: found.slice(0, 3), draft: [] });
  assert.deepEqual([last.versjoner.length, last.eldre, last.forrige], [3, null, null]);
});

// GitHub's own commit that set stopped saves aside (angre.ts): never listed itself, and the saves it names said to be stopped
const undo = (n: number, time: string, of: number[], text: string | null = '{"n": 0}') =>
  save(n, time, undoMessage('a'.repeat(40), of.map(c => ({ sha: String(c % 10).repeat(40), subject: 'Update it', name: 'Bilge' }))), text);
test('a save the checks stopped is said to be, and the commit that set it aside is not listed', () => {
  const { versjoner } = versions({ page: [save(4, '2026-12-05T13:00:00Z', ROOM('Lagret')), undo(3, '2026-12-05T12:05:00Z', [2]), save(2, '2026-12-05T12:00:00Z', ROOM('Lagret')), save(1, '2026-12-04T12:00:00Z', ROOM('Lagret'))], draft: [] });
  assert.deepEqual(versjoner.map(v => [v.commit[0], v.stoppet]), [['4', false], ['2', true], ['1', false]]);
});

test("a stopped Publiser didn't take the draft away: its saves are still listed; a stopped draft is too", () => {
  const PUB = ROOM('Publisert'), DRAFTED = 'Update src/data/utkast/kurs.json (via Klipperommet)\n\nLagret som utkast av Bilge i Klipperommet.';
  const published = versions({
    page: [undo(3, '2026-12-05T12:05:00Z', [2]), save(2, '2026-12-05T12:00:00Z', PUB), save(1, '2026-12-03T12:00:00Z', PUB)],
    draft: [undo(3, '2026-12-05T12:05:00Z', [2], draft({ n: 4 })), save(2, '2026-12-05T12:00:00Z', PUB, null), save(4, '2026-12-04T12:00:00Z', DRAFTED, draft({ n: 4 })), save(1, '2026-12-03T12:00:00Z', PUB, null), save(5, '2026-12-02T12:00:00Z', DRAFTED, draft({ n: 5 }))],
  }).versjoner;
  assert.deepEqual(published.map(v => [v.commit[0], v.utkast, v.stoppet]), [['2', false, true], ['4', true, false], ['1', false, false]]);
  const drafted = versions({ page: [save(1, '2026-12-03T12:00:00Z', PUB)],
    draft: [undo(3, '2026-12-05T12:05:00Z', [2], null), save(2, '2026-12-05T12:00:00Z', DRAFTED, draft({ n: 2 }))] }).versjoner;
  assert.deepEqual(drafted.map(v => [v.commit[0], v.utkast, v.stoppet]), [['2', true, true], ['1', false, false]]);
});

test('a list never ends between stopped saves and the commit that set them aside, so the next one knows them too', () => {
  const at = (i: number) => new Date(Date.parse('2026-12-05T12:00:00Z') - i * 60_000).toISOString();
  // Newest first, MANY + 1 of them: the last two, and one more on the next list, stopped and set aside by the one before them
  const id = (i: number) => i.toString(16).padStart(40, '0'), made = (i: number, s: Saved) => ({ ...s, commit: id(i), cursor: `c${i}` });
  const found = Array.from({ length: MANY + 1 }, (_, i) => made(i, save(i, at(i), ROOM('Lagret'))));
  found[MANY - 2] = made(MANY - 2, { ...found[0], time: at(MANY - 2), text: '{"n": "as before"}', message: undoMessage('a'.repeat(40), [MANY - 1, MANY, MANY + 1].map(i => ({ sha: id(i), subject: 'Update it', name: 'Bilge' }))) });
  const { versjoner, eldre, forrige } = versions({ page: found, draft: [] });
  assert.deepEqual([versjoner.length, versjoner.some(v => v.stoppet), eldre, forrige], [MANY - 2, false, `c${MANY - 3}`, '{"n": "as before"}']);
  // A whole list of them still moves on
  found[0] = made(0, { ...found[0], message: undoMessage('a'.repeat(40), found.slice(1).map(s => ({ sha: s.commit, subject: 'Update it', name: 'Bilge' }))) });
  assert.equal(versions({ page: found, draft: [] }).eldre, `c${MANY - 1}`);
});

// The form's names, as the room has them
const KINDS: Record<string, string> = { text: 'Tekst', facts: 'Fakta', faq: 'Spørsmål', quote: 'Sitat' };
const kind = (p: unknown) => KINDS[(p as { _block: string })._block] ?? 'Del';
const label = (f: string) => ({ course: 'Kurset', top: 'Toppen av siden' })[f];
const part = (_block: string, title = _block) => ({ _block, title });
const PAGE = { course: { name: 'Vinterkurs' }, top: { look: 'plakat' }, sections: [part('text'), part('facts'), part('faq')] };
const said = (after: object, before: object | null = PAGE) => changes(before as never, after as never, kind, label);

test('what changed, in her words: the whole page, by its groups; a part changed, added or removed; the parts moved', () => {
  assert.equal(said({ ...PAGE, course: { name: 'Sommerkurs' } }), 'Endret Hele siden («Kurset»).');
  assert.equal(said({ ...PAGE, course: { name: 'Sommerkurs' }, top: { look: 'film' }, sections: [part('text'), part('facts', 'Ny'), part('faq')] }),
    'Endret Hele siden («Kurset», «Toppen av siden») og 2 · Fakta.');
  assert.equal(said({ ...PAGE, sections: [...PAGE.sections, part('quote')] }), 'La til 4 · Sitat.');
  assert.equal(said({ ...PAGE, sections: [part('text'), part('faq')] }), 'Fjernet Fakta.');
  assert.equal(said({ ...PAGE, sections: [part('facts'), part('text'), part('faq')] }), 'Flyttet delene.');
  assert.equal(said({ ...PAGE, sections: [part('faq', 'Endret'), part('text'), part('quote')] }), 'Endret 1 · Spørsmål. La til 3 · Sitat. Fjernet Fakta. Flyttet delene.');
  assert.equal(said({ ...PAGE, look: { colour: 'blå' } }), 'Endret Hele siden.', 'a field the form has no name for');
});

test('a part changed is matched with the nearest of its kind; a list past three is counted', () => {
  const two = { ...PAGE, sections: [part('text', 'A'), part('facts'), part('text', 'B')] };
  assert.equal(said({ ...two, sections: [part('text', 'A'), part('facts'), part('text', 'C')] }, two), 'Endret 3 · Tekst.');
  const many = { ...PAGE, sections: [] };
  assert.equal(said({ ...PAGE, sections: ['text', 'facts', 'faq', 'quote', 'text'].map(k => part(k)) }, many), 'La til 1 · Tekst, 2 · Fakta, 3 · Spørsmål og 2 til.');
});

test('nothing changed, and the first version, are said so; fields only in another order are no change', () => {
  assert.equal(said(structuredClone(PAGE)), 'Ingen endring i innholdet.');
  // The editing tool writes a part's kind last (2026-12-02, its saves of the course page)
  assert.equal(said({ top: PAGE.top, course: PAGE.course, sections: PAGE.sections.map(({ _block, title }) => ({ title, _block })) }), 'Ingen endring i innholdet.');
  assert.equal(said(PAGE, null), 'Første versjon.');
});
