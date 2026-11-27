// The course page, filmlabung.no/kurs/ (src/pages/kurs/). Its content is the form "Kurs" in the editing tool (.pages.yml),
// stored in src/data/kurs.json, read here once, checked, and handed on with what the rest of the site needs to know about it.
//   page: what /kurs/ is. "none": the page that says the next course is coming. "draft": /kurs/ still says that, and the
//         course page can be seen at the hidden address /kurs/forhandsvisning/ (the sandbox). "published": the course page is
//         /kurs/, the course is in Kalender and among Hjem's tickets, and the buttons on Hjem and in the header lead to it.
//   course: the facts. top: the first screen, in one of four looks. look: the course colour and the heading style.
// For the build only. Never import this in a script that runs in the browser: it would carry a draft to every visitor.
// Tested in kurs.test.ts.
import stored from '../data/kurs.json' with { type: 'json' };
import site from '../data/site.json' with { type: 'json' };
import { DAYS_LONG, MONTHS_LONG, dates, day, type Event } from './aktiviteter.ts';

// The course colours: each is readable on black, and black text is readable on each (the buttons)
export const COLOURS = { orange: '#FF5600', red: '#FF6B6B', gold: '#F5B82E', ice: '#8CCBFF', green: '#57D98B' } as const;

type Signup = 'open' | 'full' | 'closed';
interface Place { name: string; map: string }
// As the editing tool stores it: an empty field is left out
export interface Stored {
  page: 'none' | 'draft' | 'published';
  course?: { name?: string; lead?: string; start?: string; end?: string; time?: string; place?: string; age?: string; price?: string;
    seats?: number; deadline?: string; signup?: Signup; replacesStudio?: boolean };
  top?: { look?: 'poster' | 'sign' | 'frame' | 'flyer'; image?: string; alt?: string; focus?: { x: number; y: number };
    poster?: { presents?: string; credits?: { job: string; name: string }[]; premiere?: string }; sign?: { head?: string }; frame?: { label?: string } };
  look?: { colour?: keyof typeof COLOURS; headings?: 'block' | 'spray' | 'type' };
}

// Until the sign-up is settled, signing up (or joining the waiting list) opens an e-mail to us with the course in its subject
const SIGNUP: Record<Signup, (name: string, email: string, deadline: string) => { text: string; href: string; status: string }> = {
  open: (name, email, deadline) => ({ text: 'Meld deg på', href: mail(email, `Påmelding: ${name}`), status: `Påmeldingen er åpen${deadline && ` · frist ${deadline}`}` }),
  full: (name, email) => ({ text: 'Sett meg på venteliste', href: mail(email, `Venteliste: ${name}`), status: 'Kurset er fullt · du kan stå på venteliste' }),
  closed: () => ({ text: 'Gi meg beskjed om neste kurs', href: '/neste-kurs/', status: 'Påmeldingen er stengt' }),
};
const mail = (email: string, subject: string) => `mailto:${email}?subject=${encodeURIComponent(subject)}`;
const longDay = (s: string) => { const d = day(s); return `${DAYS_LONG[d.getDay()]} ${d.getDate()}. ${MONTHS_LONG[d.getMonth()]}`; };   // 'fredag 12. februar'
const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
// A choice from a list in the form, or the standard one if the file holds anything else (only a hand edit could)
const pick = <T extends string>(value: string | undefined, choices: readonly T[]) => (choices as readonly string[]).includes(value ?? '') ? value as T : choices[0];

export function read(data: Stored, home: Place = site.place, email = site.email) {
  const c = data.course ?? {}, t = data.top ?? {}, name = c.name?.trim() ?? '', start = c.start ?? '', end = c.end || start;
  // Checked whenever the course can be seen (a draft too). A mistake stops the save, with this message (README, "The course page").
  if (data.page !== 'none') {
    const wrong = [!name && 'no name', !isDate(start) && 'no first day', isDate(start) && !isDate(end) && 'the last day is not a date',
      end < start && 'the last day is before the first', !t.image && 'no picture or flyer at the top', !t.alt?.trim() && 'the picture at the top has no description']
      .filter(Boolean);
    if (wrong.length) throw new Error(`The course form (src/data/kurs.json): ${wrong.join('; ')}.`);
  }
  const state = pick(c.signup, ['open', 'full', 'closed'] as const), place = c.place?.trim(), words = name.split(/\s+/);
  const page = pick(data.page, ['none', 'draft', 'published'] as const);
  return {
    page,
    published: page === 'published',
    name, lead: c.lead?.trim() ?? '', start, end, time: c.time?.trim() ?? '', replacesStudio: !!c.replacesStudio,
    // The name as a headline: the last word on a line of its own in the course colour. longest: its longest word, in letters,
    // which sets how far the headline shrinks to fit across a phone.
    title: { first: words.slice(0, -1).join(' '), last: words.at(-1) ?? '', longest: Math.max(...words.map(w => w.length)) },
    dates: start && dates({ start, end }, MONTHS_LONG),   // '22.–26. februar'
    short: start && dates({ start, end }),                // '22.–26. feb'
    place: place ? { name: place, map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}` } : home,
    facts: [c.price, c.age, c.seats && `${c.seats} ${c.seats === 1 ? 'plass' : 'plasser'}`].map(f => typeof f === 'string' ? f.trim() : '').filter(Boolean),
    signup: { state, ...SIGNUP[state](name, email, isDate(c.deadline) ? longDay(c.deadline!) : '') },
    top: {
      look: pick(t.look, ['poster', 'sign', 'frame', 'flyer'] as const), image: t.image ?? '', alt: t.alt?.trim() ?? '', focus: t.focus,
      presents: t.poster?.presents?.trim() ?? '', credits: t.poster?.credits ?? [], premiere: t.poster?.premiere?.trim() ?? '',
      signHead: t.sign?.head?.trim() || 'Vises nå', label: t.frame?.label?.trim() ?? '',
    },
    colour: COLOURS[pick(data.look?.colour, Object.keys(COLOURS) as (keyof typeof COLOURS)[])],
    headings: pick(data.look?.headings, ['block', 'spray', 'type'] as const),
  };
}
export type Course = ReturnType<typeof read>;

// Elsewhere on the site (Hjem, the header), a published course that can still be joined is a button that leads to its page
export const joinable = (k: Course) => k.published && k.signup.state !== 'closed';
export const toCourse = (k: Course) => ({ text: k.signup.state === 'full' ? 'Sett meg på venteliste' : 'Meld deg på', href: '/kurs/' });

// The course as one of the events in Kalender and among Hjem's tickets, while it is published: its dates are entered once, in its form
export const asEvent = (k: Course): Event | null => k.published
  ? { start: k.start, end: k.end, title: k.name, text: k.lead, ...(k.time ? { time: k.time } : {}), replacesStudio: k.replacesStudio,
    href: '/kurs/', link: joinable(k) ? toCourse(k).text : 'Les om kurset' }
  : null;

export const kurs = read(stored as Stored);
