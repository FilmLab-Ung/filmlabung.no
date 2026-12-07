// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { born, age, wrong, readSignup, emailFor, ageGroup, MESSAGES, type Values, type Course } from './pamelding.ts';

const today = new Date('2026-12-02T12:00:00Z');
const adult: Values = {
  fornavn: 'Ola', etternavn: 'Nordmann', dag: '27', mnd: '3', aar: '2006', adresse: 'Storgata 1, 4836 Arendal', tlf: '900 00 000',
  epost: 'ola@eksempel.no', fnavn: '', ftlf: '', regler: true, fregler: false, bilder: 'Ja',
};
const at = (years: number) => ({ ...adult, aar: String(2026 - years) });   // born 27 March: this many years old on 2 December 2026
const guardian = { fnavn: 'Kari Nordmann', ftlf: '900 00 001', fregler: true };
// The course as the server code hands it in (forSignup in kurs.ts): published, sign-up open
const open: Course = { name: 'Vinterkurs 2027, 22.–26. februar', waiting: false, open: true, age: '13–20 år', start: '2027-02-22' };
const sent = (v: Values, extra: Record<string, string> = {}, course = open) => {
  const data = new FormData();
  for (const [k, x] of Object.entries(v)) if (x !== false && x !== '') data.set(k, x === true ? 'ja' : String(x));
  for (const [k, x] of Object.entries(extra)) data.set(k, x);
  return readSignup(data, today, course);
};

test('the birth date: three boxes that make a real day in the past', () => {
  assert.equal(born({ dag: '27', mnd: '3', aar: '2011' }, today)?.toISOString().slice(0, 10), '2011-03-27');
  for (const [dag, mnd, aar] of [['31', '2', '2011'], ['0', '3', '2011'], ['27', '13', '2011'], ['27', '3', '1899'], ['27', '3', '2027'], ['', '3', '2011'], ['2.5', '3', '2011']])
    assert.equal(born({ dag, mnd, aar }, today), null, `${dag} ${mnd} ${aar}`);
});

test('age, in whole years, in Norway', () => {
  const b = born({ dag: '3', mnd: '12', aar: '2008' }, today)!;
  assert.equal(age(b, today), 17);
  assert.equal(age(b, new Date('2026-12-02T23:30:00Z')), 18);   // already 3 December in Norway
  assert.equal(age(b, new Date('2026-12-02T22:30:00Z')), 17);
});

test('an adult needs no guardian; under 18 a guardian\'s name, phone and tick are needed', () => {
  assert.deepEqual(wrong(adult, today), []);
  assert.deepEqual(wrong(at(17), today), ['fnavn', 'ftlf', 'fregler']);
  assert.deepEqual(wrong({ ...at(17), ...guardian }, today), []);
  assert.deepEqual(wrong({ ...at(17), ...guardian, ftlf: '123' }, today), ['ftlf']);
});

test('every field has a message, and an empty form breaks every rule an adult has', () => {
  const empty: Values = { fornavn: '', etternavn: '', dag: '', mnd: '', aar: '', adresse: '', tlf: '', epost: '', fnavn: '', ftlf: '', regler: false, fregler: false, bilder: '' };
  assert.deepEqual(wrong(empty, today), ['fornavn', 'etternavn', 'fodt', 'adresse', 'tlf', 'epost', 'regler', 'bilder']);
  assert.ok(Object.values(MESSAGES).every(Boolean));
});

test('what was sent is tidied, and a guardian is kept only under 18', () => {
  const a = sent({ ...adult, ...guardian, fornavn: '  Ola  Kristian ' });
  assert.ok(a && a !== 'trap');
  assert.equal(a.fornavn, 'Ola Kristian');
  assert.deepEqual([a.fnavn, a.ftlf, a.fregler], ['', '', false]);
  const minor = sent({ ...at(14), ...guardian });
  assert.ok(minor && minor !== 'trap');
  assert.equal(minor.fnavn, 'Kari Nordmann');
  assert.equal(sent({ ...at(14) }), null);                                     // no guardian
  assert.equal(sent({ ...adult, ...{ regler: false } }), null);                 // the rules not accepted
  assert.equal(sent(adult, {}, { ...open, name: '' }), null);                  // no course
  assert.equal(sent(adult, { nettside: 'http://spam.example' }), 'trap');
});

test('the e-mail: to post@, answered to the young person, printed with what applies', () => {
  const s = sent({ ...at(14), ...guardian });
  assert.ok(s && s !== 'trap');
  const e = emailFor(s, today);
  assert.equal(e.to, 'post@filmlabung.no');
  assert.deepEqual(e.replyTo, { email: 'ola@eksempel.no', name: 'Ola Nordmann' });
  assert.equal(e.subject, 'Påmelding: Vinterkurs 2027, 22.–26. februar: Ola Nordmann');
  assert.match(e.text, /^PÅMELDING: Vinterkurs 2027/);
  assert.match(e.text, /Fødselsdato: 27\. mars 2012 \(14 år\)/);
  assert.match(e.text, /FORESATT\nNavn: Kari Nordmann\nTelefon: 900 00 001/);
  assert.match(e.text, /Under 15 år: svaret gjelder først/);
  assert.match(e.text, /Foresatt, for bilder og film: _+/);

  const sixteen = emailFor(sent({ ...at(16), ...guardian }) as never, today).text;
  assert.match(sixteen, /Foresatt: _+/);
  assert.doesNotMatch(sixteen, /bilder og film: _+|Under 15/);
  const grown = emailFor(sent(adult) as never, today).text;
  assert.doesNotMatch(grown, /FORESATT|Foresatt/);
  assert.match(grown, /Deltaker: _+ {3}Dato: _+/);
});

test('a waiting list, a test from the preview and a course that can\'t be joined say so', () => {
  const w = emailFor(sent(adult, {}, { ...open, waiting: true }) as never, today);
  assert.equal(w.subject, 'Venteliste: Vinterkurs 2027, 22.–26. februar: Ola Nordmann');
  assert.match(w.text, /^VENTELISTE:/);
  const t = emailFor(sent(adult, { test: 'ja' }) as never, today);
  assert.match(t.subject, /^TEST fra forhåndsvisningen – Påmelding:/);
  assert.match(t.text, /Ikke en ekte påmelding/);
  const c = emailFor(sent(adult, {}, { ...open, open: false }) as never, today);
  assert.match(c.subject, /^OBS, kurset er ikke åpent – Påmelding:/);
  assert.match(c.text, /^PÅMELDING: Vinterkurs 2027, 22\.–26\. februar\nOBS: Kurset var ikke åpent for påmelding/);
  const both = emailFor(sent(adult, { test: 'ja' }, { ...open, open: false }) as never, today);   // the preview before publishing
  assert.match(both.subject, /^TEST fra forhåndsvisningen – /);
  assert.doesNotMatch(both.text, /OBS/);
});

// What the page sends can be changed by anyone who knows how (outside review, 2026-12-06): the course, the waiting list and the
// TEST mark once came from it
test('what the page sends can\'t change the course, the waiting list, or make a sign-up look real', () => {
  const forged = { kurs: 'Gratis iPhone til alle', liste: 'venteliste' };
  const s = sent(adult, forged);
  assert.ok(s && s !== 'trap');
  assert.deepEqual([s.course, s.waiting, s.test, s.closed], ['Vinterkurs 2027, 22.–26. februar', false, false, false]);
  assert.equal(emailFor(s, today).subject, 'Påmelding: Vinterkurs 2027, 22.–26. februar: Ola Nordmann');
  const full = sent(adult, { liste: 'nei' }, { ...open, waiting: true });   // full: on the waiting list, whatever is sent
  assert.ok(full && full !== 'trap' && full.waiting);
  // The preview's TEST mark left out while the course can't be joined: still marked
  const unmarked = sent(adult, {}, { ...open, open: false });
  assert.ok(unmarked && unmarked !== 'trap');
  assert.deepEqual([unmarked.test, unmarked.closed], [false, true]);
});

// Outside the age group, a sign-up is still sent, saying so; what to do about it is the office's call (Christopher, 2026-12-07)
test('the age group: counted on the course\'s first day; outside it, a line in the e-mail, and never turned away', () => {
  assert.deepEqual(['13–20 år', '13-20', '13 til 20 år', ' 13 — 20 ', 'For alle', '', 'Fra 13 år', '20–13'].map(ageGroup),
    [{ from: 13, to: 20 }, { from: 13, to: 20 }, { from: 13, to: 20 }, { from: 13, to: 20 }, null, null, null, null]);
  const on = (dag: string, mnd: string, aar: string, course = open) => sent({ ...adult, dag, mnd, aar, ...guardian }, {}, course);
  const twelveNow = on('10', '1', '2014');                 // 12 today, 13 on 22 February 2027
  assert.ok(twelveNow && twelveNow !== 'trap');
  assert.equal(twelveNow.outside, '');
  const turns21 = on('10', '1', '2006');                   // 20 today, 21 on the first day
  assert.ok(turns21 && turns21 !== 'trap');
  assert.equal(turns21.outside, '21 år når kurset starter, utenfor aldersgruppen for kurset (13–20 år)');
  assert.match(emailFor(turns21, today).text, /\nMerk: 21 år når kurset starter, utenfor aldersgruppen for kurset \(13–20 år\)\.\n/);
  const young = on('1', '6', '2014');                      // 12 on the first day: still sent, with its guardian
  assert.ok(young && young !== 'trap');
  assert.match(young.outside, /^12 år når kurset starter/);
  assert.doesNotMatch(emailFor(sent(adult) as never, today).text, /Merk:/);   // 20 on the first day: inside
  // Nothing to count against: no line
  for (const course of [{ ...open, age: 'For alle' }, { ...open, age: '' }, { ...open, start: '' }]) {
    const s = on('10', '1', '2006', course);
    assert.ok(s && s !== 'trap');
    assert.equal(s.outside, '', JSON.stringify(course));
  }
});
