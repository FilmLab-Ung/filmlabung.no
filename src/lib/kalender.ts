// The Kalender page. One month: which days go in the grid, which go in the list, and the HTML for both.
// And above the month, the courses and events still to come, whatever month they are in.
// The same code runs twice: when the site is built (so the page arrives with a month already in it) and in the
// visitor's browser (so "today" is the visitor's own today, and the arrows can change month).
import { DAYS, DAYS_LONG, MONTHS, MONTHS_LONG, hours, day, key, within, dates, closedOn, closedWhy, studioDay, coming, type Activities, type Event } from './aktiviteter.ts';

const STUDIO = 'Åpent studio';

// One thing on one day. Åpent studio carries its hours and, when it is shut that day, the reason ("off"; null = open); and the number of the
// closed period in the form's list (n), in Klipperommet's room.
export type Entry = ({ kind: 'event' } & Event) | { kind: 'studio'; time: string; off: string | null; n?: number };
// A day in the grid. state: what the square looks like. to: the list row it links to (days with nothing on, and days gone by, link nowhere).
export interface Cell { n: number; state: 'past' | 'event' | 'studio' | 'off' | ''; today: boolean; to?: string; label?: string }
export interface Row { key: string; entries: Entry[] }
export interface Month { title: string; next: string; lead: number; cells: Cell[]; rows: Row[] }   // next: the name of the month after

// What the rows link to, worked out when the site is built: where a sign-up goes, and each event picture (by its name in the content file)
// in two sizes, with the small one's width and height.
export interface Links { email: string; images: Record<string, { small: string; big: string; w: number; h: number }> }

// m counts from 0 and may run past 11 ("this month + 3"): the year follows.
export function month(data: Activities, y: number, m: number, now = new Date()): Month {
  const first = new Date(y, m, 1), today = key(now);
  const days = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1));
  // The list starts today (or on the 1st, in a coming month). Something over several days is listed once:
  // on its first day, or on the first day in the list if it began before that.
  const from = key(first) < today ? today : key(first), listedOn = (e: Event) => e.start < from ? from : e.start;
  // A holiday in a closed period goes by the holiday's name, which is in no field
  const shut = (d: Date) => { const off = closedWhy(data, d), c = closedOn(data, d); return { off, ...(c?.n !== undefined && off === (c.why ?? '') && { n: c.n }) }; };
  const on = (d: Date): Entry[] => [
    ...data.events.filter(e => within(key(d), e)).map(e => ({ kind: 'event' as const, ...e })),
    ...(studioDay(data, d) ? [{ kind: 'studio' as const, time: hours(data), ...shut(d) }] : []),
  ];
  const open = (x: Entry) => x.kind === 'event' || x.off === null;

  const cells = days.map((d): Cell => {
    const k = key(d), all = on(d), n = d.getDate(), isToday = k === today;
    if (k < today) return { n, state: 'past', today: false };
    if (!all.length) return { n, state: '', today: isToday };
    return {
      n, today: isToday,
      state: all.some(x => x.kind === 'event') ? 'event' : all.some(open) ? 'studio' : 'off',
      // Åpent studio has a row of its own every day; a day that only belongs to a longer event links to that event's row
      to: all.some(x => x.kind === 'studio') ? k : listedOn(all[0] as Event),
      label: `${DAYS_LONG[d.getDay()]} ${n}. ${MONTHS_LONG[d.getMonth()]}: ${all.map(x => x.kind === 'event' ? x.title : open(x) ? STUDIO : `${STUDIO} er stengt`).join(', ')}`,
    };
  });
  const rows = days.filter(d => key(d) >= today)
    .map(d => ({ key: key(d), entries: on(d).filter(x => x.kind === 'studio' || listedOn(x) === key(d)) }))
    .filter(r => r.entries.length);
  return { title: `${MONTHS_LONG[first.getMonth()]} ${first.getFullYear()}`, next: MONTHS_LONG[(first.getMonth() + 1) % 12], lead: (first.getDay() + 6) % 7, cells, rows };
}

// Titles and texts are typed by an editor: make sure a stray < or & shows as itself and cannot become HTML.
const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

// In Klipperommet's room (an event or a closed period with its number, n), the field the words in an element come from (src/lib/felt.ts).
// On the site it gives nothing.
const felt = (n: number | undefined, field: string, list = 'events') => n === undefined ? '' : ` data-felt="/${list}.${n}.${field}"`;

function entry(x: Entry, { email, images }: Links) {
  // Åpent studio rows stay short (the top of the page says what it is). A shut day stays in the list, struck through,
  // so nobody turns up to a locked door.
  if (x.kind === 'studio') return x.off === null
    ? `<div class="it"><h3>${STUDIO}</h3><p class="when">${x.time} · Ingen påmelding</p></div>`
    : `<div class="it off"><h3>${STUDIO}</h3><p class="when">${x.time}</p><p${felt(x.n, x.off ? 'why' : 'start', 'closed')}>Stengt${x.off && `: ${esc(x.off)}`}</p></div>`;
  const when = [x.end && x.end !== x.start && dates(x), x.time && esc(x.time)].filter(Boolean).join(' · ');
  // The event's picture, small; it is a link to the large one (the script in Calendar.astro opens that on top of the page)
  const pic = x.image && images[x.image], img = pic ? `<a class="pic" href="${pic.big}"${felt(x.n, 'image')}><img src="${pic.small}" width="${pic.w}" height="${pic.h}" alt="${esc(x.alt ?? '')}" loading="lazy" decoding="async"><span class="sr"> Vis større</span></a>` : '';
  // An event with a page of its own (the course) leads to it. Otherwise, until the full sign-up form is built, "Meld deg på"
  // opens an e-mail to us with the event's name as its subject (as on the course page).
  const button = x.href ? `<a class="btn" href="${x.href}">${esc(x.link ?? 'Les mer')} <span aria-hidden="true">→</span></a>`
    : x.signup ? `<a class="btn" href="mailto:${email}?subject=${encodeURIComponent(`Påmelding: ${x.title}`)}">Meld deg på <span aria-hidden="true">→</span></a>` : '';
  return `<div class="it"${x.side ? ` data-side="${x.side}"` : ''}><h3${felt(x.n, 'title')}>${esc(x.title)}</h3>${when && `<p class="when"${felt(x.n, x.time ? 'time' : 'start')}>${when}</p>`}<p${felt(x.n, 'text')}>${esc(x.text)}</p>${img}${button}</div>`;
}

// The courses and events still to come, whatever the month: the rows above the month ('' when there are none), so that
// a course in March can be seen in November. Each row links to the event's row in its own month. The page as built
// leaves the links out (live = false): until the script in Calendar.astro runs, only one month's rows are there to go to.
export function soon(data: Activities, now = new Date(), live = true) {
  const today = key(now);
  return coming(data, now).map(e => { const d = day(e.start);
    const date = e.end && e.end !== e.start ? dates(e) : `${DAYS[d.getDay()]} ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
    return `<li><a${live ? ` href="#d-${e.start < today ? today : e.start}"` : ''}><span${e.time ? felt(e.n, 'time') : ''}><time datetime="${e.start}"${felt(e.n, 'start')}>${date}</time>${e.time ? ` · ${esc(e.time)}` : ''}</span><b${felt(e.n, 'title')}>${esc(e.title)}</b></a></li>`; }).join('');
}

// Under the month, "Tidligere arrangementer", so newcomers see what we do: the latest six events and courses that are over, each its
// picture, name and dates ('' when there are none). Only those with a picture: it makes one worth showing (a day the studio is open as
// usual, such as "Åpent på julaften", has none). The picture opens large with the name, dates and the event's text (a course's short
// line), which the link carries (data-text), as the card has no room for it (Christopher, 2026-12-07). With the year: '1. des 2026'.
export const PAST = 6;
export function earlier(data: Activities, { images }: Links, now = new Date()) {
  const today = key(now), over = data.events.filter(e => (e.end ?? e.start) < today && e.image);
  return over.sort((a, b) => b.start.localeCompare(a.start)).slice(0, PAST).map(e => { const pic = images[e.image!];
    return `<li>${pic ? `<a class="pic" href="${pic.big}" data-text="${esc(e.text)}"${felt(e.n, 'image')}><img src="${pic.small}" width="${pic.w}" height="${pic.h}" alt="${esc(e.alt ?? '')}" loading="lazy" decoding="async"><span class="sr"> Vis større</span></a>` : ''}`
      + `<h3${felt(e.n, 'title')}>${esc(e.title)}</h3><p><time datetime="${e.start}"${felt(e.n, 'start')}>${dates(e)} ${day(e.end ?? e.start).getFullYear()}</time></p></li>`; }).join('');
}

// The HTML of a month: the heading, the grid's squares and the list's rows (the classes are styled in src/components/Calendar.astro).
// When the rest of this month is empty, the list offers the next month; that button stays hidden until the script in
// Calendar.astro is there to make it work.
export function html({ title, next, lead, cells, rows }: Month, links: Links) {
  return {
    title,
    grid: ['ma', 'ti', 'on', 'to', 'fr', 'lø', 'sø'].map(d => `<li class="dow" aria-hidden="true">${d}</li>`).join('')
      + '<li aria-hidden="true"></li>'.repeat(lead)
      + cells.map(c => `<li class="c ${c.state}"${c.today ? ' aria-current="date"' : ''}>${c.to ? `<a href="#d-${c.to}" aria-label="${esc(c.label!)}">${c.n}</a>` : `<span>${c.n}</span>`}</li>`).join(''),
    list: rows.map(r => { const d = day(r.key);
      return `<li id="d-${r.key}"><time datetime="${r.key}">${DAYS[d.getDay()]} <b>${d.getDate()}.</b> ${MONTHS[d.getMonth()]}</time><div>${r.entries.map(x => entry(x, links)).join('')}</div></li>`; }).join('')
      || `<li class="empty">Ikke mer i kalenderen denne måneden. <button type="button" class="more" hidden>Se ${next} →</button></li>`,
  };
}
