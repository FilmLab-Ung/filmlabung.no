// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readParts, isPlaceholder, type Part, type StoredPart } from './deler.ts';

const photo = (n: number) => ({ image: `/src/assets/kurs/${n}.jpg`, alt: `Bilde ${n}.` });
const one = (part: StoredPart) => readParts([part]);
const only = (part: StoredPart) => { const { parts } = one(part); assert.equal(parts.length, 1); return parts[0]; };
const as = <K extends Part['kind']>(p: Part, kind: K) => { assert.equal(p.kind, kind); return p as Extract<Part, { kind: K }>; };

test('a placeholder is any square bracket in a field', () => {
  assert.equal(isPlaceholder('[Skriv svaret her]'), true);
  assert.equal(isPlaceholder('  [Skriv svaret her]\n'), true);
  assert.equal(isPlaceholder('Skriv til oss her'), false);   // real words that only sound like one
  // typed beside the starting words, or with one bracket deleted (the editing-tool test, 2026-12-02)
  assert.equal(isPlaceholder('[Skriv teksten her]434'), true);
  assert.equal(isPlaceholder('3[Skriv overskriften her]'), true);
  assert.equal(isPlaceholder('Skriv teksten her]'), true);
  assert.equal(isPlaceholder('Se [Kalender] for datoene'), true);   // the form says the page can't use them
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
  assert.equal(only({ _block: 'spray', title: '[Skriv teksten her]434' }).unfinished, true);
  assert.equal(only({ _block: 'place', text: '[Skriv når dere møtes]43' }).unfinished, true);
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

// ---------- Batch 2: Fakta, Program, Hvem leder kurset, Sitat, Oppfordring, Spraytekst, Sted og oppmøte ----------
import { factsFor, fonts, member } from './deler.ts';

const team = [
  { name: 'Rawad Ajameah', role: 'Daglig leder · Journalist · Filmskaper', photo: '/src/assets/team/rawad.jpg', face: { x: 46, y: 44, d: 20 } },
  { name: 'Bilge Yaldiz', role: 'Markedsføring · Medieproduksjon', photo: '/src/assets/team/bilge.jpg', face: { x: 43, y: 36, d: 16 } },
  { name: 'Eirik Arthur Hansen', role: 'Medielektor · Veileder', photo: '/src/assets/team/eirik.jpg', face: { x: 43, y: 42, d: 25 } },
];

test('Fakta: the facts the page already knows, in all three looks', () => {
  const course = { name: 'Vinterkurs 2027', short: '22.–26. feb', time: '10–15', place: { name: 'Kulturkammeret' }, age: '13–20 år', price: 'Gratis', seats: 15, days: 5 };
  const f = factsFor(course);
  assert.deepEqual(f.tags, ['Gratis', '5 dager', '13–20 år', '15 plasser', 'Kl. 10–15', 'Kulturkammeret']);
  assert.deepEqual(f.slate, [['Kurs', 'Vinterkurs 2027'], ['Dato', '22.–26. feb'], ['Tid', '10–15'], ['Sted', 'Kulturkammeret'], ['Alder', '13–20 år'],
    ['Plasser', '15'], ['Pris', 'Gratis']]);
  assert.deepEqual(f.numbers, [['5', 'dager'], ['15', 'plasser'], ['0', 'kroner'], ['13–20', 'år']]);
  // The page between courses knows only the price, the age and the place; one of a thing is said so
  const between = factsFor({ ...course, name: 'Neste kurs', short: '', time: '', seats: 0, days: 0 });
  assert.deepEqual(between.tags, ['Gratis', '13–20 år', 'Kulturkammeret']);
  assert.deepEqual(between.numbers, [['0', 'kroner'], ['13–20', 'år']]);
  assert.deepEqual(factsFor({ ...course, seats: 1, days: 1 }).tags.slice(1, 4), ['1 dag', '13–20 år', '1 plass']);
  // A price with a number keeps its own word; words without a number have no big number
  assert.deepEqual(factsFor({ ...course, price: '200 kr', age: 'Ungdom', days: 0, seats: 0 }).numbers, [['200', 'kr']]);
  assert.deepEqual(factsFor({ ...course, price: '50', age: '', days: 0, seats: 0 }).numbers, [['50', 'kroner']]);
  // A Fakta part itself holds only its look and words
  assert.deepEqual(as(only({ _block: 'facts', label: 'Kort fortalt' }), 'facts').look, 'tags');
});

test('Program: the days in the form\'s order, named by their dates or "Dag 1"; an unfinished day waits', () => {
  const { parts, notes, images } = one({ _block: 'programme', look: 'call', title: 'Uka', call: { note: 'Husk lydløs.' }, days: [
    { date: '2027-02-22', title: 'Idé', text: 'Vi finner historien.', time: '10–15', plan: [{ time: '10.00', what: 'Bli kjent' }, { time: '12.00', what: 'Lunsj', mark: 'pause' }, { time: '', what: '' }],
      call: { scenes: [{ set: 'Int. Studio – dag', what: 'Maja finner lappen.', pages: '1 2/8', roles: 'Maja' }], jobs: [{ job: 'Regi', who: 'alle' }] },
      timeline: { image: '/src/assets/kurs/1.jpg' } },
    { title: '[Skriv hva som skjer]' },
    { title: '' },   // a day with no name yet is left out, but the next keeps its number from the form
    { title: 'Premiere', date: 'snart', plan: [{ time: '18.00', what: 'Premiere', mark: 'gala' }] },
  ] });
  const p = as(parts[0], 'programme');
  assert.deepEqual(p.days.map(d => [d.when, d.title, d.unfinished]), [
    [{ wd: 'man', n: '22', month: 'feb', long: 'mandag 22. februar' }, 'Idé', false],
    [{ wd: 'Dag', n: '2', month: '', long: '' }, '[Skriv hva som skjer]', true],
    [{ wd: 'Dag', n: '4', month: '', long: '' }, 'Premiere', false]]);
  assert.deepEqual(p.days[0].plan, [{ time: '10.00', what: 'Bli kjent', mark: 'none' }, { time: '12.00', what: 'Lunsj', mark: 'pause' }]);
  assert.deepEqual([p.days[0].scenes.length, p.days[0].jobs, p.days[2].plan[0].mark, p.note], [1, [{ job: 'Regi', who: 'alle' }], 'none', 'Husk lydløs.']);
  assert.deepEqual(images, ['/src/assets/kurs/1.jpg']);
  assert.deepEqual(notes, ['Del 1, Program «Uka»: 1 av 3 dager vises ikke før teksten i [klammer] er byttet ut.']);
  assert.deepEqual(one({ _block: 'programme', title: 'Uka', days: [{ title: '' }] }).notes, ['Del 1, Program «Uka»: ingen dager, vises ikke.']);
});

test('Hvem leder kurset: the team by name with their portraits from Om oss; anyone else is a guest with a photo of their own', () => {
  assert.equal(member('rawad', team).found?.name, 'Rawad Ajameah');
  assert.equal(member('Eirik Arthur Hansen', team).found?.name, 'Eirik Arthur Hansen');
  assert.equal(member('Ola', team).found, undefined);
  assert.equal(member('Rawad', [...team, { ...team[0], name: 'Rawad Nordmann' }]).several, true);

  const { parts, notes, images } = readParts([{ _block: 'people', look: 'cards', title: 'Disse\nmøter du', people: [
    { name: 'Rawad', job: 'Filmskaper', line: 'Med på opptakene.' },
    { name: 'Eirik' },   // no job given: the last of his roles on Om oss
    { name: 'Gjest', job: 'Gjesteregissør', guest: { image: '/src/assets/gjest.jpg', focus: { x: 40, y: 30 } } },
    { name: 'Ola', job: 'Lyd' },   // not on Om oss, no photo: an empty frame
    { name: 'Bilge', job: '[Skriv jobben på kurset]' },
  ], credits: { small: 'Og i hovedrollen', big: 'Deg' } }], team);
  const p = as(parts[0], 'people');
  assert.deepEqual(p.people.map(x => [x.name, x.first, x.job, x.member, x.image, x.unfinished]), [
    ['Rawad Ajameah', 'Rawad', 'Filmskaper', true, '/src/assets/team/rawad.jpg', false],
    ['Eirik Arthur Hansen', 'Eirik', 'Veileder', true, '/src/assets/team/eirik.jpg', false],
    ['Gjest', 'Gjest', 'Gjesteregissør', false, '/src/assets/gjest.jpg', false],
    ['Ola', 'Ola', 'Lyd', false, '', false],
    ['Bilge Yaldiz', 'Bilge', '[Skriv jobben på kurset]', true, '/src/assets/team/bilge.jpg', true]]);
  assert.deepEqual([p.people[0].face, p.people[2].focus], [team[0].face, { x: 40, y: 30 }]);
  assert.deepEqual(p.credits, { small: 'Og i hovedrollen', big: 'Deg' });
  assert.deepEqual(images, ['/src/assets/gjest.jpg']);   // the team's portraits are Om oss's, checked there
  assert.deepEqual(notes, [
    'Del 1, Hvem leder kurset «Disse møter du»: «Ola» er ikke på Om oss og har ikke eget bilde, så rammen er tom.',
    'Del 1, Hvem leder kurset «Disse møter du»: 1 av 5 personer vises ikke før teksten i [klammer] er byttet ut.']);
});

test('Sitat: the page sets the quote marks; the stars only as chosen', () => {
  const p = as(only({ _block: 'quote', look: 'review', title: ' «Beste uka i hele vinterferien!» ', by: 'Ida, 15', review: { stars: '4' } }), 'quote');
  assert.deepEqual([p.quote, p.by, p.stars, p.title.longest], ['Beste uka i hele vinterferien!', 'Ida, 15', 4, 14]);   // «…vinterferien!»
  assert.equal(only({ _block: 'quote', title: 'Beste uka i hele vinterferien!' }).title.longest, 14);   // the same without the editor's marks
  assert.equal(as(only({ _block: 'quote', title: '"Gøy"', review: { stars: '6' } }), 'quote').stars, 5);
  assert.deepEqual(one({ _block: 'quote', title: '«»' }).notes, ['Del 1, Sitat ««»»: tom, vises ikke.']);
  assert.equal(only({ _block: 'quote', title: 'Gøy!', by: '[Skriv hvem som sa det]' }).unfinished, true);
});

test('Oppfordring and Spraytekst: their own switches, with the standard choices', () => {
  const cta = as(only({ _block: 'cta', title: 'Bli med' }), 'cta');
  assert.deepEqual([cta.look, cta.share, cta.button], ['plain', true, 'a']);
  assert.deepEqual([as(only({ _block: 'cta', share: false, button: 'b' }), 'cta').share, as(only({ _block: 'cta', button: 'c' }), 'cta').button], [false, 'a']);
  const s = as(only({ _block: 'spray', title: 'Ingen erfaring\ntrengs!', look: 'drips', side: 'right', tilt: 'loddrett' }), 'spray');
  assert.deepEqual([s.look, s.side, s.tilt, s.scale, s.title.lines], ['drips', 'right', 'some', 'medium', ['Ingen erfaring', 'trengs!']]);
  // Spraytekst takes only Inngang: it has no background or height of its own
  assert.deepEqual(only({ _block: 'spray', title: 'Hei', view: { bg: 'white', entrance: 'rise', height: 'full' } }).view,
    { bg: 'black', bgImage: '', size: 'normal', height: 'normal', entrance: 'rise', photo: 'bw', grain: false });
  assert.deepEqual(one({ _block: 'spray', title: ' ' }).notes, ['Del 1, Spraytekst: tom, vises ikke.']);
});

test('Sted og oppmøte: the text and the door\'s photo; the fonts a page\'s parts need', () => {
  const { parts, images } = one({ _block: 'place', look: 'door', text: 'Ring på.\n\nVi henter deg.', door: { image: '/src/assets/dor.jpg', alt: 'Den grønne døra.' } });
  const p = as(parts[0], 'place');
  assert.deepEqual([p.look, p.paragraphs, p.door], ['door', ['Ring på.', 'Vi henter deg.'], { image: '/src/assets/dor.jpg', alt: 'Den grønne døra.' }]);
  assert.deepEqual(images, ['/src/assets/dor.jpg']);
  assert.equal(as(only({ _block: 'place' }), 'place').look, 'video');
  assert.equal(only({ _block: 'place', door: { alt: '[Beskriv døra]' } }).unfinished, true);

  const { parts: all } = readParts([{ _block: 'spray', title: 'A' }, { _block: 'spray', title: 'B', look: 'stencil' }, { _block: 'people', look: 'casting', people: [{ name: 'Rawad' }] },
    { _block: 'programme', look: 'call', days: [{ title: 'Idé' }] }, { _block: 'programme', look: 'list', days: [{ title: 'Idé' }] }, { _block: 'text', title: 'C' }], team);
  assert.deepEqual([...fonts(all)].sort(), ['--hand', '--spray', '--stencil', '--type']);
  assert.deepEqual([...fonts(all.slice(4))], []);
});
