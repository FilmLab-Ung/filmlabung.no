// The parts of a course page under its first screen: "Delene på siden" in both course forms (src/data/kurs.json and
// mellom-kursene.json, "sections"; the component "delene" in .pages.yml), and the hidden catalogue page (src/data/katalog.json).
// readParts tidies what the editing tool stored, fills in the standard choices, and says what may not be shown yet.
// For the build only, like kurs.ts, which uses it. Tested in deler.test.ts.
//
// A placeholder is a whole field in square brackets, e.g. "[Skriv svaret her]": text that still has to be written. It is never
// shown to visitors (Christopher, 2026-12-01). In a list (questions, photos) only that item is left out; anywhere else the
// whole part is. The hidden pages show them marked, and list them.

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
export const KINDS = {
  text: { name: 'Tekst', looks: { plain: 'Vanlig', intro: 'Stor ingress' }, view: ['bg', 'size', 'height', 'entrance'] },
  faq: { name: 'Spørsmål og svar', looks: {}, view: ['bg', 'size', 'height', 'entrance'] },
  photos: { name: 'Bilder', looks: { big: 'Store bilder', contact: 'Kontaktark', line: 'Tørkesnor', wall: 'Plakatvegg', stills: 'Stillbilder med tekst' },
    view: ['bg', 'size', 'height', 'entrance', 'photo', 'grain'] },
} as const satisfies Record<string, { name: string; looks: object; view: readonly Switch[] }>;
type Kind = keyof typeof KINDS;

// A mistake that would break a page, in English (the build's message) and in Norwegian (shown on the hidden page)
export type Problem = readonly [en: string, no: string];

// A choice from a list in the form, or the standard one if the file holds anything else (only a hand edit could)
export const pick = <T extends string>(value: string | undefined, choices: readonly T[]) =>
  (choices as readonly string[]).includes(value ?? '') ? value as T : choices[0];
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];

export const isPlaceholder = (s?: string) => !!s && /^\[[^\]]*\]$/.test(s.trim());
const clean = (s?: string) => s?.trim() ?? '';
const paragraphs = (s?: string) => clean(s).split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

// As the editing tool stores them: the kind under "_block", "Vis på siden" as the word itself (so the form's folded list can
// print it), an empty field left out
interface StoredView { bg?: string; bgImage?: string; size?: string; height?: string; entrance?: string; photo?: string; grain?: boolean }
interface StoredPhoto { image?: string; alt?: string; focus?: { x: number; y: number }; name?: string; subtitle?: string }
export interface StoredPart {
  _block?: string; show?: string; look?: string; label?: string; title?: string; text?: string;
  items?: { question?: string; answer?: string }[]; photos?: StoredPhoto[]; view?: StoredView;
}

export interface Photo { image: string; alt: string; focus?: { x: number; y: number }; name: string; subtitle: string; unfinished: boolean }
interface Shared {
  n: number;   // its place in the form's list, from 1, as the form numbers it
  label: string;
  title: { lines: string[]; longest: number };   // the headline, one line per line in the form; longest: its longest word, in letters
  view: { bg: Choice<'bg'>; bgImage: string; size: Choice<'size'>; height: Choice<'height'>; entrance: Choice<'entrance'>; photo: Choice<'photo'>; grain: boolean };
  unfinished: boolean;   // a placeholder in the part itself, or nothing finished in its list: only on the hidden pages, marked
}
export type Part = Shared & (
  | { kind: 'text'; look: keyof typeof KINDS.text.looks; paragraphs: string[] }
  | { kind: 'faq'; items: { question: string; answer: string[]; unfinished: boolean }[] }
  | { kind: 'photos'; look: keyof typeof KINDS.photos.looks; photos: Photo[] }
);

function view(kind: Kind, stored: StoredView = {}): Shared['view'] {
  const takes = (s: Switch) => (KINDS[kind].view as readonly Switch[]).includes(s), v = (s: Switch) => takes(s) ? stored[s as keyof StoredView] as string : undefined;
  return {
    bg: pick(v('bg'), keys(VIEW.bg.choices)), bgImage: takes('bg') ? clean(stored.bgImage) : '', size: pick(v('size'), keys(VIEW.size.choices)),
    height: pick(v('height'), keys(VIEW.height.choices)), entrance: pick(v('entrance'), keys(VIEW.entrance.choices)),
    photo: pick(v('photo'), keys(VIEW.photo.choices)), grain: takes('grain') && stored.grain === true,
  };
}

// stored: the list as the form saved it. parts: what is shown ("Vis på siden": Vises), the unfinished ones included, marked;
// the page /kurs/ shows leaves those out (Parts.astro). notes: for the hidden pages, in Norwegian. images: every picture the
// shown parts name, so the hidden pages can say which are missing instead of stopping the build.
export function readParts(stored: unknown) {
  const parts: Part[] = [], notes: string[] = [], problems: Problem[] = [], images: string[] = [];
  (Array.isArray(stored) ? stored : []).forEach((raw: StoredPart | null, i) => {
    const n = i + 1;
    if (!raw || typeof raw !== 'object') return;   // a new part with no kind chosen yet; the tool leaves it out when it saves
    if (!(raw._block! in KINDS)) return notes.push(`Del ${n}: en ukjent del («${raw._block ?? ''}»), vises ikke.`);
    const kind = raw._block as Kind, lines = clean(raw.title).split('\n').map(l => l.trim()).filter(Boolean);
    const named = `Del ${n}, ${KINDS[kind].name}${lines.length ? ` «${lines.join(' ')}»` : ''}`;
    if (clean(raw.show) === 'Skjult') return notes.push(`${named}: skjult («Vis på siden»).`);

    const marked = [raw.label, raw.title, raw.text].some(isPlaceholder);
    const shared: Shared = {
      n, label: clean(raw.label), title: { lines, longest: Math.max(0, ...lines.flatMap(l => l.split(/\s+/)).map(w => w.length)) },
      view: view(kind, raw.view), unfinished: marked,
    };
    let part: Part;
    if (kind === 'text') {
      part = { ...shared, kind, look: pick(raw.look, keys(KINDS.text.looks)), paragraphs: paragraphs(raw.text) };
      if (!lines.length && !part.paragraphs.length) return notes.push(`${named}: tom, vises ikke.`);
    } else if (kind === 'faq') {
      const items = (raw.items ?? []).map(q => ({ question: clean(q?.question), answer: paragraphs(q?.answer), unfinished: isPlaceholder(q?.question) || isPlaceholder(q?.answer) }))
        .filter(q => q.question);
      if (!items.length) return notes.push(`${named}: ingen spørsmål, vises ikke.`);
      part = { ...shared, kind, items };
    } else {
      const photos = (raw.photos ?? []).filter(p => p && typeof p === 'object').map(p => ({
        image: clean(p.image), alt: clean(p.alt), ...(p.focus ? { focus: p.focus } : {}), name: clean(p.name), subtitle: clean(p.subtitle),
        unfinished: [p.alt, p.name, p.subtitle].some(isPlaceholder),
      }));
      if (!photos.length) return notes.push(`${named}: ingen bilder, vises ikke.`);
      photos.forEach((p, j) => {
        if (!p.image) problems.push([`part ${n} (photos): photo ${j + 1} has no picture`, `${named}: bilde ${j + 1} mangler selve bildet`]);
        else images.push(p.image);
        if (!p.alt) problems.push([`part ${n} (photos): photo ${j + 1} has no description`, `${named}: bilde ${j + 1} mangler beskrivelse`]);
      });
      part = { ...shared, kind, look: pick(raw.look, keys(KINDS.photos.looks)), photos };
    }
    if (marked) notes.push(`${named}: vises ikke før teksten i [klammer] er byttet ut.`);
    // In a list only the unfinished items wait; a list with nothing finished has nothing to show yet, so the whole part waits
    const [items, what]: [{ unfinished: boolean }[], string] = part.kind === 'faq' ? [part.items, 'spørsmål']
      : part.kind === 'photos' ? [part.photos, part.photos.length === 1 ? 'bilde' : 'bilder'] : [[], ''];
    const done = items.filter(x => !x.unfinished).length;
    if (done < items.length) notes.push(`${named}: ${items.length - done} av ${items.length} ${what} vises ikke før teksten i [klammer] er byttet ut.`);
    if (items.length && !done) part.unfinished = true;
    if (part.view.bg === 'photo' && part.view.bgImage) images.push(part.view.bgImage);
    parts.push(part);
  });
  return { parts, notes, problems, images };
}
export type Parts = ReturnType<typeof readParts>;
