// The parts of a course page under its first screen: "Delene på siden" in both course forms (src/data/kurs.json and
// mellom-kursene.json, "sections"; the component "delene" in .pages.yml), and the hidden catalogue page (src/data/katalog.json).
// readParts tidies what the editing tool stored, fills in the standard choices, and says what may not be shown yet.
// For the build only, like kurs.ts, which uses it. Tested in deler.test.ts.
//
// A placeholder is one of the starting words the forms and templates put in a field, e.g. "[Skriv svaret her]": text that still has
// to be written. It is never shown to visitors (Christopher, 2026-12-01). What counts is the starting words, with or without their
// brackets (STARTING); the brackets only make them stand out in the form. Anything else an editor writes is written, brackets and
// all: in the editing-tool test of 2026-12-02 (batch 4) Christopher typed his words inside the brackets, "[Bling bling blaow]", and
// the old rule (any bracket holds a field back) kept it off the page; Bilge would likely do the same. So the page takes the brackets
// off whatever it shows. The starting words with something typed beside them ("[Skriv teksten her]434") or with the brackets deleted
// still wait: the instructions never reach visitors. In a list (questions, photos, days, people) only that item is left out;
// anywhere else the whole part is. The hidden pages show them marked, and list them.
//
// Some parts show what the page itself already knows, so it is typed once, in the course form: Fakta (the facts), Oppfordring
// (the sign-up), Sted og oppmøte (the place), Nedtelling (the dates). Hvem leder kurset finds the team's portraits on Om oss
// (src/data/om-oss.json), and Film fra oss its film among the site's films (src/data/filmer.json), both by name.
//
// A part can also wait for something other than words: Side om side until its photo is chosen (photos are chosen with the team,
// never guessed, so a new one starts without), Nedtelling while the page has no date for it, Film fra oss while no film on the
// site has the title typed. The same rule as for brackets: the
// hidden pages show it marked, saying what it waits for; the page /kurs/ shows leaves it out.
import om from '../data/om-oss.json' with { type: 'json' };
import filmer from '../data/filmer.json' with { type: 'json' };
import { DAYS, DAYS_LONG, MONTHS, MONTHS_LONG, day } from './aktiviteter.ts';
import type { Page } from './kurs.ts';
import { unquote } from './sitat.ts';

// The switches the parts share ("Visning" in the form), with their Norwegian names as the form has them. The first choice is
// the standard one. Each background has text colours of its own, so words stay readable on it (Section.astro).
export const VIEW = {
  bg: { name: 'Bakgrunn', choices: { black: 'Svart', darkroom: 'Mørkerom', colour: 'Sidens farge', white: 'Hvit', photo: 'Foto bak' } },
  size: { name: 'Størrelse på overskriften', choices: { normal: 'Normal', small: 'Mindre', large: 'Større' } },   // fixed steps
  height: { name: 'Høyde', choices: { normal: 'Normal', compact: 'Kompakt', full: 'Full skjerm' } },
  entrance: { name: 'Inngang', choices: { fade: 'Tones inn', none: 'Ingen', rise: 'Glir opp', develop: 'Fremkalles' } },   // when scrolled to
  photo: { name: 'Foto', choices: { bw: 'Svart-hvitt', colour: 'Farge' } },
  grain: { name: 'Filmkorn', choices: {} },   // on or off
} as const;
type Switch = keyof typeof VIEW;
type Choice<K extends Exclude<Switch, 'grain'>> = keyof typeof VIEW[K]['choices'];

// The kinds of part: their Norwegian names and looks as in the form (the first look is the standard one), and the switches each
// takes, as the course page preview's table has them (MOCKUPS/K1_kurs, "const T"). A switch a kind doesn't take keeps its standard.
// Fakta also takes the headline's size: the preview gave it only a small label, the form gives it a headline as every other kind.
export const KINDS = {
  text: { name: 'Tekst', looks: { plain: 'Vanlig', intro: 'Stor ingress' }, view: ['bg', 'size', 'height', 'entrance'] },
  facts: { name: 'Fakta', looks: { tags: 'Merkelapper', slate: 'Filmklapper', numbers: 'Store tall' }, view: ['bg', 'size', 'height', 'entrance'] },
  programme: { name: 'Program', looks: { list: 'Liste', call: 'Dagsplan', timeline: 'Klippetidslinje', week: 'Ukeplan' }, view: ['bg', 'size', 'height', 'entrance'] },
  photos: { name: 'Bilder', looks: { big: 'Store bilder', contact: 'Kontaktark', line: 'Tørkesnor', wall: 'Plakatvegg', stills: 'Stillbilder med tekst' },
    view: ['bg', 'size', 'height', 'entrance', 'photo', 'grain'] },
  people: { name: 'Hvem leder kurset', looks: { casting: 'Castingbilder', cards: 'Kort', credits: 'Rulletekst' },
    view: ['bg', 'size', 'height', 'entrance', 'photo', 'grain'] },
  quote: { name: 'Sitat', looks: { plain: 'Enkel', review: 'Anmeldelse med stjerner' }, view: ['bg', 'size', 'height', 'entrance'] },
  faq: { name: 'Spørsmål og svar', looks: {}, view: ['bg', 'size', 'height', 'entrance'] },
  cta: { name: 'Oppfordring', looks: { plain: 'Enkel', ticket: 'Kinobillett' }, view: ['bg', 'size', 'height', 'entrance'] },
  spray: { name: 'Spraytekst', looks: { spray: 'Sprayet', drips: 'Sprayet med drypp', stencil: 'Sjablong' }, view: ['entrance'] },
  place: { name: 'Sted og oppmøte', looks: { video: 'Med video', door: 'Med bilde av døra' }, view: ['bg', 'size', 'height', 'entrance'] },
  // Batch 4 (KURS_PLAN, K3): the ones that move
  title: { name: 'Tittelkort', looks: { block: 'Blokkbokstaver', spray: 'Sprayet' }, view: ['bg', 'size', 'height', 'entrance', 'photo', 'grain'] },
  ticker: { name: 'Løpebånd', looks: {}, view: ['bg'] },
  countdown: { name: 'Nedtelling', looks: { numbers: 'Store tall', leader: 'Filmstart 5-4-3-2-1' }, view: ['bg', 'height', 'entrance'] },
  side: { name: 'Side om side', looks: {}, view: ['bg', 'size', 'height', 'entrance', 'photo', 'grain'] },
  // Manus has no headline of its own, only the small line above the page, so no size; Film fra oss has its own dark hall
  script: { name: 'Manus', looks: { page: 'Manusside', copy: 'Regissørens kopi', typing: 'Skrives nå', subtitles: 'Undertekster' }, view: ['bg', 'height', 'entrance'] },
  crew: { name: 'Hva du får prøve', looks: { roles: 'Rollekort', passes: 'Crewpass', list: 'Utstyrsliste', tape: 'Gaffateip' }, view: ['bg', 'size', 'height', 'entrance'] },
  film: { name: 'Film fra oss', looks: { cinema: 'Kinosal', vhs: 'VHS' }, view: ['entrance'] },
} as const satisfies Record<string, { name: string; looks: object; view: readonly Switch[] }>;
type Kind = keyof typeof KINDS;
type Look<K extends Kind> = keyof typeof KINDS[K]['looks'] & string;

// Spraytekst's own switches: it lies across the edge between two parts, so it has no background or height of its own
export const SPRAY = {
  side: { name: 'Side', choices: { left: 'Venstre', middle: 'Midten', right: 'Høyre' } },
  tilt: { name: 'Skråstilling', choices: { some: 'Litt skrå', slight: 'Nesten rett', much: 'Mye skrå', other: 'Andre veien' } },
  scale: { name: 'Størrelse', choices: { medium: 'Middels', small: 'Liten', large: 'Stor' } },
} as const;
// The other kinds' switches of their own, as the preview has them: Løpebånd's size (it has no headline), what Nedtelling counts
// down to, and which side Side om side's photo stands on (on big screens; on phones it comes first)
export const OWN = {
  ticker: { scale: SPRAY.scale },
  countdown: { to: { name: 'Teller ned til', choices: { start: 'Kursstart', deadline: 'Påmeldingsfrist', premiere: 'Premiere' } } },
  side: { side: { name: 'Bildet står (på store skjermer)', choices: { left: 'Til venstre', right: 'Til høyre' } } },
} as const;
// Manus: the kinds of line in a screenplay, as the form names them (anything else is Handling), and the pencil marks on a line in Regissørens kopi
export const LINES = { action: 'Handling', scene: 'Scene', character: 'Rolle', parenthetical: 'Anvisning', dialogue: 'Replikk', transition: 'Overgang' } as const;
export const MARKS = { none: 'Ingen', circle: 'Ring rundt', strike: 'Strek over' } as const;
// Hva du får prøve: the jobs (Rollekort, Crewpass) or the gear (Utstyrsliste, Gaffateip)
export const GEAR_LOOKS = ['list', 'tape'] as const;

// A mistake that would break a page, in English (the build's message) and in Norwegian (shown on the hidden page)
export type Problem = readonly [en: string, no: string];

// A choice from a list in the form, or the standard one if the file holds anything else (only a hand edit could)
export const pick = <T extends string>(value: string | undefined, choices: readonly T[]) =>
  (choices as readonly string[]).includes(value ?? '') ? value as T : choices[0];
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];
const look = <K extends Kind>(kind: K, value?: string) => pick(value, keys(KINDS[kind].looks) as Look<K>[]);

// Every starting text in .pages.yml's defaults and the templates (src/data/maler/), without its brackets. deler.test.ts checks
// that none is missing: a new one must be added here, or it would reach visitors as if written.
export const STARTING = [
  'Skriv overskriften her', 'Skriv teksten her', 'Skriv svaret her', 'Skriv hva som skjer', 'Skriv jobben på kurset',
  'Skriv sitatet her', 'Skriv hvem som sa det', 'Skriv når dere møtes, og hva man gjør hvis døra er låst', 'Skriv de store ordene her',
  'Skriv ordene her, ett per rad', 'Beskriv bildet her', 'Skriv en undertekst', 'Skriv hva dere skal lage, og hvordan uka blir',
  'Skriv hva noen som har vært på kurs, sa', 'Navn og alder, for eksempel Ida, 15',
  'Skriv hvor og når scenen skjer', 'Skriv hvem som snakker', 'Skriv replikken her', 'Skriv tittelen på filmen',
];
const fold = (s: string) => s.toLowerCase().replace(/\s+/g, ' ');
// The starting words a field still holds, if any (whatever the capitals or spacing). Asked of every field of every part, at every
// drawing in Klipperommet, so the starting words are folded once, here.
const FOLDED = STARTING.map(fold);
export const startingWords = (s?: string) => {
  const f = typeof s === 'string' ? fold(s) : undefined, i = f === undefined ? -1 : FOLDED.findIndex(w => f.includes(w));
  return i < 0 ? undefined : STARTING[i];
};
export const isPlaceholder = (s?: string) => !!startingWords(s);
// What the page shows: trimmed, and without brackets (an editor may have written inside them)
const clean = (s?: string) => typeof s === 'string' ? s.replace(/[[\]]/g, '').trim() : '';
const paragraphs = (s?: string) => clean(s).split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
const longest = (lines: string[]) => Math.max(0, ...lines.flatMap(l => l.split(/\s+/)).map(w => w.length));   // in letters
const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
// The items of a list as the form saved it, each with its place there (index); anything not an item (only a hand edit could) left out
const list = <T>(items: unknown) => (Array.isArray(items) ? items : [])
  .flatMap((x, index): (T & { index: number })[] => x && typeof x === 'object' ? [{ ...x as T, index }] : []);
type Focus = { x: number; y: number };

// As the editing tool stores them: the kind under "_block", "Vis på siden" as the word itself (so the form's folded list can
// print it), an empty field left out (or, sometimes, stored empty)
interface StoredView { bg?: string; bgImage?: string; size?: string; height?: string; entrance?: string; photo?: string; grain?: boolean }
interface StoredPhoto { image?: string; alt?: string; focus?: Focus; name?: string; subtitle?: string }
interface StoredDay { date?: string; title?: string; text?: string; time?: string; plan?: { time?: string; what?: string; mark?: string }[];
  call?: { scenes?: { set?: string; what?: string; pages?: string; roles?: string }[]; jobs?: { job?: string; who?: string }[] }; timeline?: { image?: string } }
interface StoredPerson { name?: string; job?: string; line?: string; guest?: { image?: string; focus?: Focus } }
interface StoredLine { type?: string; text?: string; note?: string; mark?: string }
interface StoredRole { name?: string; what?: string; learn?: string }
interface StoredGear { name?: string; count?: number; note?: string }
export interface StoredPart {
  _block?: string; show?: string; look?: string; label?: string; title?: string; text?: string; view?: StoredView;
  items?: { question?: string; answer?: string }[];                           // Spørsmål og svar
  photos?: StoredPhoto[];                                                     // Bilder
  days?: StoredDay[]; call?: { note?: string };                               // Program
  people?: StoredPerson[]; credits?: { small?: string; big?: string };        // Hvem leder kurset
  by?: string; review?: { stars?: string };                                   // Sitat
  share?: boolean; button?: string;                                           // Oppfordring
  side?: string; tilt?: string; scale?: string;                               // Spraytekst
  door?: { image?: string; alt?: string; focus?: Focus };                     // Sted og oppmøte
  to?: string; time?: string;                                                 // Nedtelling
  image?: string; alt?: string; focus?: Focus;                                // Side om side
  lines?: StoredLine[]; copy?: { note?: string }; subtitles?: { photos?: { image?: string; focus?: Focus }[] };   // Manus
  roles?: StoredRole[]; gear?: StoredGear[];                                  // Hva du får prøve
}

// index, on each item of a list: its place in the form's list, from 0, which Klipperommet's room names its fields by (felt, below). A
// list may leave out items with nothing written, so it can differ from the item's place on the page.
export interface Photo { image: string; alt: string; focus?: Focus; name: string; subtitle: string; unfinished: boolean; index: number }
// A day of Program. when: how the day is named, from its date, or "Dag 1" without one.
export interface Day {
  date: string; when: { wd: string; n: string; month: string; long: string }; title: string; text: string; time: string;
  plan: { time: string; what: string; mark: 'none' | 'pause' | 'high'; index: number }[];
  scenes: { set: string; what: string; pages: string; roles: string; index: number }[]; jobs: { job: string; who: string; index: number }[];
  image: string; unfinished: boolean; index: number;
}
// A line of Manus. scene: a scene's number, counted from 1 (only on a scene line). note and mark: Regissørens kopi's pencil.
export interface Line { type: keyof typeof LINES; text: string; scene: number; note: string; mark: keyof typeof MARKS; unfinished: boolean; index: number }
// A subtitle in Manus's look Undertekster: a line said, the scene's number and a made-up timecode as a film's subtitle file has
// them, and the photo behind it (its place among the part's photos; -1 with none, black); index: its line's place in the form's list
export interface Subtitle { text: string; tc: string; photo: number; index: number }
// Hva du får prøve: a job (learn: what you learn, one per line in the form) or a piece of gear (count: 0 when not typed)
export interface Role { name: string; what: string; learn: string[]; unfinished: boolean; index: number }
export interface Gear { name: string; count: number; note: string; unfinished: boolean; index: number }
export type Film = (typeof filmer)[number];
// Someone in Hvem leder kurset: from the team on Om oss (member: their portrait and face are used) or a guest with a photo of their own
export interface Person {
  name: string; first: string; job: string; line: string; member: boolean;
  image: string; focus?: Focus; face?: { x: number; y: number; d: number }; unfinished: boolean; index: number;
}
interface Shared {
  n: number;   // its place in the form's list, from 1, as the form numbers it
  label: string;
  title: { lines: string[]; longest: number };   // the headline, one line per line in the form; longest: its longest word, in letters
  view: { bg: Choice<'bg'>; bgImage: string; size: Choice<'size'>; height: Choice<'height'>; entrance: Choice<'entrance'>; photo: Choice<'photo'>; grain: boolean };
  unfinished: boolean;   // a placeholder in the part itself, or nothing finished in its list: only on the hidden pages, marked
  wait?: string;         // what it waits for, if not words in brackets (on its mark on the hidden pages)
}
// What Nedtelling counts down to: at, the moment as local time ("2027-02-22T10:00"); label, the line above the number; date, the
// moment in words, which is all it shows without scripts
export interface Target { at: string; label: string; date: string }
// The dates the page knows, from the course form (empty on the page between courses)
export interface Dates { start: string; end: string; time: string; deadline: string }
export type Part = Shared & (
  | { kind: 'text'; look: Look<'text'>; paragraphs: string[] }
  | { kind: 'facts'; look: Look<'facts'> }
  | { kind: 'programme'; look: Look<'programme'>; days: Day[]; note: string }
  | { kind: 'photos'; look: Look<'photos'>; photos: Photo[] }
  | { kind: 'people'; look: Look<'people'>; people: Person[]; text: string; credits: { small: string; big: string } }
  | { kind: 'quote'; look: Look<'quote'>; quote: string; by: string; stars: number }
  | { kind: 'faq'; items: { question: string; answer: string[]; unfinished: boolean; index: number }[] }
  | { kind: 'cta'; look: Look<'cta'>; text: string; share: boolean; button: 'a' | 'b' }
  | { kind: 'spray'; look: Look<'spray'>; side: keyof typeof SPRAY.side.choices; tilt: keyof typeof SPRAY.tilt.choices; scale: keyof typeof SPRAY.scale.choices }
  | { kind: 'place'; look: Look<'place'>; paragraphs: string[]; door: { image: string; alt: string; focus?: Focus } }
  | { kind: 'title'; look: Look<'title'> }
  | { kind: 'ticker'; words: string[]; scale: keyof typeof SPRAY.scale.choices }
  | { kind: 'countdown'; look: Look<'countdown'>; to: keyof typeof OWN.countdown.to.choices; target: Target | null }
  | { kind: 'side'; side: keyof typeof OWN.side.side.choices; image: string; alt: string; focus?: Focus; paragraphs: string[] }
  | { kind: 'script'; look: Look<'script'>; lines: Line[]; note: string; photos: { image: string; focus?: Focus }[]; subtitles: Subtitle[] }
  | { kind: 'crew'; look: Look<'crew'>; roles: Role[]; gear: Gear[]; text: string }
  | { kind: 'film'; look: Look<'film'>; film: Film | null }
);

function view(kind: Kind, stored: StoredView = {}): Shared['view'] {
  const takes = (s: Switch) => (KINDS[kind].view as readonly Switch[]).includes(s), v = (s: Switch) => takes(s) ? stored[s as keyof StoredView] as string : undefined;
  return {
    bg: pick(v('bg'), keys(VIEW.bg.choices)), bgImage: takes('bg') ? clean(stored.bgImage) : '', size: pick(v('size'), keys(VIEW.size.choices)),
    // A kind without Inngang (Løpebånd: a band shouldn't wait to appear) is simply there; any other switch it lacks keeps its standard
    height: pick(v('height'), keys(VIEW.height.choices)), entrance: takes('entrance') ? pick(v('entrance'), keys(VIEW.entrance.choices)) : 'none',
    photo: pick(v('photo'), keys(VIEW.photo.choices)), grain: takes('grain') && stored.grain === true,
  };
}

// A day's name: "man 22. feb" from its date, or "Dag 1" without one (the page between courses has no dates)
function when(date: string | undefined, i: number): Day['when'] {
  if (!isDate(date)) return { wd: 'Dag', n: String(i + 1), month: '', long: '' };
  const d = day(date!);
  return { wd: DAYS[d.getDay()], n: String(d.getDate()), month: MONTHS[d.getMonth()], long: `${DAYS_LONG[d.getDay()]} ${d.getDate()}. ${MONTHS_LONG[d.getMonth()]}` };
}

// Nedtelling's moment: the first day at the course's starting time, the end of the sign-up's last day, or the last day (the
// premiere) at the time typed in the part. A time is read from its start ("10–15" is 10:00, "18.30" is 18:30); none, the day itself.
const clock = (s: string) => {
  const m = s.match(/^\s*(?:kl\.?\s*)?(\d{1,2})(?:[.:](\d{2}))?/i);
  if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) return null;
  return { hm: `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`, text: m[2] ? `${m[1]}.${m[2]}` : m[1] };
};
const TO = {
  start: { label: 'Til kursstart', date: (d: Dates) => d.start, time: (d: Dates) => d.time, missing: 'første dag' },
  deadline: { label: 'Til påmeldingsfristen', date: (d: Dates) => d.deadline, time: () => '23.59', missing: 'påmeldingsfrist' },
  premiere: { label: 'Til premieren', date: (d: Dates) => d.end || d.start, time: (_: Dates, own: string) => own, missing: 'siste dag' },
} as const;
export function target(to: keyof typeof TO, dates: Dates, own = ''): Target | null {
  const t = TO[to], date = t.date(dates);
  if (!isDate(date)) return null;
  const c = clock(t.time(dates, own)), long = when(date, 0).long;
  return { at: `${date}T${c?.hm ?? '00:00'}`, label: t.label, date: `${long[0].toUpperCase()}${long.slice(1)}${c && to !== 'deadline' ? ` kl. ${c.text}` : ''}` };
}

// Someone on the team, by full name or first name ("Rawad"), whatever the capitals. Two with the same first name: the full name is needed.
type Member = { name: string; role: string; photo: string; face: { x: number; y: number; d: number } };
export function member(name: string, team: readonly Member[]) {
  const n = name.toLowerCase(), hits = team.filter(m => [m.name, m.name.split(' ')[0]].some(x => x.toLowerCase() === n));
  return { found: hits.length === 1 ? hits[0] : undefined, several: hits.length > 1 };
}

// A film on the site, by its title or file name, whatever the capitals or spacing
export const film = (title: string, films: readonly Film[] = filmer) => films.find(f => [f.title, f.slug].some(x => fold(x).trim() === fold(title).trim()));

// Manus's subtitles: what is said, each with the "– " a subtitle starts with; a scene with nothing said gives none. A script with no
// lines said at all shows what happens instead, in brackets. The photo behind changes with each scene, or every second line when
// there is only one scene. The timecode (scene, hours:minutes:seconds:frames) only has to look right: it moves on with every line.
export function subtitles(lines: Line[], photos: number): Subtitle[] {
  const said = lines.some(l => l.type === 'dialogue'), scenes = lines.filter(l => l.type === 'scene').length;
  let scene = 1;   // the scene a line is in: the last scene line above it (1 before the first)
  return lines.flatMap(l => {
    if (l.type === 'scene') scene = l.scene;
    return !l.unfinished && l.type === (said ? 'dialogue' : 'action') ? [{ text: said ? `– ${l.text}` : `(${l.text})`, scene, index: l.index }] : [];
  }).map(({ text, scene, index }, j) => {
    const s = 4 + (scene - 1) * 157 + j * 3.4, two = (n: number) => String(Math.floor(n)).padStart(2, '0');
    return {
      text, tc: `SC ${scene} · ${two(s / 3600)}:${two(s / 60 % 60)}:${two(s % 60)}:${two((j * 7 + 12) % 25)}`,
      photo: photos ? (scenes > 1 ? scene - 1 : Math.floor(j / 2)) % photos : -1, index,
    };
  });
}

// stored: the list as the form saved it. parts: what is shown ("Vis på siden": Vises), the unfinished ones included, marked;
// the page /kurs/ shows leaves those out (Parts.astro). notes: for the hidden pages, in Norwegian. images: every picture the
// shown parts name, so the hidden pages can say which are missing instead of stopping the build. team: the people on Om oss.
// dates: what the page knows from the course form, for Nedtelling.
const NO_DATES: Dates = { start: '', end: '', time: '', deadline: '' };
export function readParts(stored: unknown, team: readonly Member[] = om.team, dates: Dates = NO_DATES) {
  const parts: Part[] = [], notes: string[] = [], problems: Problem[] = [], images: string[] = [];
  (Array.isArray(stored) ? stored : []).forEach((raw: StoredPart | null, i) => {
    const n = i + 1;
    if (!raw || typeof raw !== 'object') return;   // a new part with no kind chosen yet; the tool leaves it out when it saves
    if (!(raw._block! in KINDS)) return notes.push(`Del ${n}: en ukjent del («${raw._block ?? ''}»), vises ikke.`);
    const kind = raw._block as Kind, lines = clean(raw.title).split('\n').map(l => l.trim()).filter(Boolean);
    const named = `Del ${n}, ${KINDS[kind].name}${lines.length ? ` «${lines.join(' ')}»` : ''}`;
    if (clean(raw.show) === 'Skjult') return notes.push(`${named}: skjult («Vis på siden»).`);
    const empty = (why = 'tom') => notes.push(`${named}: ${why}, vises ikke.`);

    // Fields outside a list: one placeholder holds back the whole part
    const left = [raw.label, raw.title, raw.text, raw.by, raw.call?.note, raw.credits?.small, raw.credits?.big, raw.door?.alt, raw.alt, raw.time, raw.copy?.note]
      .map(startingWords).find(Boolean), marked = !!left;
    const shared: Shared = {
      n, label: clean(raw.label), title: { lines, longest: longest(lines) },
      view: view(kind, raw.view), unfinished: marked,
    };
    let part: Part;
    if (kind === 'text') {
      part = { ...shared, kind, look: look(kind, raw.look), paragraphs: paragraphs(raw.text) };
      if (!lines.length && !part.paragraphs.length) return empty();
    } else if (kind === 'facts') {
      part = { ...shared, kind, look: look(kind, raw.look) };
    } else if (kind === 'programme') {
      const days = list<StoredDay>(raw.days).map((d, j): Day => ({
        date: isDate(d.date) ? d.date! : '', when: when(d.date, j), title: clean(d.title), text: clean(d.text), time: clean(d.time),
        plan: list<NonNullable<StoredDay['plan']>[number]>(d.plan)
          .map(p => ({ time: clean(p.time), what: clean(p.what), mark: pick(p.mark, ['none', 'pause', 'high'] as const), index: p.index })).filter(p => p.time || p.what),
        scenes: list<NonNullable<NonNullable<StoredDay['call']>['scenes']>[number]>(d.call?.scenes)
          .map(s => ({ set: clean(s.set), what: clean(s.what), pages: clean(s.pages), roles: clean(s.roles), index: s.index })).filter(s => s.set || s.what),
        jobs: list<NonNullable<NonNullable<StoredDay['call']>['jobs']>[number]>(d.call?.jobs)
          .map(x => ({ job: clean(x.job), who: clean(x.who), index: x.index })).filter(x => x.job || x.who),
        image: clean(d.timeline?.image),
        unfinished: [d.title, d.text, d.time, ...(d.plan ?? []).flatMap(p => [p?.time, p?.what])].some(isPlaceholder), index: d.index,
      })).filter(d => d.title);
      if (!days.length) return empty('ingen dager');
      days.forEach(d => d.image && images.push(d.image));
      part = { ...shared, kind, look: look(kind, raw.look), days, note: clean(raw.call?.note) };
    } else if (kind === 'photos') {
      const photos = list<StoredPhoto>(raw.photos).map(p => ({
        image: clean(p.image), alt: clean(p.alt), ...(p.focus ? { focus: p.focus } : {}), name: clean(p.name), subtitle: clean(p.subtitle),
        unfinished: [p.alt, p.name, p.subtitle].some(isPlaceholder), index: p.index,
      }));
      if (!photos.length) return empty('ingen bilder');
      photos.forEach((p, j) => {
        if (!p.image) problems.push([`part ${n} (photos): photo ${j + 1} has no picture`, `${named}: bilde ${j + 1} mangler selve bildet`]);
        else images.push(p.image);
        if (!p.alt) problems.push([`part ${n} (photos): photo ${j + 1} has no description`, `${named}: bilde ${j + 1} mangler beskrivelse`]);
      });
      part = { ...shared, kind, look: look(kind, raw.look), photos };
    } else if (kind === 'people') {
      const people = list<StoredPerson>(raw.people).map((p): Person => {
        const name = clean(p.name), { found, several } = member(name, team), image = clean(p.guest?.image);
        if (several) notes.push(`${named}: flere på Om oss heter «${name}». Skriv hele navnet, så finnes portrettet.`);
        else if (!found && !image && name && !isPlaceholder(name)) notes.push(`${named}: «${name}» er ikke på Om oss og har ikke eget bilde, så rammen er tom.`);
        const full = found?.name ?? name;
        return {
          name: full, first: full.split(' ')[0], job: clean(p.job) || (found?.role.split(' · ').at(-1) ?? ''), line: clean(p.line), member: !!found,
          image: found ? found.photo : image, ...(found ? { face: found.face } : p.guest?.focus ? { focus: p.guest.focus } : {}),
          unfinished: [p.name, p.job, p.line].some(isPlaceholder), index: p.index,
        };
      }).filter(p => p.name);
      if (!people.length) return empty('ingen folk');
      people.forEach(p => !p.member && p.image && images.push(p.image));
      part = { ...shared, kind, look: look(kind, raw.look), people, text: clean(raw.text),
        credits: { small: clean(raw.credits?.small), big: clean(raw.credits?.big) } };
    } else if (kind === 'quote') {
      // The quote marks are the page's: any the editor typed around it are taken off, so they are never doubled
      const quote = unquote(lines.join('\n'));
      if (!quote) return empty();
      // Its longest word as shown, with the marks, sets how far it shrinks in the big look
      const title = { lines, longest: longest(`«${quote}»`.split('\n')) };
      part = { ...shared, title, kind, look: look(kind, raw.look), quote, by: clean(raw.by), stars: Number(pick(raw.review?.stars, ['5', '4', '3'])) };
    } else if (kind === 'faq') {
      const items = (raw.items ?? []).map((q, index) => ({ question: clean(q?.question), answer: paragraphs(q?.answer),
        unfinished: isPlaceholder(q?.question) || isPlaceholder(q?.answer), index })).filter(q => q.question);
      if (!items.length) return empty('ingen spørsmål');
      part = { ...shared, kind, items };
    } else if (kind === 'cta') {
      part = { ...shared, kind, look: look(kind, raw.look), text: clean(raw.text), share: raw.share !== false, button: pick(raw.button, ['a', 'b'] as const) };
    } else if (kind === 'spray') {
      if (!lines.length) return empty();
      part = { ...shared, kind, look: look(kind, raw.look), side: pick(raw.side, keys(SPRAY.side.choices)), tilt: pick(raw.tilt, keys(SPRAY.tilt.choices)),
        scale: pick(raw.scale, keys(SPRAY.scale.choices)) };
    } else if (kind === 'title') {
      if (!lines.length && !shared.label) return empty();
      part = { ...shared, kind, look: look(kind, raw.look) };
    } else if (kind === 'ticker') {
      if (!lines.length) return empty('ingen ord');
      part = { ...shared, kind, words: lines, scale: pick(raw.scale, keys(OWN.ticker.scale.choices)) };
    } else if (kind === 'countdown') {
      const to = pick(raw.to, keys(OWN.countdown.to.choices)), at = target(to, dates, clean(raw.time));
      part = { ...shared, kind, look: look(kind, raw.look), to, target: at };
      if (!at) {
        Object.assign(part, { unfinished: true, wait: 'ingen dato å telle ned til' });
        notes.push(`${named}: ingen dato å telle ned til (${TO[to].missing} i skjemaet for kurset), vises ikke.`);
      }
    } else if (kind === 'side') {
      const image = clean(raw.image), alt = clean(raw.alt);
      part = { ...shared, kind, side: pick(raw.side, keys(OWN.side.side.choices)), image, alt, ...(raw.focus ? { focus: raw.focus } : {}),
        paragraphs: paragraphs(raw.text) };
      if (!image) {
        Object.assign(part, { unfinished: true, wait: 'velg et bilde' });
        notes.push(`${named}: vises ikke før bildet er valgt.`);
      } else {
        images.push(image);
        if (!alt) problems.push([`part ${n} (side by side): the photo has no description`, `${named}: bildet mangler beskrivelse`]);
      }
    } else if (kind === 'script') {
      let scene = 0;
      const lines = list<StoredLine>(raw.lines).map((l): Line => {
        const type = pick(l.type, keys(LINES));
        return { type, text: clean(l.text), scene: type === 'scene' ? ++scene : 0, note: clean(l.note), mark: pick(l.mark, keys(MARKS)),
          unfinished: isPlaceholder(l.text) || isPlaceholder(l.note), index: l.index };
      }).filter(l => l.text);
      if (!lines.length) return empty('ingen linjer');
      const photos = list<{ image?: string; focus?: Focus }>(raw.subtitles?.photos).map(p => ({ image: clean(p.image), ...(p.focus ? { focus: p.focus } : {}) }))
        .filter(p => p.image);
      photos.forEach(p => images.push(p.image));
      part = { ...shared, kind, look: look(kind, raw.look), lines, note: clean(raw.copy?.note), photos, subtitles: subtitles(lines, photos.length) };
      if (part.look === 'subtitles' && !part.subtitles.length) notes.push(`${named}: ingen replikker eller handling å vise som undertekster.`);
    } else if (kind === 'crew') {
      const roles = list<StoredRole>(raw.roles).map(r => ({
        name: clean(r.name), what: clean(r.what), learn: clean(r.learn).split('\n').map(x => x.trim()).filter(Boolean),
        unfinished: [r.name, r.what, r.learn].some(isPlaceholder), index: r.index,
      })).filter(r => r.name);
      const gear = list<StoredGear>(raw.gear).map(g => ({
        name: clean(g.name), count: Number.isInteger(g.count) && g.count! > 0 ? g.count! : 0, note: clean(g.note), unfinished: [g.name, g.note].some(isPlaceholder),
        index: g.index,
      })).filter(g => g.name);
      part = { ...shared, kind, look: look(kind, raw.look), roles, gear, text: clean(raw.text) };
      if ((GEAR_LOOKS as readonly string[]).includes(part.look) ? !gear.length : !roles.length) return empty((GEAR_LOOKS as readonly string[]).includes(part.look) ? 'ingen ting på lista' : 'ingen jobber');
    } else if (kind === 'film') {
      const found = film(lines.join(' '));
      part = { ...shared, kind, look: look(kind, raw.look), film: found ?? null };
      if (!found && !marked) {
        Object.assign(part, { unfinished: true, wait: 'finner ikke filmen' });
        notes.push(`${named}: ingen film på nettsiden heter det, så den vises ikke. Filmene: ${filmer.map(f => f.title).join(', ')}.`);
      }
    } else {
      const image = clean(raw.door?.image);
      if (image) images.push(image);
      part = { ...shared, kind, look: look(kind, raw.look), paragraphs: paragraphs(raw.text),
        door: { image, alt: clean(raw.door?.alt), ...(raw.door?.focus ? { focus: raw.door.focus } : {}) } };
    }
    if (marked) notes.push(`${named}: vises ikke før «${left}» er byttet ut med deres egen tekst.`);
    // In a list only the unfinished items wait; a list with nothing finished has nothing to show yet, so the whole part waits
    const [items, one, many]: [{ unfinished: boolean }[], string, string] = part.kind === 'faq' ? [part.items, 'spørsmål', 'spørsmål']
      : part.kind === 'photos' ? [part.photos, 'bilde', 'bilder'] : part.kind === 'programme' ? [part.days, 'dag', 'dager']
      : part.kind === 'people' ? [part.people, 'person', 'personer'] : part.kind === 'script' ? [part.lines, 'linje', 'linjer']
      : part.kind === 'crew' ? (GEAR_LOOKS as readonly string[]).includes(part.look) ? [part.gear, 'ting', 'ting'] : [part.roles, 'jobb', 'jobber']
      : [[], '', ''];
    const done = items.filter(x => !x.unfinished).length;
    if (done < items.length) notes.push(`${named}: ${items.length - done} av ${items.length} ${items.length === 1 ? one : many} vises ikke før hjelpeteksten er byttet ut.`);
    if (items.length && !done) part.unfinished = true;
    if (part.view.bg === 'photo' && part.view.bgImage) images.push(part.view.bgImage);
    parts.push(part);
  });
  return { parts, notes, problems, images };
}
export type Parts = ReturnType<typeof readParts>;

// Klipperommet, module E8a (README, "Klipperommet"): a click on a word in the room opens the panel at the field it comes from. For
// that, in the room's drawing, each word on a course page that comes from a field says which, as data-felt: in a part, the field's
// place in that part ("items.0.question"), to which the room adds the part's number from its mark; a field of the whole page, its
// place from the top of the content file, after a slash ("/course.price", "/top.poster.presents"). The panel names its fields the
// same way, from the top (their data-path there: "sections.3.items.0.question"). A part's words never hold its number, so a part
// moved, or one added above it, is the very same drawing and stays on the page as it is (swap.ts).
// The usual way for an editor on the page itself (TinaCMS's tinaField, Storyblok's editable attributes). Only in the room: its drawing
// (src/pages/klipperommet/[side].astro) sets Astro.locals.felt, and on every page made when the site is built these give nothing, so
// those pages stay byte for byte as they were. The tops get theirs from CoursePage.astro, so they import nothing more.
// Words the page makes from a field say that field ("5 dager" the first day, "Meld deg på" the sign-up); words of the page's own
// ("Dag 1", "Gjelder 1 plass") and from other files (a film's own text, the team on Om oss) say nothing, and a click on them opens the
// part as before. checks/felt.spec.ts holds every kind in every look to it: no word typed in a field is missed, each says the very
// field it was typed in, and every field said is the form's.
type Place = (string | number)[];
// Spread on the element that shows the words: <h2 {...f('title')}>
export type Felt = (...place: Place) => { 'data-felt'?: string };
const none: Felt = () => ({});
// A part's fields, by their place in the part ("items", 0, "question")
export const delen = (locals: App.Locals): Felt => locals.felt ? (...place) => ({ 'data-felt': place.join('.') }) : none;

// The whole page's fields ("Hele siden"): the top as it is; the course's own under "course" on the course page; between courses at the
// top of its file, and only those its form has (its place is the studio's, not a field)
const BETWEEN = ['name', 'lead', 'age', 'price'];
export const siden = (locals: App.Locals, page: Page): Felt => !locals.felt ? none : (...place) => {
  const at = place[0] === 'top' ? place : page.kind === 'course' ? ['course', ...place] : BETWEEN.includes(String(place[0])) ? place : null;
  return at ? { 'data-felt': `/${at.join('.')}` } : {};
};
// The field each of a page's facts comes from, in the same order: kurs.ts leaves out the empty ones by the same rule
export const factFields = (page: Page) => (['price', 'age', 'seats'] as const).filter(k => page[k]);

// What a page shows: on the hidden pages every part, the unfinished ones marked; on the page /kurs/ shows only the finished ones
export const shownOn = (parts: Part[], preview: boolean) => preview ? parts : parts.filter(p => !p.unfinished);

// The fonts a page's parts need beyond its own: a look that needs a font gets it only on the pages that use that look
// (astro.config.mjs). Spraytekst: spray letters, or stencil letters for Sjablong; Castingbilder: handwriting; Dagsplan: a typewriter;
// Tittelkort, Sprayet: spray letters. Manus: a typewriter, and the director's pencil in Regissørens kopi (handwriting); Undertekster
// none. Hva du får prøve: Crewpass, stencil; Utstyrsliste, a typewriter and handwriting; Gaffateip, a marker pen and stencil.
// Film fra oss, VHS: a video recorder's screen letters.
type FontVar = '--stencil' | '--spray' | '--hand' | '--type' | '--marker' | '--vcr';
export const fonts = (parts: Part[]) => new Set<FontVar>(parts.flatMap((p): FontVar[] =>
  p.kind === 'spray' ? [p.look === 'stencil' ? '--stencil' : '--spray']
  : p.kind === 'title' && p.look === 'spray' ? ['--spray']
  : p.kind === 'people' && p.look === 'casting' ? ['--hand']
  : p.kind === 'programme' && p.look === 'call' ? ['--type']
  : p.kind === 'script' ? p.look === 'subtitles' ? [] : p.look === 'copy' ? ['--type', '--hand'] : ['--type']
  : p.kind === 'crew' ? { roles: [], passes: ['--stencil'], list: ['--type', '--hand'], tape: ['--marker', '--stencil'] }[p.look] as FontVar[]
  : p.kind === 'film' && p.look === 'vhs' ? ['--vcr'] : []));

// Does the page need the spray paint (SprayFilter.astro)? Spraytekst, and Tittelkort's look Sprayet.
export const sprayed = (parts: Part[]) => parts.some(p => p.kind === 'spray' || p.kind === 'title' && p.look === 'spray');

// Spraytekst takes the colours of what lies under it (Spray.astro): the part above it and the part below it, past any other
// Spraytekst. Light: white or the page's colour. The first screen above and the footer below are dark. parts: as the page shows them.
export function lyingOn(parts: Part[], i: number) {
  const light = (step: 1 | -1) => {
    let j = i + step;
    while (parts[j]?.kind === 'spray') j += step;
    return parts[j]?.view.bg === 'white' || parts[j]?.view.bg === 'colour' ? 'light' as const : 'dark' as const;
  };
  return { over: light(-1), under: light(1) };
}

// Fakta: the facts the page already knows, in its three looks. Typed once, in the course form (src/lib/kurs.ts); the page
// between courses knows fewer (no dates, time or seats). Each fact with the field it comes from, for Klipperommet (felt, above): the
// number of days from the first day, the short dates too.
export interface PageFacts { name: string; short: string; time: string; place: { name: string }; age: string; price: string; seats: number; days: number }
export function factsFor(p: PageFacts) {
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  // Store tall: a number and its word. "Gratis" is 0 kroner, as in the preview; a price or age without a number has no place here.
  const price = /^gratis$/i.test(p.price) ? ['0', 'kroner'] : p.price.match(/^(\d[\d .]*?)\s*([^\d\s].*)?$/)?.slice(1, 3).map((s, i) => s ?? ['', 'kroner'][i]);
  const age = p.age.match(/^(\d+(?:\s*[–-]\s*\d+)?)\s*(år)?$/i);
  const tags: [string | number, Fact][] = [[p.price, 'price'], [p.days && count(p.days, 'dag', 'dager'), 'start'], [p.age, 'age'],
    [p.seats && count(p.seats, 'plass', 'plasser'), 'seats'], [p.time && `Kl. ${p.time}`, 'time'], [p.place.name, 'place']];
  const slate: [string, string, Fact][] = [['Kurs', p.name, 'name'], ['Dato', p.short, 'start'], ['Tid', p.time, 'time'], ['Sted', p.place.name, 'place'],
    ['Alder', p.age, 'age'], ['Plasser', p.seats ? String(p.seats) : '', 'seats'], ['Pris', p.price, 'price']];
  const numbers: (0 | null | undefined | [string, string, Fact])[] = [p.days && [String(p.days), p.days === 1 ? 'dag' : 'dager', 'start'],
    p.seats && [String(p.seats), p.seats === 1 ? 'plass' : 'plasser', 'seats'], price && [price[0], price[1], 'price'], age && [age[1].replace(/\s/g, ''), 'år', 'age']];
  return {
    tags: tags.filter((x): x is [string, Fact] => !!x[0]),
    slate: slate.filter(([, value]) => value),
    numbers: numbers.filter((x): x is [string, string, Fact] => !!x),
  };
}
// The course form's fields a fact comes from (under "course" in src/data/kurs.json; at the top between courses)
type Fact = 'name' | 'start' | 'time' | 'place' | 'age' | 'seats' | 'price';
