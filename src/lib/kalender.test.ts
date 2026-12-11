// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { month, html, soon, earlier } from './kalender.ts';
import type { Activities } from './aktiviteter.ts';

const data: Activities = { studio: { days: [2, 4], from: 14, to: 18 }, events: [], closed: [] };
const kurs = { start: '2027-02-22', end: '2027-02-26', title: 'Vinterferiekurs', text: 'Fem dager.', time: '10–15', signup: true };
const mon = new Date(2026, 10, 16, 12);   // Monday 16 November 2026
const cell = (m: ReturnType<typeof month>, n: number) => m.cells[n - 1];
const page = (m: ReturnType<typeof month>) => html(m, { email: 'post@example.no', images: { 'fest.jpg': { small: '/s.webp', big: '/b.webp', w: 480, h: 684 } } });

test('a plain month: Tuesdays and Thursdays from today on', () => {
  const m = month(data, 2026, 10, mon);
  assert.equal(m.title, 'november 2026');
  assert.equal(m.lead, 6);   // 1 November 2026 is a Sunday: six empty squares before it
  assert.equal(m.cells.length, 30);
  assert.deepEqual(m.rows.map(r => r.key), ['2026-11-17', '2026-11-19', '2026-11-24', '2026-11-26']);
  assert.equal(cell(m, 12).state, 'past');   // a Thursday gone by: no link
  assert.equal(cell(m, 12).to, undefined);
  assert.equal(cell(m, 16).today, true);
  assert.deepEqual(cell(m, 17), { n: 17, today: false, state: 'studio', to: '2026-11-17', label: 'tirsdag 17. november: Åpent studio' });
  assert.equal(cell(m, 18).state, '');
});

test('the month number may run past December', () => {
  assert.equal(month(data, 2026, 12, mon).title, 'januar 2027');
  assert.equal(month(data, 2026, 12, mon).rows[0].key, '2027-01-05');   // Friday 1 January is not a studio day
});

test('shut days stay in the list, with the reason', () => {
  const m = month({ ...data, closed: [{ start: '2026-12-21', end: '2027-01-03', why: 'juleferie' }] }, 2026, 11, mon);
  assert.equal(cell(m, 22).state, 'off');
  assert.equal(cell(m, 22).label, 'tirsdag 22. desember: Åpent studio er stengt');
  assert.deepEqual(m.rows.find(r => r.key === '2026-12-22')!.entries, [{ kind: 'studio', time: '14–18', off: 'juleferie' }]);
  assert.match(page(m).list, /<div class="it off"><h3>Åpent studio<\/h3><p class="when">14–18<\/p><p>Stengt: juleferie<\/p>/);
  // A public holiday needs no entry: Maundy Thursday 2027
  const easter = month(data, 2027, 2, mon).rows.find(r => r.key === '2027-03-25')!.entries[0];
  assert.deepEqual(easter, { kind: 'studio', time: '14–18', off: 'skjærtorsdag' });
});

test('an event over several days is listed once, and every one of its days links to that row', () => {
  const m = month({ ...data, events: [kurs] }, 2027, 1, mon);
  assert.deepEqual(m.rows.filter(r => r.entries.some(x => x.kind === 'event')).map(r => r.key), ['2027-02-22']);
  assert.equal(cell(m, 22).state, 'event');
  assert.equal(cell(m, 24).to, '2027-02-22');   // Wednesday: only the course is on
  assert.equal(cell(m, 23).to, '2027-02-23');   // Tuesday: Åpent studio has its own row that day
  assert.equal(cell(m, 23).label, 'tirsdag 23. februar: Vinterferiekurs, Åpent studio');
  assert.match(page(m).list, /<h3>Vinterferiekurs<\/h3><p class="when">22\.–26\. feb · 10–15<\/p><p>Fem dager\.<\/p><a class="btn" href="mailto:post@example\.no\?subject=P%C3%A5melding%3A%20Vinterferiekurs">/);
  // Half-way through the course, it is listed on today
  const wed = month({ ...data, events: [kurs] }, 2027, 1, new Date(2027, 1, 24, 9));
  assert.equal(wed.rows[0].key, '2027-02-24');
  assert.equal(wed.rows[0].entries[0].kind, 'event');
});

test('an event with a page of its own (the published course) leads to that page instead of an e-mail', () => {
  const m = month({ ...data, events: [{ ...kurs, href: '/kurs/', link: 'Sett meg på venteliste' }] }, 2027, 1, mon);
  assert.match(page(m).list, /<p>Fem dager\.<\/p><a class="btn" href="\/kurs\/">Sett meg på venteliste <span aria-hidden="true">→<\/span><\/a>/);
  assert.doesNotMatch(page(m).list, /mailto:/);
});

test('an event can take the place of Åpent studio, and show a picture', () => {
  const fest = { start: '2026-12-01', title: 'Julefest', text: 'Fest.', time: '16.30–18', replacesStudio: true, image: 'fest.jpg', alt: 'Et juletre.' };
  const m = month({ ...data, events: [fest] }, 2026, 11, mon);
  assert.deepEqual(m.rows[0].entries.map(x => x.kind), ['event']);   // Tuesday 1 December: no Åpent studio row
  assert.equal(cell(m, 1).label, 'tirsdag 1. desember: Julefest');
  assert.equal(m.rows[1].key, '2026-12-03');
  assert.match(page(m).list, /<p>Fest\.<\/p><a class="pic" href="\/b\.webp"><img src="\/s\.webp" width="480" height="684" alt="Et juletre\."/);
});

test('text typed by an editor cannot become HTML', () => {
  const m = month({ ...data, events: [{ start: '2026-11-18', title: 'Film & <pizza>', text: 'Kl. "18"' }] }, 2026, 10, mon);
  const h = page(m);
  assert.match(h.list, /<h3>Film &#38; &#60;pizza&#62;<\/h3><p>Kl\. &#34;18&#34;<\/p>/);   // one day, no hours: no "when" line
  assert.match(h.grid, /aria-label="onsdag 18\. november: Film &#38; &#60;pizza&#62;"/);
});

test('the last days of a month with nothing left say so, and offer the next month', () => {
  assert.match(page(month(data, 2026, 10, new Date(2026, 10, 27, 9))).list, /Ikke mer i kalenderen denne måneden\. <button[^>]*>Se desember →/);
  assert.equal(month(data, 2026, 11, mon).next, 'januar');
});

test('the events still to come are listed whatever the month, soonest first, each with a link to its own row', () => {
  const fest = { start: '2026-12-01', title: 'Julefest', text: 'Fest.', time: '16.30–18' }, gone = { start: '2026-11-10', title: 'Forbi', text: '' };
  const all = { ...data, events: [kurs, gone, fest] };
  assert.equal(soon(all, mon),
    '<li><a href="#d-2026-12-01"><span><time datetime="2026-12-01">tir 1. des</time> · 16.30–18</span><b>Julefest</b></a></li>'
    + '<li><a href="#d-2027-02-22"><span><time datetime="2027-02-22">22.–26. feb</time> · 10–15</span><b>Vinterferiekurs</b></a></li>');
  assert.doesNotMatch(soon(all, mon, false), /href/);   // the page as built: no links, the rows of other months are not there yet
  assert.match(soon(all, new Date(2027, 1, 24, 9)), /^<li><a href="#d-2027-02-24">/);   // half-way through the course: its row is on today
  assert.equal(soon(data, mon), '');
});

// "Tidligere arrangementer": what is over, latest first, at most six, only those with a picture (a day the studio is open as usual has none)
test('the events that are over: latest first, six at most, only with a picture, each its picture, name and dates with the year', () => {
  const links = { email: 'post@example.no', images: Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'fest'].map(n => [`${n}.jpg`, { small: `/${n}-s.webp`, big: `/${n}-b.webp`, w: 480, h: 684 }])) };
  const at = (start: string, title: string, image?: string, end?: string) => ({ start, title, text: 'Fem dager <b>.', ...(end ? { end } : {}), ...(image ? { image, alt: `${title} <plakat>` } : {}) });
  const events = [at('2026-12-01', 'Julefest', 'fest.jpg'), at('2026-12-24', 'Åpent på julaften'), at('2027-02-22', 'Vinterkurs 2027', 'a.jpg', '2027-02-26'),
    at('2026-10-05', 'Høstkurs', 'b.jpg', '2026-10-09'), at('2026-06-01', 'Sommerfest', 'c.jpg'), at('2026-04-01', 'Påske', 'd.jpg'),
    at('2026-03-01', 'Mars', 'e.jpg'), at('2026-02-01', 'Februar', 'f.jpg'), at('2026-01-01', 'Januar', 'g.jpg')];
  const titles = (h: string) => [...h.matchAll(/<h3>(.*?)<\/h3>/g)].map(m => m[1]);
  // On 27 February 2027: the course just over comes first; "Åpent på julaften" has no picture; the seventh latest is left out
  const h = earlier({ ...data, events }, links, new Date(2027, 1, 27, 9));
  assert.deepEqual(titles(h), ['Vinterkurs 2027', 'Julefest', 'Høstkurs', 'Sommerfest', 'Påske', 'Mars']);
  assert.match(h, /<li><a class="pic" href="\/a-b\.webp" data-text="Fem dager &#60;b&#62;\."><img src="\/a-s\.webp" width="480" height="684" alt="Vinterkurs 2027 &#60;plakat&#62;" loading="lazy" decoding="async"><span class="sr"> Vis større<\/span><\/a><h3>Vinterkurs 2027<\/h3><p><time datetime="2027-02-22">22\.–26\. feb 2027<\/time><\/p><\/li>/);
  assert.match(h, /<time datetime="2026-12-01">1\. des 2026<\/time>/);
  // On the course's last day it is not over yet; before anything is over there is nothing
  assert.deepEqual(titles(earlier({ ...data, events }, links, new Date(2027, 1, 26, 23))).slice(0, 1), ['Julefest']);
  assert.equal(earlier({ ...data, events: [at('2027-02-22', 'Vinterkurs 2027', 'a.jpg')] }, links, new Date(2027, 1, 22, 9)), '');
});

// In Klipperommet's room every word on the page says its field (n: its number in the form's list); on the site none does
test('in the room, an event\'s words and a closed day\'s reason say their field; a holiday and the course, which have none there, do not', () => {
  const links = { email: 'post@example.no', images: { 'a.jpg': { small: '/s', big: '/b', w: 1, h: 1 } } };
  const d: Activities = { studio: { days: [2, 4], from: 14, to: 18 }, events: [{ n: 4, start: '2026-12-08', end: '2026-12-09', time: '10–15', title: 'Fest', text: 'Kom!', image: 'a.jpg' },
    { start: '2026-12-14', title: 'Kurset', text: '', href: '/kurs/', side: 'kurset' }], closed: [{ n: 2, start: '2026-12-22', end: '2027-01-03', why: 'juleferie' }, { n: 3, start: '2026-12-15' }] };
  const h = html(month(d, 2026, 11, mon), links).list;
  assert.deepEqual([...h.matchAll(/data-felt="([^"]+)"/g)].map(m => m[1]), ['/events.4.title', '/events.4.time', '/events.4.text', '/events.4.image',
    '/closed.3.start', ...Array(4).fill('/closed.2.why')]);
  assert.match(h, /<div class="it" data-side="kurset"><h3>Kurset/);
  assert.match(soon(d, mon), /<span data-felt="\/events\.4\.time"><time datetime="2026-12-08" data-felt="\/events\.4\.start">/);
  assert.match(earlier(d, links, new Date(2027, 5, 1)), /<h3 data-felt="\/events\.4\.title">/);
  const { n: _, ...plainEvent } = d.events[0];
  assert.doesNotMatch(html(month({ ...d, events: [plainEvent], closed: [] }, 2026, 11, mon), links).list, /data-felt|data-side/);
});
