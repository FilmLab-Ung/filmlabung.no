// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readCourse, readBetween, check, joinable, toCourse, readMore, asEvent, forSignup, type StoredCourse, type StoredBetween } from './kurs.ts';
import { factFields } from './deler.ts';

const home = { place: { name: 'Kulturkammeret', address: '', map: 'https://kart.example/kk' }, ages: '13–20 år' };
const top = { image: '/src/assets/kursside/jente_kamera.jpg', alt: 'Ei jente med kamera.' };
const course = { name: 'Vinterkurs 2027', lead: 'Fem dager.', start: '2027-02-22', end: '2027-02-26', time: '10–15', age: '13–20 år', price: 'Gratis', seats: 15 };
// The course as /kurs/ shows it (shown), or only on its hidden page
const k = (data: Partial<StoredCourse>, shown = true) => readCourse({ course, top, ...data }, shown, home);
const b = (data: Partial<StoredBetween>, shown = true) => readBetween({ name: 'Neste kurs', age: '13–20 år', price: 'Gratis', top, ...data }, shown, home);

test('the facts, the dates and the place', () => {
  const c = k({});
  assert.equal(c.dates, '22.–26. februar');
  assert.equal(c.short, '22.–26. feb');
  assert.deepEqual(c.facts, ['Gratis', '13–20 år', '15 plasser']);
  assert.deepEqual(c.place, home.place);   // left empty: Kulturkammeret
  assert.equal(k({ course: { ...course, end: undefined } }).dates, '22. februar');   // one day
  assert.equal(k({ course: { ...course, end: '2027-03-02' } }).short, '22. feb–2. mar');
  assert.deepEqual(k({ course: { ...course, seats: 1, price: undefined } }).facts, ['13–20 år', '1 plass']);
  // The field each fact comes from, for Klipperommet's room, in the same order, whichever are left out
  assert.deepEqual(factFields(c), ['price', 'age', 'seats']);
  assert.deepEqual(factFields(k({ course: { ...course, seats: 1, price: ' ' } })), ['age', 'seats']);
  // Left empty, the age is the one FilmLab Ung is for (site.ts); a course can have its own
  assert.deepEqual(k({ course: { ...course, seats: 0, age: undefined } }).facts, ['Gratis', '13–20 år']);
  assert.equal(k({ course: { ...course, age: '16–20 år' } }).age, '16–20 år');
  assert.match(k({ course: { ...course, place: 'Arendal bibliotek' } }).place.map, /query=Arendal%20bibliotek$/);
});

test('signing up: open, full, closed', () => {
  const open = k({ course: { ...course, deadline: '2027-02-12' } }).signup;
  assert.equal(open.text, 'Meld deg på');
  assert.equal(open.href, '/kurs/pamelding/');   // the sign-up form
  assert.equal(k({}, false).signup.href, '/kurs/forhandsvisning/pamelding/');   // not published: its hidden copy
  assert.equal(open.status, 'Påmeldingen er åpen · frist fredag 12. februar');
  assert.equal(k({}).signup.status, 'Påmeldingen er åpen');   // no deadline
  const full = k({ course: { ...course, signup: 'full' } }).signup;
  assert.equal(full.text, 'Sett meg på venteliste');
  assert.equal(full.href, '/kurs/pamelding/');   // the same form, for the waiting list
  const closed = k({ course: { ...course, signup: 'closed' } });
  assert.deepEqual([closed.signup.text, closed.signup.href], ['Gi meg beskjed om neste kurs', '/neste-kurs/']);
  // The course a sign-up is for, as the server code reads it: from the course form, not from the page
  assert.deepEqual(forSignup(k({})), { name: 'Vinterkurs 2027, 22.–26. februar', waiting: false, open: true, age: '13–20 år', start: '2027-02-22' });
  assert.equal(forSignup(k({ course: { ...course, signup: 'full' } })).waiting, true);
  assert.equal(forSignup(closed).open, false);
  assert.equal(forSignup(k({}, false)).open, false);   // not published
  assert.equal(forSignup(k({ course: { ...course, start: undefined } }, false)).name, 'Vinterkurs 2027');   // no dates yet
});

test('the page between courses: no dates and no sign-up, a button to be told about the next course', () => {
  const p = b({ lead: ' Lag film. ' });
  assert.deepEqual([p.kind, p.name, p.lead, p.dates, p.short, p.time], ['between', 'Neste kurs', 'Lag film.', '', '', '']);
  assert.deepEqual(p.facts, ['Gratis', '13–20 år']);
  assert.deepEqual(p.place, home.place);
  assert.deepEqual([p.signup.text, p.signup.href, p.signup.status], ['Gi meg beskjed om neste kurs', '/neste-kurs/', 'Ingen kurs med påmelding akkurat nå']);
  assert.equal(p.top.signHead, 'Kommer snart');   // the sign's standard words; the course's are "Vises nå"
  assert.deepEqual(b({ age: '', price: undefined }).facts, ['13–20 år']);
  assert.deepEqual(factFields(p), ['price', 'age']);
});

test('elsewhere on the site: a button to the course, and the course in Kalender, only while /kurs/ shows it', () => {
  assert.equal(joinable(k({})), true);
  assert.equal(joinable(k({}, false)), false);
  assert.equal(joinable(k({ course: { ...course, signup: 'closed' } })), false);
  assert.equal(joinable(b({})), false);   // the page between courses has no course to join
  assert.deepEqual(toCourse(k({ course: { ...course, signup: 'full' } })), { text: 'Sett meg på venteliste', href: '/kurs/' });
  assert.deepEqual(asEvent(k({})), { start: '2027-02-22', end: '2027-02-26', title: 'Vinterkurs 2027', text: 'Fem dager.', time: '10–15',
    replacesStudio: false, image: top.image, alt: top.alt, href: '/kurs/', link: 'Meld deg på' });
  // Its picture in Kalender: the top's, unless one is chosen for the calendar (with its own description)
  const own = asEvent(k({ course: { ...course, image: '/src/assets/kurs/1_ide_0650.jpg', alt: ' To ved et bord. ' } }))!;
  assert.deepEqual([own.image, own.alt], ['/src/assets/kurs/1_ide_0650.jpg', 'To ved et bord.']);
  assert.equal(asEvent(k({ course: { ...course, signup: 'closed' } }))!.link, 'Les om kurset');
  assert.equal(asEvent(k({}, false)), null);
  assert.equal(asEvent(b({})), null);
});

test("Hjem's Kurs section links on to the course page only when its button doesn't already lead there", () => {
  assert.equal(readMore(null), null);   // /kurs/ shows nothing
  assert.equal(readMore(k({})), null);   // the button is "Meld deg på", to the course page
  assert.equal(readMore(k({ course: { ...course, signup: 'full' } })), null);
  assert.deepEqual(readMore(k({ course: { ...course, signup: 'closed' } })), { text: 'Les om kurset', href: '/kurs/' });
  assert.deepEqual(readMore(b({})), { text: 'Les mer om kursene', href: '/kurs/' });
});

test('a mistake in a form stops the build only when /kurs/ shows that page; the hidden page lists it instead', () => {
  assert.throws(() => check(k({ course: { ...course, end: '2027-02-20' } })), /the last day is before the first/);
  assert.throws(() => check(k({ course: { ...course, name: ' ' } })), /course form .* no name/);
  assert.throws(() => check(k({ top: { image: top.image } })), /no description/);
  assert.throws(() => check(k({ course: { ...course, start: undefined } })), /no first day/);
  assert.throws(() => check(k({ course: { ...course, image: '/src/assets/kurs/1_ide_0650.jpg' } })), /picture in the calendar has no description/);
  assert.throws(() => check(b({ name: '' })), /page between courses .* no headline/);
  assert.doesNotThrow(() => check(k({})));
  assert.doesNotThrow(() => check(null));   // the switch says "Ingenting ennå": nothing is shown
  // Not shown: the same mistakes are only listed, in Norwegian, for the hidden page
  const draft = k({ course: {}, top: {} }, false);
  assert.deepEqual(draft.problems.map(([, no]) => no), ['kurset mangler navn', 'første dag mangler', 'bildet eller flyeren øverst mangler', 'bildet øverst mangler beskrivelse']);
  assert.deepEqual(b({ name: undefined }, false).problems.map(([, no]) => no), ['overskriften mangler']);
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
});

test('both pages read their parts the same way; a broken part stops the build only in the page /kurs/ shows', () => {
  const sections = [{ _block: 'text', title: 'Hei' }, { _block: 'photos', photos: [{ image: '/src/assets/a.jpg' }] }];
  assert.deepEqual(k({ sections }).sections.parts.map(p => p.kind), ['text', 'photos']);
  assert.deepEqual(b({ sections }).sections.parts.map(p => p.kind), ['text', 'photos']);
  assert.throws(() => check(k({ sections })), /course form .* part 2 \(photos\): photo 1 has no description/);
  assert.throws(() => check(b({ sections })), /page between courses .* part 2 \(photos\)/);
  assert.deepEqual(k({ sections }, false).problems.map(([, no]) => no), ['Del 2, Bilder: bilde 1 mangler beskrivelse']);
  assert.deepEqual(k({}).sections, { parts: [], notes: [], problems: [], images: [] });   // a form saved before the parts existed
});
