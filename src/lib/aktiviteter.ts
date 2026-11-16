// What is on, and when. The facts live in src/data/aktiviteter.json:
//   studio: the weekdays Åpent studio is open (0 = Sunday … 6 = Saturday) and its hours
//   events: special things, e.g. { "start": "2027-02-22", "end": "2027-02-26", "title": "Vinterferiekurs", "text": "Fem dager med manus, opptak og klipp." }
//   closed: periods Åpent studio is shut, e.g. { "start": "2026-12-21", "end": "2027-01-03" }
// Norwegian public holidays are worked out here, so the site never shows "open" on those days even if nobody enters them.
// Dates are plain calendar days ('YYYY-MM-DD'), read in the visitor's own time zone.

export interface Span { start: string; end?: string }
export interface Event extends Span { title: string; text: string }
export interface Activities { studio: { days: number[]; from: number; to: number }; events: Event[]; closed: Span[] }
export type Item = { kind: 'studio'; start: string } | ({ kind: 'event' } & Event);

export const DAYS = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
export const DAYS_LONG = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
export const MONTHS = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];

export const hours = ({ studio }: Activities) => `${studio.from}–${studio.to}`;

const day = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const within = (k: string, x: Span) => k >= x.start && k <= (x.end ?? x.start);

// Easter Sunday (the standard church-calendar sum); the movable holidays are counted from it.
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
// Norway's public holidays in one year: five fixed dates, and seven counted from Easter Sunday
// (Maundy Thursday −3, Good Friday −2, Easter Sunday, Easter Monday +1, Ascension Day +39, Whit Sunday +49, Whit Monday +50).
export function holidays(y: number) {
  const e = easter(y);
  return new Set([`${y}-01-01`, `${y}-05-01`, `${y}-05-17`, `${y}-12-25`, `${y}-12-26`, ...[-3, -2, 0, 1, 39, 49, 50].map(n => key(addDays(e, n)))]);
}

export const isClosed = (data: Activities, d: Date) => holidays(d.getFullYear()).has(key(d)) || data.closed.some(c => within(key(d), c));

// The next n things from "now": special events first (rarer, and they matter more), then the coming Åpent studio days.
// After closing time, today's Åpent studio is over.
export function upcoming(data: Activities, n: number, now = new Date()): Item[] {
  const today = key(now);
  const out: Item[] = data.events.filter(e => (e.end ?? e.start) >= today).sort((a, b) => a.start.localeCompare(b.start)).slice(0, n - 1)
    .map(e => ({ kind: 'event', ...e }));
  for (let d = addDays(now, now.getHours() >= data.studio.to ? 1 : 0), i = 0; out.length < n && i < 366; d = addDays(d, 1), i++)
    if (data.studio.days.includes(d.getDay()) && !isClosed(data, d)) out.push({ kind: 'studio', start: key(d) });
  return out;
}

// What a ticket's stub shows: 'tir', '17.', 'nov', or for several days 'man–fre', '22.–26.', 'feb'
export function label(x: Span) {
  const s = day(x.start), e = x.end && x.end !== x.start ? day(x.end) : null;
  return { wd: e ? `${DAYS[s.getDay()]}–${DAYS[e.getDay()]}` : DAYS[s.getDay()], d: e ? `${s.getDate()}.–${e.getDate()}.` : `${s.getDate()}.`, m: MONTHS[s.getMonth()] };
}
