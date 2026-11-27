// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, joinable, toCourse, asEvent, type Stored } from './kurs.ts';

const home = { name: 'Kulturkammeret', map: 'https://kart.example/kk' };
const top = { image: '/src/assets/kursside/jente_kamera.jpg', alt: 'Ei jente med kamera.' };
const course = { name: 'Vinterkurs 2027', lead: 'Fem dager.', start: '2027-02-22', end: '2027-02-26', time: '10–15', age: '13–20 år', price: 'Gratis', seats: 15 };
const k = (data: Partial<Stored>) => read({ page: 'published', course, top, ...data }, home, 'post@example.no');

test('the facts, the dates and the place', () => {
  const c = k({});
  assert.equal(c.dates, '22.–26. februar');
  assert.equal(c.short, '22.–26. feb');
  assert.deepEqual(c.facts, ['Gratis', '13–20 år', '15 plasser']);
  assert.deepEqual(c.place, home);   // left empty: Kulturkammeret
  assert.equal(k({ course: { ...course, end: undefined } }).dates, '22. februar');   // one day
  assert.equal(k({ course: { ...course, end: '2027-03-02' } }).short, '22. feb–2. mar');
  assert.deepEqual(k({ course: { ...course, seats: 1, price: undefined } }).facts, ['13–20 år', '1 plass']);
  assert.match(k({ course: { ...course, place: 'Arendal bibliotek' } }).place.map, /query=Arendal%20bibliotek$/);
});

test('signing up: open, full, closed', () => {
  const open = k({ course: { ...course, deadline: '2027-02-12' } }).signup;
  assert.equal(open.text, 'Meld deg på');
  assert.equal(open.href, 'mailto:post@example.no?subject=P%C3%A5melding%3A%20Vinterkurs%202027');
  assert.equal(open.status, 'Påmeldingen er åpen · frist fredag 12. februar');
  assert.equal(k({}).signup.status, 'Påmeldingen er åpen');   // no deadline
  const full = k({ course: { ...course, signup: 'full' } }).signup;
  assert.equal(full.text, 'Sett meg på venteliste');
  assert.match(full.href, /subject=Venteliste%3A%20Vinterkurs/);
  const closed = k({ course: { ...course, signup: 'closed' } });
  assert.deepEqual([closed.signup.text, closed.signup.href], ['Gi meg beskjed om neste kurs', '/neste-kurs/']);
});

test('elsewhere on the site: a button to the course, and the course in Kalender, only once it is published', () => {
  assert.equal(joinable(k({})), true);
  assert.equal(joinable(k({ page: 'draft' })), false);
  assert.equal(joinable(k({ course: { ...course, signup: 'closed' } })), false);
  assert.deepEqual(toCourse(k({ course: { ...course, signup: 'full' } })), { text: 'Sett meg på venteliste', href: '/kurs/' });
  assert.deepEqual(asEvent(k({})), { start: '2027-02-22', end: '2027-02-26', title: 'Vinterkurs 2027', text: 'Fem dager.', time: '10–15',
    replacesStudio: false, href: '/kurs/', link: 'Meld deg på' });
  assert.equal(asEvent(k({ course: { ...course, signup: 'closed' } }))!.link, 'Les om kurset');
  assert.equal(asEvent(k({ page: 'draft' })), null);
  assert.equal(asEvent(k({ page: 'none' })), null);
});

test('a mistake in the form stops the build, but only when the course can be seen', () => {
  assert.throws(() => k({ course: { ...course, end: '2027-02-20' } }), /the last day is before the first/);
  assert.throws(() => k({ page: 'draft', course: { ...course, name: ' ' } }), /no name/);
  assert.throws(() => k({ top: { image: top.image } }), /no description/);
  assert.throws(() => k({ course: { ...course, start: undefined } }), /no first day/);
  assert.doesNotThrow(() => k({ page: 'none', course: {}, top: {} }));
});

test('the looks fall back to the standard ones', () => {
  const c = k({});
  assert.equal(c.top.look, 'poster');
  assert.equal(c.top.signHead, 'Vises nå');
  assert.equal(c.colour, '#FF5600');
  assert.equal(c.headings, 'block');
  assert.equal(k({ look: { colour: 'ice' } }).colour, '#8CCBFF');
  // Anything else in the file (only a hand edit could put it there) gives the standard choice
  const odd = k({ course: { ...course, signup: '' as 'open' }, top: { ...top, look: 'plakat' as 'poster' }, look: { colour: 'lilla' as 'red', headings: 'graffiti' as 'spray' } });
  assert.deepEqual([odd.signup.state, odd.top.look, odd.colour, odd.headings], ['open', 'poster', '#FF5600', 'block']);
  assert.equal(k({ page: 'publisert' as 'published' }).published, false);
});
