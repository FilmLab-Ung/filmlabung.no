// The course page, filmlabung.no/kurs/ (src/pages/kurs/). Three forms in the editing tool (.pages.yml), three files:
//   src/data/kurssiden.json       "show": what /kurs/ shows. "none": nothing yet, as before the page existed: /kurs/ is not
//                                 built and the menu's "Kurs" leads to Hjem's Kurs section. "between": the page between
//                                 courses. "course": the course page; the course is also in Kalender and among Hjem's
//                                 tickets, and the buttons on Hjem and in the header lead to it.
//   src/data/mellom-kursene.json  the page between courses: a headline, a short line, a few facts, its top, its look and its parts.
//   src/data/kurs.json            the course page: the course's facts, its top, its look and its parts.
// The parts under the first screen ("sections") are read by readParts (deler.ts), the same for both pages.
// Both pages can always be seen at the hidden addresses under /kurs/forhandsvisning/, whatever the switch says (the sandbox).
// For the build, and the server code's sign-up (worker/index.ts). Never import this in a script that runs in the browser: it
// would carry a draft to every visitor.
// Tested in kurs.test.ts.
import storedShow from '../data/kurssiden.json' with { type: 'json' };
import storedBetween from '../data/mellom-kursene.json' with { type: 'json' };
import stored from '../data/kurs.json' with { type: 'json' };
import { site } from './site.ts';
import { DAYS_LONG, MONTHS_LONG, dates, day, type Event } from './aktiviteter.ts';
import { readParts, pick, type Dates, type Problem, type StoredPart } from './deler.ts';

// The course colours: each is readable on black, and black text is readable on each (the buttons)
export const COLOURS = { orange: '#FF5600', red: '#FF6B6B', gold: '#F5B82E', ice: '#8CCBFF', green: '#57D98B' } as const;

type Signup = 'open' | 'full' | 'closed';
interface Place { name: string; address: string; map: string }   // address: empty for a place typed in the course form
interface Home { place: Place; ages: string }   // where FilmLab Ung is and who it is for (site.ts): what a course says when its own is left empty
// As the editing tool stores them: an empty field is left out
interface StoredTop { look?: 'poster' | 'sign' | 'frame' | 'flyer'; image?: string; alt?: string; focus?: { x: number; y: number };
  poster?: { presents?: string; credits?: { job: string; name: string }[]; premiere?: string }; sign?: { head?: string }; frame?: { label?: string } }
interface StoredLook { colour?: keyof typeof COLOURS; headings?: 'block' | 'spray' | 'type' }
export interface StoredCourse {
  course?: { name?: string; lead?: string; start?: string; end?: string; time?: string; place?: string; age?: string; price?: string;
    seats?: number; deadline?: string; signup?: Signup; replacesStudio?: boolean; image?: string; alt?: string };
  top?: StoredTop; look?: StoredLook; sections?: StoredPart[];
}
export interface StoredBetween { name?: string; lead?: string; age?: string; price?: string; top?: StoredTop; look?: StoredLook; sections?: StoredPart[] }

// Signing up, or joining the waiting list, is the sign-up form (README, "The sign-up form"): /kurs/pamelding/ while the course is
// published, otherwise its hidden copy beside the hidden course page. With sign-up closed, the short form (Christopher, 2026-12-02).
const SIGNUP: Record<Signup, (form: string, deadline: string) => { text: string; href: string; status: string }> = {
  open: (form, deadline) => ({ text: 'Meld deg på', href: form, status: `Påmeldingen er åpen${deadline && ` · frist ${deadline}`}` }),
  full: form => ({ text: 'Sett meg på venteliste', href: form, status: 'Kurset er fullt · du kan stå på venteliste' }),
  closed: () => ({ text: 'Gi meg beskjed om neste kurs', href: '/neste-kurs/', status: 'Påmeldingen er stengt' }),
};
export const SIGNUP_FORM = { published: '/kurs/pamelding/', preview: '/kurs/forhandsvisning/pamelding/' };
const longDay = (s: string) => { const d = day(s); return `${DAYS_LONG[d.getDay()]} ${d.getDate()}. ${MONTHS_LONG[d.getMonth()]}`; };   // 'fredag 12. februar'
const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
const words = (...fields: (string | undefined)[]) => fields.map(f => f?.trim() ?? '').filter(Boolean);

// A mistake that would break a page (Problem: in English for the build, in Norwegian for the hidden page)
const found = (...problems: (Problem | false)[]) => problems.filter((p): p is Problem => !!p);

// What both pages share: the headline, the top in one of four looks, the colour, the heading style and the parts under the top
// (dates: what the course form knows, for Nedtelling; none between courses)
function shared(name: string, t: StoredTop = {}, look: StoredLook = {}, signHead: string, sections?: StoredPart[], dates?: Dates) {
  const w = name.split(/\s+/);
  return {
    name,
    // The name as a headline: the last word on a line of its own in the page's colour. longest: its longest word, in letters,
    // which sets how far the headline shrinks to fit across a phone.
    title: { first: w.slice(0, -1).join(' '), last: w.at(-1) ?? '', longest: Math.max(...w.map(x => x.length)) },
    top: {
      look: pick(t.look, ['poster', 'sign', 'frame', 'flyer'] as const), image: t.image ?? '', alt: t.alt?.trim() ?? '', focus: t.focus,
      presents: t.poster?.presents?.trim() ?? '', credits: t.poster?.credits ?? [], premiere: t.poster?.premiere?.trim() ?? '',
      signHead: t.sign?.head?.trim() || signHead, label: t.frame?.label?.trim() ?? '',
    },
    colour: COLOURS[pick(look.colour, Object.keys(COLOURS) as (keyof typeof COLOURS)[])],
    headings: pick(look.headings, ['block', 'spray', 'type'] as const),
    sections: readParts(sections, undefined, dates),
  };
}
const topProblems = (t: StoredTop = {}) => [
  !t.image && ['no picture or flyer at the top', 'bildet eller flyeren øverst mangler'] as const,
  !t.alt?.trim() && ['the picture at the top has no description', 'bildet øverst mangler beskrivelse'] as const,
];

// The course page. shown: it is what /kurs/ shows (the switch says "course").
export function readCourse(data: StoredCourse, shown = false, home: Home = site) {
  const c = data.course ?? {}, age = c.age?.trim() || home.ages, name = c.name?.trim() ?? '', start = c.start ?? '', end = c.end || start;
  const state = pick(c.signup, ['open', 'full', 'closed'] as const), place = c.place?.trim(), time = c.time?.trim() ?? '';
  const deadline = isDate(c.deadline) ? c.deadline! : '';
  const page = shared(name, data.top, data.look, 'Vises nå', data.sections, { start, end, time, deadline });
  return {
    kind: 'course' as const,
    published: shown,
    ...page,
    lead: c.lead?.trim() ?? '', start, end, time, deadline, replacesStudio: !!c.replacesStudio,
    // Its picture in Kalender: the one chosen for it there ("Bilde i kalenderen"), otherwise the one at the top of the page
    calendar: c.image ? { image: c.image, alt: c.alt?.trim() ?? '' } : { image: page.top.image, alt: page.top.alt },
    dates: start && dates({ start, end }, MONTHS_LONG),   // '22.–26. februar'
    short: start && dates({ start, end }),                // '22.–26. feb'
    place: place ? { name: place, address: '', map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}` } : home.place,
    facts: [...words(c.price, age), ...(c.seats ? [`${c.seats} ${c.seats === 1 ? 'plass' : 'plasser'}`] : [])],
    // One by one, for the parts that show them (Fakta, Oppfordring). days: from the first to the last, both counted
    age, price: c.price?.trim() ?? '', seats: c.seats ?? 0,
    days: isDate(start) && isDate(end) && end >= start ? Math.round((day(end).getTime() - day(start).getTime()) / 864e5) + 1 : 0,
    signup: { state, ...SIGNUP[state](shown ? SIGNUP_FORM.published : SIGNUP_FORM.preview, deadline && longDay(deadline)) },
    problems: found(
      !name && ['no name', 'kurset mangler navn'],
      !isDate(start) && ['no first day', 'første dag mangler'],
      isDate(start) && !isDate(end) && ['the last day is not a date', 'siste dag er ikke en dato'],
      end < start && ['the last day is before the first', 'siste dag er før første dag'],
      !!c.image && !c.alt?.trim() && ['the picture in the calendar has no description', 'bildet i kalenderen mangler beskrivelse'],
      ...topProblems(data.top),
      ...page.sections.problems,
    ),
  };
}

// The page between courses: no dates and no sign-up; its button asks to be told when the next course opens (the short form).
// shown: it is what /kurs/ shows (the switch says "between").
export function readBetween(data: StoredBetween, shown = false, home: Home = site) {
  const name = data.name?.trim() ?? '', age = data.age?.trim() || home.ages, page = shared(name, data.top, data.look, 'Kommer snart', data.sections);
  return {
    kind: 'between' as const,
    published: shown,
    ...page,
    lead: data.lead?.trim() ?? '', start: '', end: '', time: '', deadline: '', replacesStudio: false, dates: '', short: '',
    place: home.place,
    facts: words(data.price, age),
    age, price: data.price?.trim() ?? '', seats: 0, days: 0,
    signup: { state: 'closed' as Signup, ...SIGNUP.closed('', ''), status: 'Ingen kurs med påmelding akkurat nå' },
    problems: found(!name && ['no headline', 'overskriften mangler'], ...topProblems(data.top), ...page.sections.problems),
  };
}
export type Page = ReturnType<typeof readCourse> | ReturnType<typeof readBetween>;

// A mistake in the page /kurs/ shows stops the build, naming the field (the editing tool can't check all of it itself, e.g. the
// last day before the first). On the hidden pages the mistakes are listed instead, so a draft never stops anyone's save.
const FORM = { course: 'The course form (src/data/kurs.json)', between: 'The form for the page between courses (src/data/mellom-kursene.json)' };
export function check(page: Page | null) {
  if (page?.problems.length) throw new Error(`${FORM[page.kind]}: ${page.problems.map(([en]) => en).join('; ')}.`);
}

// Elsewhere on the site (Hjem, the header), a published course that can still be joined is a button that leads to its page
export const joinable = (k: Page) => k.kind === 'course' && k.published && k.signup.state !== 'closed';
export const toCourse = (k: Page) => ({ text: k.signup.state === 'full' ? 'Sett meg på venteliste' : 'Meld deg på', href: '/kurs/' });
// Hjem's Kurs section: a link on to the course page while /kurs/ shows a page (shown) and the section's button leads elsewhere
export const readMore = (shown: Page | null) =>
  shown && !joinable(shown) ? { text: shown.kind === 'course' ? 'Les om kurset' : 'Les mer om kursene', href: '/kurs/' } : null;

// The course a sign-up is for, as the sign-up form shows it and the server code reads it (src/lib/pamelding.ts): from the course
// form, never from what the page sends, which a visitor can change. name: as the e-mail names it, "Vinterkurs 2027,
// 22.–26. februar"; waiting: full, so a sign-up is for the waiting list; open: it can be joined (published, and open or full);
// age and start: its "Alder" as written and its first day, for the age group (pamelding.ts).
export const forSignup = (k: ReturnType<typeof readCourse>) =>
  ({ name: [k.name, k.dates].filter(Boolean).join(', '), waiting: k.signup.state === 'full', open: joinable(k), age: k.age, start: k.start });

// The course as one of the events in Kalender and among Hjem's tickets, while it is published: its dates are entered once, in its form,
// and its picture is the top's unless one is chosen for the calendar
export const asEvent = (k: Page): Event | null => k.kind === 'course' && k.published
  ? { start: k.start, end: k.end, title: k.name, text: k.lead, ...(k.time ? { time: k.time } : {}), replacesStudio: k.replacesStudio,
    ...(k.calendar.image ? { image: k.calendar.image, alt: k.calendar.alt } : {}),
    href: '/kurs/', link: joinable(k) ? toCourse(k).text : 'Les om kurset' }
  : null;

// A template's parts on the page it is made for, as pressing "Start fra en mal" would leave it: the page's own top, look and facts
// (maler.ts). For its hidden page; never published.
export const withParts = (form: 'kurs' | 'mellom-kursene', sections: StoredPart[]): Page =>
  form === 'kurs' ? readCourse({ ...stored as StoredCourse, sections }) : readBetween({ ...storedBetween as StoredBetween, sections });

export const show = pick(storedShow.show, ['none', 'between', 'course'] as const);
export const kurs = readCourse(stored as StoredCourse, show === 'course');
export const between = readBetween(storedBetween as StoredBetween, show === 'between');
// What /kurs/ shows; null: nothing, and the page is not built
export const shown = show === 'course' ? kurs : show === 'between' ? between : null;
check(shown);
// The course the sign-up form's sends are for (worker/index.ts)
export const signupCourse = forSignup(kurs);
// The menu's "Kurs": the course page once it shows something, otherwise Hjem's Kurs section, as before the page existed
export const menuLink = shown ? '/kurs/' : '/#kurs';
