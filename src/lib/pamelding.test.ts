// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { born, age, wrong, readSignup, emailFor, MESSAGES, type Values } from './pamelding.ts';

const today = new Date('2026-12-02T12:00:00Z');
const adult: Values = {
  fornavn: 'Ola', etternavn: 'Nordmann', dag: '27', mnd: '3', aar: '2006', adresse: 'Storgata 1, 4836 Arendal', tlf: '900 00 000',
  epost: 'ola@eksempel.no', fnavn: '', ftlf: '', regler: true, fregler: false, bilder: 'Ja',
};
const at = (years: number) => ({ ...adult, aar: String(2026 - years) });   // born 27 March: this many years old on 2 December 2026
const guardian = { fnavn: 'Kari Nordmann', ftlf: '900 00 001', fregler: true };
const sent = (v: Values, extra: Record<string, string> = {}) => {
  const data = new FormData();
  for (const [k, x] of Object.entries(v)) if (x !== false && x !== '') data.set(k, x === true ? 'ja' : String(x));
  data.set('kurs', 'Vinterkurs 2027, 22.–26. februar');
  for (const [k, x] of Object.entries(extra)) data.set(k, x);
  return readSignup(data, today);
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
  assert.equal(sent(adult, { kurs: '' }), null);                               // no course
  assert.equal(sent(adult, { kurs: 'x'.repeat(121) }), null);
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

test('a waiting list and a test from the preview say so', () => {
  const w = emailFor(sent(adult, { liste: 'venteliste' }) as never, today);
  assert.equal(w.subject, 'Venteliste: Vinterkurs 2027, 22.–26. februar: Ola Nordmann');
  assert.match(w.text, /^VENTELISTE:/);
  const t = emailFor(sent(adult, { test: 'ja' }) as never, today);
  assert.match(t.subject, /^TEST fra forhåndsvisningen – Påmelding:/);
  assert.match(t.text, /Ikke en ekte påmelding/);
});
