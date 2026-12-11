// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { holidays, upcoming, label, tidy, drafted, coming, type Activities } from './aktiviteter.ts';

const data: Activities = { studio: { days: [2, 4], from: 14, to: 18 }, events: [], closed: [] };
const starts = (d: Activities, now: Date, n = 3) => upcoming(d, n, now).map(x => x.start);

test('the content file as the editing tool saves it: weekdays by name in any order, empty lists left out', () => {
  assert.deepEqual(tidy({ studio: { days: ['torsdag', 'tirsdag'], from: 14, to: 18 } }), data);
});

test('public holidays: fixed dates and the ones counted from Easter', () => {
  const h = holidays(2027);   // Easter Sunday 2027 is 28 March
  for (const d of ['2027-01-01', '2027-03-25', '2027-03-26', '2027-03-28', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-16', '2027-05-17', '2027-12-25', '2027-12-26'])
    assert.ok(h.has(d), d);
  assert.equal(h.size, 11);   // 17 May 2027 is also Whit Monday, so two of the twelve fall on one date
  assert.ok(holidays(2026).has('2026-04-02'));   // Maundy Thursday 2026
});

test('the next Åpent studio days are Tuesdays and Thursdays', () => {
  assert.deepEqual(starts(data, new Date(2026, 10, 16, 12)), ['2026-11-17', '2026-11-19', '2026-11-24']);   // a Monday
});

test('today counts until closing time, then it is over', () => {
  assert.equal(starts(data, new Date(2026, 10, 17, 17, 59))[0], '2026-11-17');
  assert.equal(starts(data, new Date(2026, 10, 17, 18, 0))[0], '2026-11-19');
});

test('public holidays and closed periods are skipped', () => {
  assert.deepEqual(starts(data, new Date(2027, 2, 22, 9)), ['2027-03-23', '2027-03-30', '2027-04-01']);   // Maundy Thursday 25 March skipped
  const xmas = { ...data, closed: [{ start: '2026-12-21', end: '2027-01-03' }] };
  assert.deepEqual(starts(xmas, new Date(2026, 11, 18, 9)), ['2027-01-05', '2027-01-07', '2027-01-12']);
});

test('an event can take the place of Åpent studio on its days', () => {
  const fest = { start: '2026-12-01', title: 'Julefest', text: 'Fest.', replacesStudio: true };
  assert.deepEqual(upcoming({ ...data, events: [fest] }, 3, new Date(2026, 10, 30, 9)).map(x => `${x.kind} ${x.start}`), ['event 2026-12-01', 'studio 2026-12-03', 'studio 2026-12-08']);
});

test('events come first, but never fill every ticket', () => {
  const ev = { start: '2027-02-22', end: '2027-02-26', title: 'Vinterferiekurs', text: 'Fem dager.' };
  const list = upcoming({ ...data, events: [ev, { ...ev, start: '2020-01-01', end: '2020-01-02' }] }, 3, new Date(2026, 10, 16, 12));
  assert.deepEqual(list.map(x => x.kind), ['event', 'studio', 'studio']);
  assert.deepEqual(label(ev), { wd: 'man–fre', d: '22.–26.', m: 'feb' });
  assert.deepEqual(label({ start: '2026-11-17' }), { wd: 'tir', d: '17.', m: 'nov' });
});

test('"Siste dag" emptied in Klipperommet, stored as "": one day, still to come', () => {
  const d = tidy({ studio: { days: [], from: 14, to: 18 }, events: [{ start: '2026-12-24', end: '', title: 'Julaften', text: '' }], closed: [{ start: '2026-12-29', end: '' }] });
  assert.deepEqual(coming(d, new Date(2026, 11, 24, 9)).map(e => e.title), ['Julaften']);
  assert.deepEqual(starts({ ...data, closed: d.closed }, new Date(2026, 11, 29, 9), 1), ['2026-12-31']);
});

test('a draft not finished: what has no first day is left out, a missing name is said, and in the room each keeps its number in the form\'s list', () => {
  const draft = { events: [{ title: 'Uten dato', text: '' }, { start: '2026-12-24' }, { start: '2026-12', title: 'Halv dato' }], closed: [{}, { start: '2026-12-21' }] } as unknown as Parameters<typeof drafted>[0];
  assert.deepEqual(drafted(draft), { studio: { days: [], from: 0, to: 0 }, events: [{ start: '2026-12-24', title: 'Navnet mangler', text: '' }], closed: [{ start: '2026-12-21' }] });
  const room = drafted(draft, true);
  assert.deepEqual([room.events[0].n, room.closed[0].n], [1, 1]);
  assert.deepEqual(drafted({}), { studio: { days: [], from: 0, to: 0 }, events: [], closed: [] });
});
