// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { resolve, form, choices, breaks, refused, type Config, type Field } from './regler.ts';

const config: Config = parse(readFileSync('.pages.yml', 'utf8'));
const why = (value: unknown, field: Field) => breaks(value, field).map(b => `${b.path.join('.')}: ${b.en} / ${b.no}`);

test('a component is put in place the way the tool does it, the field\'s own words first', () => {
  const parts = resolve(config, config.components.delene), text = parts.blocks!.find(b => b.name === 'text')!;
  const title = text.fields!.find(f => f.name === 'title')!;
  assert.deepEqual([title.type, title.label, title.default, title.options?.maxlength], ['text', 'Overskrift', '[Skriv overskriften her]', 60]);
  const view = text.fields!.find(f => f.name === 'view')!;
  assert.deepEqual(view.fields!.map(f => [f.name, f.type, f.label]), [
    ['bg', 'select', 'Bakgrunn'], ['bgImage', 'image', 'Bildet bak (bare ved Foto bak)'], ['size', 'select', 'Størrelse på overskriften'],
    ['height', 'select', 'Høyde'], ['entrance', 'select', 'Inngang'],
  ]);
  assert.deepEqual(choices(view.fields![0]).map(c => c.label), ['Svart', 'Mørkerom', 'Sidens farge', 'Hvit', 'Foto bak']);
});

test('a whole form is one group of fields, as its content file is one object', () => {
  const kurs = form(config, 'kurs');
  assert.deepEqual(kurs.fields!.map(f => f.name), ['course', 'top', 'look', 'sections']);
  assert.equal(kurs.fields![3].type, 'block');
  assert.throws(() => form(config, 'finnes-ikke'), /No form called finnes-ikke/);
});

// The practice pages the checks change, count and move parts on (checks/pages.ts, PRACTICE): the live content files change with every
// real edit, and only this first check reads them
const PRACTICE = 'checks/ovingssider/kurs.json';

test('the content files of the pages Klipperommet edits keep to their forms, and so do the practice pages', () => {
  for (const [name, file] of [['kurs', 'src/data/kurs.json'], ['mellom-kursene', 'src/data/mellom-kursene.json'],
    ['om-oss', 'src/data/om-oss.json'], ['kurs', PRACTICE], ['mellom-kursene', 'checks/ovingssider/mellom-kursene.json'], ['om-oss', 'checks/ovingssider/om-oss.json'],
    ['stotte', 'src/data/stotte.json'], ['stotte', 'checks/ovingssider/stotte.json'],
    ['aktiviteter', 'src/data/aktiviteter.json'], ['aktiviteter', 'checks/ovingssider/aktiviteter.json'],
    ['site', 'src/data/site.json'], ['site', 'checks/ovingssider/site.json'],
    ['hjem', 'src/data/hjem.json'], ['hjem', 'checks/ovingssider/hjem.json']])
    assert.deepEqual(why(JSON.parse(readFileSync(file, 'utf8')), form(config, name)), [], file);
});

test('what the tool would refuse is found, where it is, in English and Norwegian', () => {
  const kurs = form(config, 'kurs');
  const draft = JSON.parse(readFileSync(PRACTICE, 'utf8'));
  draft.course.name = 'Et navn som er altfor langt for en telefon';
  draft.course.lead = '';
  draft.course.seats = 0;
  draft.course.signup = 'kanskje';
  draft.course.replacesStudio = 'ja';
  draft.look.extra = 1;
  draft.sections[2].items = [];
  draft.sections.push({ _block: 'iris' });
  assert.deepEqual(why(draft, kurs), [
    'course.name: over 22 characters / Høyst 22 tegn (nå 42).',
    'course.lead: required / Må fylles ut.',
    'course.seats: 0 is outside 1–200 / Fra 1 til 200.',
    'course.signup: kanskje is not offered / Ikke et av valgene.',
    'course.replacesStudio: not true or false / Skal være på eller av.',
    'look.extra: not in the form / Feltet finnes ikke i skjemaet.',
    'sections.2.items: 0 items, at least 1 / Minst 1.',
    'sections.4: no kind iris / En del skjemaet ikke har.',
  ]);
  // Left out or stored empty, an optional field is fine: the tool does both
  assert.deepEqual(why({ ...JSON.parse(readFileSync(PRACTICE, 'utf8')), top: { look: 'sign', image: '/a.jpg', alt: 'A', sign: { head: null } } }, kurs), []);
});

test('words the form asks to be written a certain way: a phone number, a web address', () => {
  const about = form(config, 'om-oss'), draft = JSON.parse(readFileSync('checks/ovingssider/om-oss.json', 'utf8'));
  Object.assign(draft.team[0], { phone: '+47 465 88 809', website: 'www.navn.no' });
  assert.deepEqual(breaks(draft, about).map(b => `${b.path.join('.')}: ${b.no}`), [
    'team.0.phone: Åtte sifre, uten +47 (mellomrom går fint).', 'team.0.website: Hele adressen, som begynner med https://.']);
  Object.assign(draft.team[0], { phone: '465 88 809', website: 'https://www.navn.no/' });
  Object.assign(draft.team[1], { phone: '', website: '' });   // emptied in the room: stored as ""
  assert.deepEqual(why(draft, about), []);
});

test('several choices in one field; and what the form only asks for in words: a picture\'s description, a last day after the first', () => {
  const kal = form(config, 'aktiviteter'), read = () => JSON.parse(readFileSync('checks/ovingssider/aktiviteter.json', 'utf8'));
  const draft = read(), said = (d: unknown) => refused(d, kal).map(b => `${b.path.join('.')}: ${b.no}`);
  assert.deepEqual(said(draft), []);
  draft.studio.days = ['tirsdag', 'tirsdagen'];
  Object.assign(draft.events[0], { end: '2020-01-01', image: '/a.jpg', alt: '' });
  draft.closed.push({ start: '2099-02-02', end: '2099-02-01' }, {});
  const n = draft.closed.length;
  assert.deepEqual(said(draft), ['studio.days: Ikke et av valgene.', `closed.${n - 1}.start: Må fylles ut.`,
    'events.0.alt: Må fylles ut når det er et bilde.', 'events.0.end: Kan ikke være før den første dagen.', `closed.${n - 2}.end: Kan ikke være før den første dagen.`]);
  assert.deepEqual(said({ ...read(), studio: { days: [], from: 14, to: 18 } }), ['studio.days: Velg minst én.']);
  assert.deepEqual(said({ ...read(), studio: { days: 'tirsdag', from: 14, to: 18 } }), ['studio.days: Skal være en liste.']);
  // A one-day event as the room stores it, its last day emptied; and the course pages, which have a check of their own
  const one = read();
  Object.assign(one.events[0], { end: '' });
  assert.deepEqual(said(one), []);
  const course = JSON.parse(readFileSync(PRACTICE, 'utf8'));
  Object.assign(course.course, { image: '/a.jpg', alt: '' });
  assert.deepEqual(refused(course, form(config, 'kurs')), []);
});
