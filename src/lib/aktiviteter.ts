// What is on, and when. The facts live in src/data/aktiviteter.json:
//   studio: the weekdays Åpent studio is open (by name: "tirsdag") and its hours
//   events: special things, e.g. { "start": "2027-02-22", "end": "2027-02-26", "title": "Vinterferiekurs", "text": "Fem dager med manus, opptak og klipp." }
//           Optional: "time": "10–15" (the hours), "signup": true (Kalender shows a "Meld deg på" button),
//           "replacesStudio": true (no Åpent studio on the event's days: the event is there in its place),
//           "image": "/src/assets/kalender/julefest_2026.jpg" (a picture, shown in Kalender) with "alt" (what the picture shows, in words).
//           The published course (src/lib/kurs.ts) joins the events by itself, with "href" (its own page) and "link" (the button's words).
//           Kept when they are over: the latest with a picture are Kalender's "Tidligere arrangementer" (kalender.ts). A course is added to
//           them by itself the night after its last day (src/lib/kursslutt.ts).
//   closed: periods Åpent studio is shut, e.g. { "start": "2026-12-21", "end": "2027-01-03", "why": "juleferie" } ("why" is optional)
// Norwegian public holidays are worked out here, so the site never shows "open" on those days even if nobody enters them.
// Dates are plain calendar days ('YYYY-MM-DD'), read in the visitor's own time zone.

export interface Span { start: string; end?: string }
// In Klipperommet's room only: n, its number in the form's list, so each word on the page can say its field (kalender.ts, felt); side, the
// room's page that has it, for the course
export interface Event extends Span { n?: number; side?: string; title: string; text: string; time?: string; signup?: boolean; replacesStudio?: boolean; image?: string; alt?: string; href?: string; link?: string }
export interface Closed extends Span { n?: number; why?: string }
export interface Activities { studio: { days: number[]; from: number; to: number }; events: Event[]; closed: Closed[] }
export type Item = { kind: 'studio'; start: string } | ({ kind: 'event' } & Event);

export const DAYS = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
export const DAYS_LONG = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
export const MONTHS = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];
export const MONTHS_LONG = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];

// The content file as it is stored. The editing tool (.pages.yml) leaves out whatever is empty: a file with no events
// has no "events" at all. tidy() gives the rest of the code what it counts on: weekdays as numbers (0 = Sunday … 6 = Saturday,
// as JavaScript counts them), in the order of the week, and lists that are always there.
export interface Stored { studio: { days: string[]; from: number; to: number }; events?: Event[]; closed?: Closed[] }
export const tidy = ({ studio, events = [], closed = [] }: Stored): Activities =>
  ({ studio: { ...studio, days: studio.days.map(d => DAYS_LONG.indexOf(d)).filter(d => d >= 0).sort() }, events: events.map(oneDay), closed: closed.map(oneDay) });
// "Siste dag" left empty: the tool leaves it out, Klipperommet stores it as ""
const oneDay = <T extends Span>(x: T) => x.end === '' ? { ...x, end: undefined } : x;

// A draft of it, from Klipperommet: perhaps not finished. What has no first day yet can be on no day, so it is left out; a name missing is
// said. felt: in the room's drawing, each with its number (n).
export function drafted({ studio, events, closed }: Partial<Stored>, felt = false): Activities {
  const dated = <T extends Span>(list: T[] = []) => list.map((x, n) => ({ ...x, ...(felt && { n }) })).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.start ?? ''));
  return tidy({ studio: { days: studio?.days ?? [], from: studio?.from ?? 0, to: studio?.to ?? 0 }, closed: dated(closed),
    events: dated(events).map(e => ({ ...e, title: e.title?.trim() || 'Navnet mangler', text: e.text ?? '' })) });
}

// Åpent studio's weekdays in a sentence: 'tirsdag og torsdag', 'tirsdag, onsdag og torsdag'
export const weekdays = ({ studio }: Activities, names = DAYS_LONG) => studio.days.map(d => names[d]).join(', ').replace(/, (?=[^,]*$)/, ' og ');
export const hours = ({ studio }: Activities) => `${studio.from}–${studio.to}`;

export const day = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const within = (k: string, x: Span) => k >= x.start && k <= (x.end ?? x.start);

// '22.–26. feb', across two months '28. feb–3. mar', one day '22. feb'. With MONTHS_LONG: '22.–26. februar'.
export function dates({ start, end }: Span, months = MONTHS) {
  const s = day(start), e = day(end ?? start);
  if (key(s) === key(e)) return `${s.getDate()}. ${months[s.getMonth()]}`;
  return `${s.getDate()}.${s.getMonth() === e.getMonth() ? '' : ` ${months[s.getMonth()]}`}–${e.getDate()}. ${months[e.getMonth()]}`;
}

// Easter Sunday (the standard church-calendar sum); the movable holidays are counted from it.
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
// Norway's public holidays in one year, date → name: seven counted from Easter Sunday, then five fixed dates
// (the fixed ones last, so when two fall on the same day the calendar says "17. mai").
export function holidays(y: number) {
  const e = easter(y), at = (n: number) => key(addDays(e, n));
  return new Map([
    [at(-3), 'skjærtorsdag'], [at(-2), 'langfredag'], [at(0), 'første påskedag'], [at(1), 'andre påskedag'],
    [at(39), 'Kristi himmelfartsdag'], [at(49), 'første pinsedag'], [at(50), 'andre pinsedag'],
    [`${y}-01-01`, 'første nyttårsdag'], [`${y}-05-01`, '1. mai'], [`${y}-05-17`, '17. mai'], [`${y}-12-25`, 'første juledag'], [`${y}-12-26`, 'andre juledag'],
  ]);
}

// Is Åpent studio on that weekday, with no event in its place? (Whether it is shut that day is a separate question: closedWhy.)
export const studioDay = (data: Activities, d: Date) =>
  data.studio.days.includes(d.getDay()) && !data.events.some(e => e.replacesStudio && within(key(d), e));

// The closed period a day is in, if any
export const closedOn = (data: Activities, d: Date) => data.closed.find(c => within(key(d), c));
// Why Åpent studio is shut on a day: the holiday's name, or the closed period's "why" ('' if none was written). null = not shut.
export function closedWhy(data: Activities, d: Date) {
  const k = key(d), c = closedOn(data, d);
  return holidays(d.getFullYear()).get(k) ?? (c ? c.why ?? '' : null);
}

// The special events still to come (or still going on), soonest first
export function coming(data: Activities, now = new Date()) {
  const today = key(now);
  return data.events.filter(e => (e.end ?? e.start) >= today).sort((a, b) => a.start.localeCompare(b.start));
}

// The next n things from "now": special events first (rarer, and they matter more), then the coming Åpent studio days.
// After closing time, today's Åpent studio is over.
export function upcoming(data: Activities, n: number, now = new Date()): Item[] {
  const out: Item[] = coming(data, now).slice(0, n - 1).map(e => ({ kind: 'event', ...e }));
  for (let d = addDays(now, now.getHours() >= data.studio.to ? 1 : 0), i = 0; out.length < n && i < 366; d = addDays(d, 1), i++)
    if (studioDay(data, d) && closedWhy(data, d) === null) out.push({ kind: 'studio', start: key(d) });
  return out;
}

// What a ticket's stub shows: 'tir', '17.', 'nov', or for several days 'man–fre', '22.–26.', 'feb'
export function label(x: Span) {
  const s = day(x.start), e = x.end && x.end !== x.start ? day(x.end) : null;
  return { wd: e ? `${DAYS[s.getDay()]}–${DAYS[e.getDay()]}` : DAYS[s.getDay()], d: e ? `${s.getDate()}.–${e.getDate()}.` : `${s.getDate()}.`, m: MONTHS[s.getMonth()] };
}
