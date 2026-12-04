// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readParts, isPlaceholder, startingWords, sprayed, shownOn, type Part, type StoredPart } from './deler.ts';

const photo = (n: number) => ({ image: `/src/assets/kurs/${n}.jpg`, alt: `Bilde ${n}.` });
const one = (part: StoredPart) => readParts([part]);
const only = (part: StoredPart) => { const { parts } = one(part); assert.equal(parts.length, 1); return parts[0]; };
const as = <K extends Part['kind']>(p: Part, kind: K) => { assert.equal(p.kind, kind); return p as Extract<Part, { kind: K }>; };

test('a placeholder is the starting words, with or without their brackets; anything else is written', () => {
  assert.equal(isPlaceholder('[Skriv svaret her]'), true);
  assert.equal(isPlaceholder('  [Skriv svaret her]\n'), true);
  assert.equal(isPlaceholder('Skriv til oss her'), false);   // real words that only sound like one
  // typed beside the starting words, or with the brackets deleted: still waiting (the editing-tool tests, 2026-12-02)
  assert.equal(isPlaceholder('[Skriv teksten her]434'), true);
  assert.equal(isPlaceholder('3[Skriv overskriften her]'), true);
  assert.equal(isPlaceholder('Skriv teksten her]'), true);
  assert.equal(isPlaceholder('skriv  teksten\nher'), true);
  assert.equal(startingWords('Hei! [Beskriv bildet her]'), 'Beskriv bildet her');
  // typed inside the brackets: written (batch 4's tool test)
  assert.equal(isPlaceholder('[Bling bling blaow]'), false);
  assert.equal(isPlaceholder('Se [Kalender] for datoene'), false);
  assert.equal(isPlaceholder(''), false);
  assert.equal(isPlaceholder(undefined), false);
});

test('the page takes the brackets off what an editor wrote inside them', () => {
  const p = as(only({ _block: 'title', label: '[Del 2]', title: '[Bling bling blaow]' }), 'title');
  assert.deepEqual([p.label, p.title.lines, p.unfinished], ['Del 2', ['Bling bling blaow'], false]);
  const q = as(only({ _block: 'faq', items: [{ question: '[Får vi mat?]', answer: '[Ja, lunsj hver dag.]' }] }), 'faq');
  assert.deepEqual(q.items, [{ question: 'Får vi mat?', answer: ['Ja, lunsj hver dag.'], unfinished: false, index: 0 }]);
});

test('every starting text in the forms and the templates is known as one, so none can reach visitors as if written', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const { parse } = await import('yaml');
  const found = new Set<string>();
  const walk = (x: unknown, inDefault = false): void => {
    if (typeof x === 'string') { if (inDefault) for (const m of x.matchAll(/\[([^\]]+)\]/g)) found.add(m[1]); }
    else if (Array.isArray(x)) x.forEach(v => walk(v, inDefault));
    else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => walk(v, inDefault || k === 'default'));
  };
  walk(parse(readFileSync('.pages.yml', 'utf8')));
  for (const f of readdirSync('src/data/maler')) walk(JSON.parse(readFileSync(`src/data/maler/${f}`, 'utf8')), true);
  assert.ok(found.size >= 10);
  assert.deepEqual([...found].filter(w => !isPlaceholder(w)), []);
});

test('every starting item in a list of the forms has the fields the form requires, so a new part never opens with red boxes', async () => {
  // Found in Christopher's editing-tool test of batch 4's second half: Manus's starting lines had no Blyantmerke, a required
  // choice, and the tool marked the line, the part and the form around it red until one was picked
  const { readFileSync } = await import('node:fs');
  const { parse } = await import('yaml');
  const { components } = parse(readFileSync('.pages.yml', 'utf8'));
  const missing = Object.entries(components as Record<string, { fields?: { name: string; list?: unknown; default?: Record<string, unknown>[]; fields?: { name: string; required?: boolean }[] }[] }>)
    .flatMap(([name, c]) => (c.fields ?? []).filter(f => f.list && Array.isArray(f.default)).flatMap(f =>
      (f.fields ?? []).filter(x => x.required && f.default!.some(item => !(x.name in item))).map(x => `${name}/${f.name}/${x.name}`)));
  assert.deepEqual(missing, []);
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
    { question: 'Får vi mat?', answer: '[Skriv svaret her] Ja' },   // typed beside the starting words: still waiting
  ] });
  const p = as(parts[0], 'faq');
  assert.equal(p.unfinished, false);   // one question is finished, so the part is shown, with that one
  assert.deepEqual(p.items.map(q => [q.question, q.unfinished]), [
    ['Må jeg kunne noe om film fra før?', false], ['Trenger jeg eget utstyr?', true], ['Får vi mat?', true]]);
  assert.deepEqual(p.items[0].answer, ['Nei.', 'Du lærer underveis.']);
  assert.deepEqual(notes, ['Del 1, Spørsmål og svar «Lurer du på noe?»: 2 av 3 spørsmål vises ikke før hjelpeteksten er byttet ut.']);
  // Nothing finished: the whole part waits
  const none = only({ _block: 'faq', items: [{ question: 'Når pleier kursene å gå?', answer: '[Skriv svaret her]' }] });
  assert.equal(none.unfinished, true);
});

test('outside a list, one placeholder holds back the whole part', () => {
  const { parts, notes } = one({ _block: 'text', title: '[Skriv overskriften her]', text: 'Ferdig tekst.' });
  assert.equal(parts[0].unfinished, true);
  assert.deepEqual(notes, ['Del 1, Tekst «Skriv overskriften her»: vises ikke før «Skriv overskriften her» er byttet ut med deres egen tekst.']);
  assert.equal(only({ _block: 'faq', label: '[Skriv overskriften her]', items: [{ question: 'Q?', answer: 'A.' }] }).unfinished, true);
  assert.equal(only({ _block: 'spray', title: '[Skriv teksten her]434' }).unfinished, true);
  assert.equal(only({ _block: 'place', text: '[Skriv når dere møtes, og hva man gjør hvis døra er låst]43' }).unfinished, true);
});

test('photos: each with its words; a photo with a placeholder waits; the pictures are listed so missing files can be named', () => {
  const { parts, notes, problems, images } = one({ _block: 'photos', look: 'line', title: 'Slik ser\nen uke ut', photos: [
    { ...photo(1), name: 'Idé', focus: { x: 20, y: 30 } },
    { ...photo(2), subtitle: '[Skriv en undertekst]' },
  ], view: { bg: 'photo', bgImage: '/src/assets/bak.jpg' } });
  const p = as(parts[0], 'photos');
  assert.equal(p.look, 'line');
  assert.deepEqual(p.photos[0], { image: '/src/assets/kurs/1.jpg', alt: 'Bilde 1.', focus: { x: 20, y: 30 }, name: 'Idé', subtitle: '', unfinished: false, index: 0 });
  assert.equal(p.photos[1].unfinished, true);
  assert.deepEqual(notes, ['Del 1, Bilder «Slik ser en uke ut»: 1 av 2 bilder vises ikke før hjelpeteksten er byttet ut.']);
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
  // Each with the course form's field it comes from, for Klipperommet's room (felt): the days and the dates from the first day
  assert.deepEqual(f.tags, [['Gratis', 'price'], ['5 dager', 'start'], ['13–20 år', 'age'], ['15 plasser', 'seats'], ['Kl. 10–15', 'time'], ['Kulturkammeret', 'place']]);
  assert.deepEqual(f.slate, [['Kurs', 'Vinterkurs 2027', 'name'], ['Dato', '22.–26. feb', 'start'], ['Tid', '10–15', 'time'], ['Sted', 'Kulturkammeret', 'place'],
    ['Alder', '13–20 år', 'age'], ['Plasser', '15', 'seats'], ['Pris', 'Gratis', 'price']]);
  assert.deepEqual(f.numbers, [['5', 'dager', 'start'], ['15', 'plasser', 'seats'], ['0', 'kroner', 'price'], ['13–20', 'år', 'age']]);
  // The page between courses knows only the price, the age and the place; one of a thing is said so
  const between = factsFor({ ...course, name: 'Neste kurs', short: '', time: '', seats: 0, days: 0 });
  const words = (facts: string[][]) => facts.map(f => f.slice(0, -1));   // without the field
  assert.deepEqual(words(between.tags), [['Gratis'], ['13–20 år'], ['Kulturkammeret']]);
  assert.deepEqual(words(between.numbers), [['0', 'kroner'], ['13–20', 'år']]);
  assert.deepEqual(words(factsFor({ ...course, seats: 1, days: 1 }).tags.slice(1, 4)), [['1 dag'], ['13–20 år'], ['1 plass']]);
  // A price with a number keeps its own word; words without a number have no big number
  assert.deepEqual(words(factsFor({ ...course, price: '200 kr', age: 'Ungdom', days: 0, seats: 0 }).numbers), [['200', 'kr']]);
  assert.deepEqual(words(factsFor({ ...course, price: '50', age: '', days: 0, seats: 0 }).numbers), [['50', 'kroner']]);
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
    [{ wd: 'Dag', n: '2', month: '', long: '' }, 'Skriv hva som skjer', true],
    [{ wd: 'Dag', n: '4', month: '', long: '' }, 'Premiere', false]]);
  assert.deepEqual(p.days[0].plan, [{ time: '10.00', what: 'Bli kjent', mark: 'none', index: 0 }, { time: '12.00', what: 'Lunsj', mark: 'pause', index: 1 }]);
  assert.deepEqual([p.days[0].scenes.length, p.days[0].jobs, p.days[2].plan[0].mark, p.note], [1, [{ job: 'Regi', who: 'alle', index: 0 }], 'none', 'Husk lydløs.']);
  // Each day keeps its place in the form's list, the day left out counted, for Klipperommet's room (felt)
  assert.deepEqual(p.days.map(d => d.index), [0, 1, 3]);
  assert.deepEqual(images, ['/src/assets/kurs/1.jpg']);
  assert.deepEqual(notes, ['Del 1, Program «Uka»: 1 av 3 dager vises ikke før hjelpeteksten er byttet ut.']);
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
    ['Bilge Yaldiz', 'Bilge', 'Skriv jobben på kurset', true, '/src/assets/team/bilge.jpg', true]]);
  assert.deepEqual([p.people[0].face, p.people[2].focus], [team[0].face, { x: 40, y: 30 }]);
  assert.deepEqual(p.credits, { small: 'Og i hovedrollen', big: 'Deg' });
  assert.deepEqual(images, ['/src/assets/gjest.jpg']);   // the team's portraits are Om oss's, checked there
  assert.deepEqual(notes, [
    'Del 1, Hvem leder kurset «Disse møter du»: «Ola» er ikke på Om oss og har ikke eget bilde, så rammen er tom.',
    'Del 1, Hvem leder kurset «Disse møter du»: 1 av 5 personer vises ikke før hjelpeteksten er byttet ut.']);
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
  assert.equal(only({ _block: 'place', door: { alt: '[Beskriv bildet her]' } }).unfinished, true);

  const { parts: all } = readParts([{ _block: 'spray', title: 'A' }, { _block: 'spray', title: 'B', look: 'stencil' }, { _block: 'people', look: 'casting', people: [{ name: 'Rawad' }] },
    { _block: 'programme', look: 'call', days: [{ title: 'Idé' }] }, { _block: 'programme', look: 'list', days: [{ title: 'Idé' }] }, { _block: 'text', title: 'C' }], team);
  assert.deepEqual([...fonts(all)].sort(), ['--hand', '--spray', '--stencil', '--type']);
  assert.deepEqual([...fonts(all.slice(4))], []);
});

// Batch 4 (KURS_PLAN, K3)
const COURSE = { start: '2027-02-22', end: '2027-02-26', time: '10–15', deadline: '2027-02-12' };

test('a title card: the small line and the big words; Blokkbokstaver unless Sprayet, which needs the spray letters', () => {
  const p = as(only({ _block: 'title', label: 'Del 2', title: 'Uka,\ndag for dag' }), 'title');
  assert.deepEqual([p.label, p.title.lines, p.look], ['Del 2', ['Uka,', 'dag for dag'], 'block']);
  assert.deepEqual(p.view, { bg: 'black', bgImage: '', size: 'normal', height: 'normal', entrance: 'fade', photo: 'bw', grain: false });
  const spray = only({ _block: 'title', look: 'spray', title: 'Din.' });
  assert.deepEqual([...fonts([spray])], ['--spray']);
  assert.equal(sprayed([spray]), true);
  assert.equal(sprayed([p]), false);
  assert.match(one({ _block: 'title', title: ' ' }).notes[0], /Del 1, Tittelkort: tom, vises ikke/);
});

test('a ticker: one word per line, its own size; with no words it waits for none', () => {
  const p = as(only({ _block: 'ticker', title: 'Gratis\n\n 13–20 år \nLån utstyr', scale: 'large', view: { bg: 'colour', size: 'large', entrance: 'rise' } }), 'ticker');
  assert.deepEqual([p.words, p.scale], [['Gratis', '13–20 år', 'Lån utstyr'], 'large']);
  // it takes only the background: no headline size, no entrance (a band shouldn't wait to appear)
  assert.deepEqual([p.view.bg, p.view.size, p.view.entrance], ['colour', 'normal', 'none']);
  assert.equal(as(only({ _block: 'ticker', title: 'Gratis', scale: 'xl' }), 'ticker').scale, 'medium');
  assert.match(one({ _block: 'ticker', title: '' }).notes[0], /Løpebånd: ingen ord, vises ikke/);
  assert.equal(only({ _block: 'ticker', title: '[Skriv ordene her, ett per rad]' }).unfinished, true);
});

test('a countdown counts to the moment the course form gives, in local time, and says it in words', () => {
  const read = (part: StoredPart, dates = COURSE) => { const { parts, notes } = readParts([{ _block: 'countdown', ...part }], undefined, dates); return { p: as(parts[0], 'countdown'), notes }; };
  assert.deepEqual(read({}).p.target, { at: '2027-02-22T10:00', label: 'Til kursstart', date: 'Mandag 22. februar kl. 10' });
  assert.deepEqual(read({ to: 'deadline' }).p.target, { at: '2027-02-12T23:59', label: 'Til påmeldingsfristen', date: 'Fredag 12. februar' });
  assert.deepEqual(read({ to: 'premiere', time: '18.30' }).p.target, { at: '2027-02-26T18:30', label: 'Til premieren', date: 'Fredag 26. februar kl. 18.30' });
  assert.deepEqual(read({ to: 'premiere', time: 'kl. 18' }).p.target?.at, '2027-02-26T18:00');
  // no time, or one that isn't a time: the day itself, from midnight
  assert.deepEqual(read({ to: 'premiere' }).p.target, { at: '2027-02-26T00:00', label: 'Til premieren', date: 'Fredag 26. februar' });
  assert.deepEqual(read({ to: 'premiere', time: '25' }).p.target?.date, 'Fredag 26. februar');
  assert.deepEqual(read({}, { ...COURSE, time: 'Etter skolen' }).p.target?.at, '2027-02-22T00:00');
  // the course's time is only for the start, the part's own only for the premiere
  assert.deepEqual(read({ time: '18' }).p.target?.at, '2027-02-22T10:00');
  assert.deepEqual([read({ look: 'leader' }).p.look, read({ look: 'xx' }).p.look, read({ to: 'xx' }).p.to], ['leader', 'numbers', 'start']);
});

test('a countdown with nothing to count to waits, saying why: the page between courses, or a course with no deadline', () => {
  const between = readParts([{ _block: 'countdown' }]);
  assert.deepEqual([between.parts[0].unfinished, between.parts[0].wait], [true, 'ingen dato å telle ned til']);
  assert.match(between.notes[0], /Del 1, Nedtelling: ingen dato å telle ned til \(første dag i skjemaet for kurset\), vises ikke/);
  const noDeadline = readParts([{ _block: 'countdown', to: 'deadline' }], undefined, { ...COURSE, deadline: '' });
  assert.equal(as(noDeadline.parts[0], 'countdown').target, null);
  assert.match(noDeadline.notes[0], /påmeldingsfrist i skjemaet/);
  // and it leaves the page /kurs/ shows
  assert.deepEqual(shownOn(between.parts, false), []);
});

test('side by side: waits for its photo; a photo needs a description; the photo goes left unless asked', () => {
  const none = one({ _block: 'side', title: 'Premiere', alt: '[Beskriv bildet her]' });
  assert.deepEqual([none.parts[0].unfinished, none.parts[0].wait], [true, 'velg et bilde']);
  assert.match(none.notes.join(' '), /Side om side «Premiere»: vises ikke før bildet er valgt/);
  assert.deepEqual(none.images, []);
  const done = one({ _block: 'side', image: '/src/assets/kurs/p.jpg', alt: 'Deltakere ser filmen sin.', focus: { x: 38, y: 50 }, title: 'Premiere', text: 'En.\n\nTo.' });
  const p = as(done.parts[0], 'side');
  assert.deepEqual([p.unfinished, p.side, p.alt, p.focus, p.paragraphs, done.images], [false, 'left', 'Deltakere ser filmen sin.', { x: 38, y: 50 }, ['En.', 'To.'], ['/src/assets/kurs/p.jpg']]);
  assert.equal(as(only({ _block: 'side', image: 'x', alt: 'y', side: 'right' }), 'side').side, 'right');
  assert.equal(only({ _block: 'side', image: 'x', alt: '[Beskriv bildet her]' }).unfinished, true);
  assert.deepEqual(one({ _block: 'side', image: 'x' }).problems, [['part 1 (side by side): the photo has no description', 'Del 1, Side om side: bildet mangler beskrivelse']]);
});

test('a script: its lines in order, scenes numbered, the pencil only where written; a line of an unknown kind is Handling', () => {
  const p = as(only({ _block: 'script', title: 'Kurset som en scene', lines: [
    { type: 'scene', text: 'Int. Studio – mandag' }, { type: 'action', text: 'Fem ungdommer rundt et bord.' },
    { type: 'character', text: 'Maja (15)', mark: 'circle' }, { type: 'parenthetical', text: '(nervøs)', note: 'mer pause her!' },
    { type: 'dialogue', text: 'Hva skal vi lage film om?' }, { type: 'transition', text: 'Klipp til:' },
    { type: 'scene', text: 'Int. Salen – fredag' }, { type: 'xx', text: 'Lyset slukkes.', mark: 'xx' }, { type: 'action', text: ' ' },
  ] }), 'script');
  assert.deepEqual(p.lines.map(l => [l.type, l.scene]), [['scene', 1], ['action', 0], ['character', 0], ['parenthetical', 0], ['dialogue', 0],
    ['transition', 0], ['scene', 2], ['action', 0]]);
  assert.deepEqual([p.lines[2].mark, p.lines[3].note, p.lines[7].mark, p.look, p.unfinished], ['circle', 'mer pause her!', 'none', 'page', false]);
  assert.equal(one({ _block: 'script', lines: [] }).notes[0], 'Del 1, Manus: ingen linjer, vises ikke.');
});

test('a script still in its starting words waits line by line, and whole while nothing is written', () => {
  const start = [{ type: 'scene', text: '[Skriv hvor og når scenen skjer]' }, { type: 'character', text: 'Veileder' }, { type: 'dialogue', text: '[Skriv replikken her]' }];
  const fresh = one({ _block: 'script', title: 'Kurset som en scene', lines: start });
  assert.equal(fresh.parts[0].unfinished, false);   // "Veileder" is written
  const lines = as(fresh.parts[0], 'script').lines;
  assert.deepEqual(lines.map(l => l.unfinished), [true, false, true]);
  assert.match(fresh.notes.join(' '), /2 av 3 linjer vises ikke/);
  assert.equal(only({ _block: 'script', lines: [start[0], start[2]] }).unfinished, true);
  assert.equal(only({ _block: 'script', lines: [{ text: 'Ok.', note: '[Skriv replikken her]' }] }).unfinished, true);
});

test('subtitles: what is said, by scene, with the photo changing per scene; without lines said, what happens', () => {
  const p = as(only({ _block: 'script', look: 'subtitles', lines: [
    { type: 'action', text: 'Stille.' }, { type: 'dialogue', text: 'Dere har fem dager.' }, { type: 'scene', text: 'Int. Studio' },
    { type: 'dialogue', text: 'Scene fire, tagning tolv.' }, { type: 'dialogue', text: '[Skriv replikken her]' }, { type: 'scene', text: 'Int. Salen' },
    { type: 'dialogue', text: 'Nå.' },
  ], subtitles: { photos: [{ image: '/a.jpg' }, { image: '/b.jpg' }, {}] } }), 'script');
  assert.deepEqual(p.photos, [{ image: '/a.jpg' }, { image: '/b.jpg' }]);
  assert.deepEqual(p.subtitles.map(s => [s.text, s.tc.split(' · ')[0], s.photo]),
    [['– Dere har fem dager.', 'SC 1', 0], ['– Scene fire, tagning tolv.', 'SC 1', 0], ['– Nå.', 'SC 2', 1]]);
  assert.match(p.subtitles[0].tc, /^SC 1 · \d\d:\d\d:\d\d:\d\d$/);
  const acts = as(only({ _block: 'script', lines: [{ type: 'action', text: 'Lyset slukkes.' }, { type: 'action', text: 'Filmen starter.' }, { type: 'action', text: 'Applaus.' }],
    subtitles: { photos: [{ image: '/a.jpg' }, { image: '/b.jpg' }] } }), 'script');
  assert.deepEqual(acts.subtitles.map(s => [s.text, s.photo]), [['(Lyset slukkes.)', 0], ['(Filmen starter.)', 0], ['(Applaus.)', 1]]);
  assert.deepEqual(as(only({ _block: 'script', lines: [{ type: 'dialogue', text: 'Hei.' }] }), 'script').subtitles[0].photo, -1);   // no photos: black
});

test('what you get to try: jobs for Rollekort and Crewpass, gear for Utstyrsliste and Gaffateip; only that list counts', () => {
  const roles = [{ name: 'Regi', what: 'Du bestemmer.', learn: 'Hvor kameraet står\n\n Å gi beskjed ' }, { name: '', what: 'Ingen jobb.' }];
  const gear = [{ name: 'Kamera', count: 3, note: 'Med minnekort' }, { name: 'Stativ' }, { name: 'Lys', count: -2 }, { name: 'Klapper', count: 1.5 }];
  const p = as(only({ _block: 'crew', title: 'Alle jobbene', roles, gear }), 'crew');
  assert.deepEqual(p.roles, [{ name: 'Regi', what: 'Du bestemmer.', learn: ['Hvor kameraet står', 'Å gi beskjed'], unfinished: false, index: 0 }]);
  assert.deepEqual(p.gear.map(g => [g.name, g.count, g.note]), [['Kamera', 3, 'Med minnekort'], ['Stativ', 0, ''], ['Lys', 0, ''], ['Klapper', 0, '']]);
  assert.equal(p.look, 'roles');
  // a list the look doesn't show neither empties the part nor holds it back
  assert.equal(only({ _block: 'crew', look: 'list', title: 'Utstyr', gear, roles: [{ name: 'Regi', what: '[Skriv svaret her]' }] }).unfinished, false);
  assert.equal(one({ _block: 'crew', look: 'tape', title: 'Utstyr', roles }).notes[0], 'Del 1, Hva du får prøve «Utstyr»: ingen ting på lista, vises ikke.');
  assert.equal(one({ _block: 'crew', look: 'passes', title: 'Jobbene', gear }).notes[0], 'Del 1, Hva du får prøve «Jobbene»: ingen jobber, vises ikke.');
});

test('a film from us: one of the site\'s films (filmer.json), found by its title or file name, whatever the capitals; otherwise it waits, naming the films there are', () => {
  for (const title of ['Et fordømt liv', ' et  FORDØMT liv ', 'fordomt_liv']) assert.equal(as(only({ _block: 'film', title }), 'film').film?.slug, 'fordomt_liv', title);
  const missing = one({ _block: 'film', title: 'Fordømt' });
  assert.deepEqual([missing.parts[0].unfinished, missing.parts[0].wait, as(missing.parts[0], 'film').film], [true, 'finner ikke filmen', null]);
  assert.match(missing.notes[0], /Del 1, Film fra oss «Fordømt»: ingen film på nettsiden heter det, så den vises ikke\. Filmene: Et fordømt liv, /);
  // still in its starting words: waits for those, without a second note
  const fresh = one({ _block: 'film', title: '[Skriv tittelen på filmen]' });
  assert.deepEqual([fresh.parts[0].unfinished, fresh.notes.length], [true, 1]);
  assert.deepEqual([as(only({ _block: 'film', title: 'UKM-reklame', look: 'vhs' }), 'film').look, as(only({ _block: 'film', title: 'UKM-reklame', look: 'x' }), 'film').look], ['vhs', 'cinema']);
});

test('the fonts the new looks need, and only where used', () => {
  const f = (part: StoredPart) => [...fonts(readParts([part], undefined).parts)].sort();
  const lines = [{ type: 'dialogue', text: 'Hei.' }];
  assert.deepEqual([f({ _block: 'script', lines }), f({ _block: 'script', look: 'copy', lines }), f({ _block: 'script', look: 'subtitles', lines })],
    [['--type'], ['--hand', '--type'], []]);
  const roles = [{ name: 'Regi' }], gear = [{ name: 'Kamera' }];
  assert.deepEqual(['roles', 'passes', 'list', 'tape'].map(look => f({ _block: 'crew', look, title: 'X', roles, gear })),
    [[], ['--stencil'], ['--hand', '--type'], ['--marker', '--stencil']]);
  assert.deepEqual([f({ _block: 'film', title: 'UKM-reklame' }), f({ _block: 'film', title: 'UKM-reklame', look: 'vhs' })], [[], ['--vcr']]);
});
