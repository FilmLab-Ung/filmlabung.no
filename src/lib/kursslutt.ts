// When a course is over (README, "When a course is over"). Each night the site's server code (worker/index.ts, scheduled; the times
// in wrangler.jsonc) asks GitHub whether filmlabung.no/kurs/ still shows a course whose last day has passed, in Norway's time. If so,
// one commit on main: "Kurssiden: hva vises" switched to the page between courses, and the course added to Kalender's events
// (src/data/aktiviteter.json), where it is listed under "Tidligere arrangementer". The course page itself is left as it is, for the
// next course to start from. Saved with Klipperommet's key (github.ts), so the site is checked and published as after any save, and
// a save the checks stop sends the notice to post@ (varsel.ts). A page between courses that can't be shown would stop the build, and
// the finished course would stay up, sign-up and all: then /kurs/ shows nothing ("Ingenting ennå"), as before the page existed.
// Asked again the next night if anything fails, so a run that does nothing is always safe. Tested in kursslutt.test.ts.
import { readCourse, readBetween, type StoredCourse, type StoredBetween } from './kurs.ts';
import type { Event, Stored } from './aktiviteter.ts';
import type { Change } from './github.ts';

export const FILES = { show: 'src/data/kurssiden.json', course: 'src/data/kurs.json', between: 'src/data/mellom-kursene.json', events: 'src/data/aktiviteter.json' };
// What the commit is named by (varsel.ts knows it) and signed with
export const VIA = 'the nightly check', NAME = 'FilmLab Ung nettside';

// What GitHub does (github.ts), handed in, so the tests can stand in for it
export interface Saver {
  read(file: string): Promise<{ text: string; version: string } | null>;
  commit(changes: Change[], note: string): Promise<{ commit: string } | 'utdatert'>;
}

// Today in Norway ('2027-02-27'), whatever the time zone the code runs in (Cloudflare's is UTC)
export function today(now: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(now).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

// The course as one of Kalender's events, with only the fields its form has (.pages.yml, "Kurs og arrangementer"): the editing
// tool writes a list exactly as its form has it, so any other field would be lost at the next save there
const asPast = (k: ReturnType<typeof readCourse>): Event => ({ start: k.start, ...(k.end !== k.start ? { end: k.end } : {}), title: k.name,
  ...(k.time ? { time: k.time } : {}), text: k.lead, ...(k.calendar.image ? { image: k.calendar.image, alt: k.calendar.alt } : {}) });
const read = (file: { text: string }) => JSON.parse(file.text);
const layout = (data: object) => `${JSON.stringify(data, null, 2)}\n`;   // as the editing tool lays out its files

// One night's look. What was done, in a line for Cloudflare's log (no names).
export async function afterCourse(github: Saver, now = new Date()): Promise<string> {
  const show = await github.read(FILES.show);
  if (!show) throw new Error(`${FILES.show} is not on main`);
  if (read(show).show !== 'course') return 'Nothing to do: /kurs/ shows no course.';
  const stored = await github.read(FILES.course);
  if (!stored) throw new Error(`${FILES.course} is not on main`);
  const k = readCourse(read(stored) as StoredCourse, true);
  if (k.problems.length) return 'Nothing done: the course on /kurs/ has mistakes, so it is not live as it is on main.';
  if (k.end >= today(now)) return 'Nothing to do: the course is not over.';

  const [between, events] = await Promise.all([github.read(FILES.between), github.read(FILES.events)]);
  if (!between || !events) throw new Error('The page between courses or the events are not on main');
  const next = readBetween(read(between) as StoredBetween, true).problems.length ? 'none' : 'between';
  const akt = read(events) as Stored, past = asPast(k);
  const known = (akt.events ?? []).some(e => e.start === past.start && e.title === past.title);   // added by hand already
  const changes: Change[] = [{ file: FILES.show, version: show.version, text: layout({ ...read(show), show: next }) },
    ...(known ? [] : [{ file: FILES.events, version: events.version, text: layout({ ...akt, events: [...(akt.events ?? []), past] }) }])];
  const saved = await github.commit(changes, [
    `Kurset «${k.name}» (${k.dates}) er over.`,
    next === 'between' ? 'filmlabung.no/kurs/ viser nå siden mellom kursene.'
      : 'filmlabung.no/kurs/ viser nå ingenting: siden mellom kursene kan ikke vises slik den er nå (Kurssiden: mellom kursene).',
    known ? '' : 'Kurset er lagt til i kalenderen, under Tidligere arrangementer.',
    'Gjort av nettsiden selv, om natten.',
  ].filter(Boolean).join(' '));
  if (saved === 'utdatert') return 'Nothing saved: saved on main in between. Tried again the next run.';
  return `The course is over: /kurs/ switched to ${next === 'between' ? 'the page between courses' : 'nothing'}${known ? '' : ', the course added to the events'} (${saved.commit}).`;
}
