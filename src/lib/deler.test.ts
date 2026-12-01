// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readParts, isPlaceholder, type Part, type StoredPart } from './deler.ts';

const photo = (n: number) => ({ image: `/src/assets/kurs/${n}.jpg`, alt: `Bilde ${n}.` });
const one = (part: StoredPart) => readParts([part]);
const only = (part: StoredPart) => { const { parts } = one(part); assert.equal(parts.length, 1); return parts[0]; };
const as = <K extends Part['kind']>(p: Part, kind: K) => { assert.equal(p.kind, kind); return p as Extract<Part, { kind: K }>; };

test('a placeholder is a whole field in square brackets', () => {
  assert.equal(isPlaceholder('[Skriv svaret her]'), true);
  assert.equal(isPlaceholder('  [Skriv svaret her]\n'), true);
  assert.equal(isPlaceholder('Skriv til oss her'), false);   // real words that only sound like one
  assert.equal(isPlaceholder('Se [Kalender] for datoene'), false);
  assert.equal(isPlaceholder(''), false);
  assert.equal(isPlaceholder(undefined), false);
});

test('a text part: the headline line by line, the paragraphs, the standard choices', () => {
  const p = as(only({ _block: 'text', title: ' Fra idé \n\n til premiere ', text: 'Først.\nSamme avsnitt.\n\n\nAndre.' }), 'text');
  assert.deepEqual(p.title, { lines: ['Fra idé', 'til premiere'], longest: 8 });
  assert.deepEqual(p.paragraphs, ['Først.\nSamme avsnitt.', 'Andre.']);
  assert.deepEqual([p.n, p.look, p.label, p.unfinished], [1, 'plain', '', false]);
  assert.deepEqual(p.view, { bg: 'black', bgImage: '', size: 'normal', height: 'normal', entrance: 'fade', photo: 'bw', grain: false });
});

test('anything else in the file gives the standard choice (only a hand edit could put it there)', () => {
  const p = as(only({ _block: 'text', title: 'Hei', look: 'stor', view: { bg: 'lilla', size: 'xl', height: '', entrance: 'spinn', photo: 'sepia', grain: 'ja' as unknown as boolean } }), 'text');
  assert.equal(p.look, 'plain');
  assert.deepEqual(p.view, { bg: 'black', bgImage: '', size: 'normal', height: 'normal', entrance: 'fade', photo: 'bw', grain: false });
  const all = { bg: 'photo', bgImage: '/src/assets/a.jpg', size: 'large', height: 'full', entrance: 'develop', photo: 'colour', grain: true };
  assert.deepEqual(only({ _block: 'photos', photos: [photo(1)], view: all }).view, all);
  // A switch the kind doesn't take keeps its standard: Tekst has no Foto or Filmkorn, so a photo behind it is black and white
  assert.deepEqual(only({ _block: 'text', title: 'Hei', view: all }).view, { ...all, photo: 'bw', grain: false });
});

test('hidden, empty and unknown parts are left out, and the hidden page is told why, numbered as in the form', () => {
  const { parts, notes } = readParts([
    { _block: 'text', title: 'Synlig' },
    { _block: 'text', title: 'Fra idé\ntil premiere', show: 'Skjult' },
    { _block: 'text', title: ' ', text: '' },
    { _block: 'faq', title: 'Lurer du på noe?', items: [] },
    { _block: 'photos', photos: [] },
    { _block: 'kart' },
    null,   // a new part with no kind chosen yet
  ]);
  assert.deepEqual(parts.map(p => p.n), [1]);
  assert.deepEqual(notes, [
    'Del 2, Tekst «Fra idé til premiere»: skjult («Vis på siden»).',
    'Del 3, Tekst: tom, vises ikke.',
    'Del 4, Spørsmål og svar «Lurer du på noe?»: ingen spørsmål, vises ikke.',
    'Del 5, Bilder: ingen bilder, vises ikke.',
    'Del 6: en ukjent del («kart»), vises ikke.',
  ]);
  assert.deepEqual(readParts(undefined), { parts: [], notes: [], problems: [], images: [] });   // a form saved before the parts existed
});

test('Christopher\'s rule: a question whose answer is still the placeholder waits, question and answer both', () => {
  const { parts, notes } = one({ _block: 'faq', title: 'Lurer du\npå noe?', items: [
    { question: 'Må jeg kunne noe om film fra før?', answer: 'Nei.\n\nDu lærer underveis.' },
    { question: 'Trenger jeg eget utstyr?', answer: '[Skriv svaret her]' },
    { question: '[Skriv spørsmålet her]', answer: 'Ja.' },
  ] });
  const p = as(parts[0], 'faq');
  assert.equal(p.unfinished, false);   // one question is finished, so the part is shown, with that one
  assert.deepEqual(p.items.map(q => [q.question, q.unfinished]), [
    ['Må jeg kunne noe om film fra før?', false], ['Trenger jeg eget utstyr?', true], ['[Skriv spørsmålet her]', true]]);
  assert.deepEqual(p.items[0].answer, ['Nei.', 'Du lærer underveis.']);
  assert.deepEqual(notes, ['Del 1, Spørsmål og svar «Lurer du på noe?»: 2 av 3 spørsmål vises ikke før teksten i [klammer] er byttet ut.']);
  // Nothing finished: the whole part waits
  const none = only({ _block: 'faq', items: [{ question: 'Når pleier kursene å gå?', answer: '[Skriv svaret her]' }] });
  assert.equal(none.unfinished, true);
});

test('outside a list, one placeholder holds back the whole part', () => {
  const { parts, notes } = one({ _block: 'text', title: '[Skriv overskriften her]', text: 'Ferdig tekst.' });
  assert.equal(parts[0].unfinished, true);
  assert.deepEqual(notes, ['Del 1, Tekst «[Skriv overskriften her]»: vises ikke før teksten i [klammer] er byttet ut.']);
  assert.equal(only({ _block: 'faq', label: '[Skriv en liten overskrift]', items: [{ question: 'Q?', answer: 'A.' }] }).unfinished, true);
});

test('photos: each with its words; a photo with a placeholder waits; the pictures are listed so missing files can be named', () => {
  const { parts, notes, problems, images } = one({ _block: 'photos', look: 'line', title: 'Slik ser\nen uke ut', photos: [
    { ...photo(1), name: 'Idé', focus: { x: 20, y: 30 } },
    { ...photo(2), subtitle: '[Skriv en undertekst]' },
  ], view: { bg: 'photo', bgImage: '/src/assets/bak.jpg' } });
  const p = as(parts[0], 'photos');
  assert.equal(p.look, 'line');
  assert.deepEqual(p.photos[0], { image: '/src/assets/kurs/1.jpg', alt: 'Bilde 1.', focus: { x: 20, y: 30 }, name: 'Idé', subtitle: '', unfinished: false });
  assert.equal(p.photos[1].unfinished, true);
  assert.deepEqual(notes, ['Del 1, Bilder «Slik ser en uke ut»: 1 av 2 bilder vises ikke før teksten i [klammer] er byttet ut.']);
  assert.deepEqual(problems, []);
  assert.deepEqual(images, ['/src/assets/kurs/1.jpg', '/src/assets/kurs/2.jpg', '/src/assets/bak.jpg']);
  // A hidden part's pictures are not needed, so a missing one there stops nothing
  assert.deepEqual(one({ _block: 'photos', show: 'Skjult', photos: [photo(1)] }).images, []);
});

test('a photo without a picture or a description is a mistake (only a hand edit could make one; the form asks for both)', () => {
  const { problems } = one({ _block: 'photos', photos: [{ image: '/src/assets/a.jpg', alt: ' ' }, { alt: 'Noe.' }] });
  assert.deepEqual(problems.map(([, no]) => no), ['Del 1, Bilder: bilde 1 mangler beskrivelse', 'Del 1, Bilder: bilde 2 mangler selve bildet']);
  assert.match(problems[0][0], /part 1 \(photos\): photo 1 has no description/);
});
