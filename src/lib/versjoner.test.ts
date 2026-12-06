// Run with: npm test
// Klipperommet's earlier versions (versjoner.ts): a page's saves made into the room's list, and what changed in each, in her words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { versions, changes, MANY } from './versjoner.ts';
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
  assert.deepEqual(versjoner[0], { commit: '1'.repeat(40), tid: '2026-12-05T16:16:00Z', av: 'Bilge', sa: 'Publisert', hvor: 'Klipperommet', utkast: false, tekst: '{"n": 1}' });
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
