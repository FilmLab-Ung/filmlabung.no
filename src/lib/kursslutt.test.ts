// Run with: npm test
// When a course is over (kursslutt.ts): the nightly look, against a stand-in for GitHub holding the four files. The course pages are the
// checks' practice pages (checks/ovingssider/), so a real edit to the live ones never fails this. The course there: Vinterkurs 2027,
// 22.–26. februar, 10–15, its picture in the calendar the top's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { afterCourse, today, FILES } from './kursslutt.ts';
import { form, breaks, type Config } from './regler.ts';
import type { Change } from './github.ts';

const config: Config = parse(readFileSync('.pages.yml', 'utf8'));
const course = JSON.parse(readFileSync('checks/ovingssider/kurs.json', 'utf8')), between = JSON.parse(readFileSync('checks/ovingssider/mellom-kursene.json', 'utf8'));
const julefest = { start: '2026-12-01', title: 'Julefest', time: '16.30–18', replacesStudio: true, text: 'Bli med på julefest!', image: '/src/assets/kalender/julefest_2026.jpg', alt: 'Plakat.' };
const events = { studio: { days: ['tirsdag', 'torsdag'], from: 14, to: 18 }, events: [julefest], closed: [] };
const layout = (data: object) => `${JSON.stringify(data, null, 2)}\n`;
const V = (c: string) => c.repeat(40);
// After the course's last day (Friday 26 February 2027): 00:30 on the Saturday in Norway is 23:30 on the Friday in UTC
const OVER = new Date('2027-02-26T23:30:00Z'), LAST_DAY = new Date('2027-02-26T22:59:00Z');

// GitHub, played: main with these files (each its own version), and what was committed, with its words
function github(files: Partial<Record<keyof typeof FILES, object>> = {}, answer: 'utdatert' | null = null) {
  const there = { show: { show: 'course' }, course, between, events, ...files }, read: string[] = [];
  const versions = { show: V('a'), course: V('b'), between: V('c'), events: V('d') };
  const saved: { changes: Change[]; note: string }[] = [];
  return { read, saved, saver: {
    read: async (file: string) => {
      read.push(file);
      const key = (Object.keys(FILES) as (keyof typeof FILES)[]).find(k => FILES[k] === file)!;
      return { text: layout(there[key]), version: versions[key] };
    },
    commit: async (changes: Change[], note: string) => { saved.push({ changes, note }); return answer ?? { commit: V('m') }; },
  } };
}
const written = (saved: { changes: Change[] }, file: string) => JSON.parse(saved.changes.find(c => c.file === file)!.text!);

test("today is Norway's, whatever the time zone the code runs in", () => {
  assert.equal(today(LAST_DAY), '2027-02-26');                          // 23:59 in Norway
  assert.equal(today(OVER), '2027-02-27');                              // 00:30 in Norway
  assert.equal(today(new Date('2027-06-30T22:30:00Z')), '2027-07-01');   // summer time: 00:30 in Norway
});

test('nothing is done while /kurs/ shows no course: only the switch is read', async () => {
  for (const show of ['none', 'between']) {
    const gh = github({ show: { show } });
    assert.match(await afterCourse(gh.saver, OVER), /Nothing to do/);
    assert.deepEqual([gh.read, gh.saved], [[FILES.show], []]);
  }
});

test('nothing is done on the last day of the course, to its very end, nor before it', async () => {
  for (const now of [LAST_DAY, new Date('2027-02-20T12:00:00Z'), new Date('2026-12-08T01:00:00Z')]) {
    const gh = github();
    assert.match(await afterCourse(gh.saver, now), /not over/, now.toISOString());
    assert.deepEqual(gh.saved, []);
  }
});

test('the night after the last day: /kurs/ switched to the page between courses, and the course added to the events, in one save', async () => {
  const gh = github();
  assert.match(await afterCourse(gh.saver, OVER), /switched to the page between courses, the course added/);
  const [save] = gh.saved;
  // The switch named first: the commit, and a notice if the checks stop it, are named by its form ("Kurssiden: hva vises")
  assert.deepEqual(save.changes.map(c => [c.file, c.version]), [[FILES.show, V('a')], [FILES.events, V('d')]], 'each held to the version read');
  assert.deepEqual(written(save, FILES.show), { show: 'between' });
  const after = written(save, FILES.events);
  assert.deepEqual(after, { ...events, events: [julefest, { start: '2027-02-22', end: '2027-02-26', title: 'Vinterkurs 2027', time: '10–15',
    text: 'Fem dager. Én kortfilm. Premiere på fredag.', image: '/src/assets/kursside/jente_kamera.jpg', alt: 'Ei jente i profil holder et kamera.' }] });
  // Laid out as the editing tool lays out its files, and nothing in it the tool would refuse or lose at its next save there
  assert.equal(save.changes[1].text, layout(after));
  assert.deepEqual(breaks(after.events, form(config, 'aktiviteter').fields!.find(f => f.name === 'events')!), []);
  assert.equal(save.note, 'Kurset «Vinterkurs 2027» (22.–26. februar) er over. filmlabung.no/kurs/ viser nå siden mellom kursene. '
    + 'Kurset er lagt til i kalenderen, under Tidligere arrangementer. Gjort av nettsiden selv, om natten.');
  // The course page itself is left as it is, for the next course to start from
  assert.ok(!save.changes.some(c => c.file === FILES.course || c.file === FILES.between));
});

test("a one-day course with no hours, and a picture chosen for the calendar: only the fields it has; Kalender's other fields kept", async () => {
  const oneDay = { ...course, course: { ...course.course, start: '2027-02-22', end: '', time: '', image: '/src/assets/kalender/plakat.jpg', alt: 'En plakat.' } };
  const gh = github({ course: oneDay, events: { studio: events.studio } });   // no events or closed days: the tool leaves an empty list out
  await afterCourse(gh.saver, new Date('2027-02-23T08:00:00Z'));
  assert.deepEqual(written(gh.saved[0], FILES.events), { studio: events.studio, events: [{ start: '2027-02-22', title: 'Vinterkurs 2027',
    text: 'Fem dager. Én kortfilm. Premiere på fredag.', image: '/src/assets/kalender/plakat.jpg', alt: 'En plakat.' }] });
  assert.match(gh.saved[0].note, /\(22\. februar\) er over/);
});

test('a course already among the events (added by hand) is not added again; the switch still goes', async () => {
  const gh = github({ events: { ...events, events: [julefest, { start: '2027-02-22', title: 'Vinterkurs 2027', text: 'Skrevet for hånd.' }] } });
  assert.match(await afterCourse(gh.saver, OVER), /switched to the page between courses \(/);
  assert.deepEqual(gh.saved[0].changes.map(c => c.file), [FILES.show]);
  assert.doesNotMatch(gh.saved[0].note, /lagt til/);
});

test("a page between courses that can't be shown: /kurs/ shows nothing, rather than a build that stops and leaves the course up", async () => {
  const gh = github({ between: { ...between, top: { ...between.top, image: '' } } });
  assert.match(await afterCourse(gh.saver, OVER), /switched to nothing/);
  assert.deepEqual(written(gh.saved[0], FILES.show), { show: 'none' });
  assert.match(gh.saved[0].note, /viser nå ingenting: siden mellom kursene kan ikke vises slik den er nå/);
});

test('a course on main with mistakes (so not live as it is) is left alone', async () => {
  const gh = github({ course: { ...course, course: { ...course.course, start: '' } } });
  assert.match(await afterCourse(gh.saver, OVER), /Nothing done: the course on \/kurs\/ has mistakes/);
  assert.deepEqual(gh.saved, []);
});

test('saved on main in between: nothing is saved, and the next run asks again', async () => {
  const gh = github({}, 'utdatert');
  assert.match(await afterCourse(gh.saver, OVER), /Nothing saved: saved on main in between/);
});
