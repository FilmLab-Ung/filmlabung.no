// Klipperommet, the room (modules E3 and E4; README, "Klipperommet"): the course page, the page between courses, Om oss, or the supporters' logos, in a frame at
// phone or PC width, drawn by the site's own parts from a draft; a mark on each part (K1), which opens that part's fields in the
// panel; "Hele siden" for the page's own (its facts, its top, its colour and headings); and "Delene" for the parts themselves: add
// one from the gallery, move, hide and remove them, or start from a template, tried first. Angre and Gjør om go back and forth
// through all of it. The page follows as she works: after a short pause the server draws the whole draft (draw.ts), and only what
// changed is swapped into the page (swap.ts).
// The draft is kept in this browser (draft.ts) until Lagre saves it on GitHub (module E5): the server checks it again before it saves,
// GitHub refuses it if the page was saved elsewhere since, and the status line follows the automatic checks until it is live. A save the
// checks stop is not her job to mend: the page stays as it was, her work is her draft again, and a message says so, at once or the
// next time she opens the room (stopped).
// Om oss and the logos have no parts to add or move (README, "Om oss in the room"): everything on them is in "Hele siden", and "Delene"
// is hidden. A logo is made bigger or smaller by its corner (corner.ts).
// Module E10: while visitors see the page, Lagre saves her work in the page's draft of its own on GitHub, which follows her to any
// machine and only its hidden page shows; Publiser puts it live.
// Photos are picked from the site's own, or new ones chosen, which go with the save (local.ts), and a photo's focus point set by tapping
// it (module E6, photos.ts).
// Module E7a: the overview of the whole page, which is also the last look before Publiser; the marks hidden to see the page as visitors
// will; Angre and Gjør om showing the field they changed; "Se eksempler ↗" for each kind. Module E8a: a click on a word on the page
// opens the panel at the field it comes from (toField). Module E8b: on a computer she types straight on the page (write).
// Module E11: "Tidligere versjoner", every save of the page, one looked at on the page and made her draft again (versions.ts).
// Module E7b, the gift: Christopher's welcome the first time (welcome.ts), and the guide in the panel, behind "?" by the room's name.
import { refused, choices, unfilled, type Field, type Path } from '../../lib/regler';
import { tidied } from '../../lib/rydd';
import { unquote } from '../../lib/sitat';
import { drawer, type Drawing } from './draw';
import { prepare, framed } from './swap';
import { group, say, summary, fresh, counts, counted, at, place, get, set, esc } from './panel';
import { list, gallery, templates, trying, dragging, kindOf, examples, type Template } from './parts';
import { kept, keep, savedSince, keeps, knowing, sent, keepSent } from './draft';
import { history } from './history';
import { fetchVersions, listed, versionList, versionView, type Listed } from './versions';
import { loaded, pick, points, tapped, faces, faceTapped, small, renew, missing } from './photos';
import { sendAhead } from './local';
import { corner } from './corner';
import { dates } from '../../lib/aktiviteter';
import { welcome, greet } from './welcome';
import marks from './marks.css?inline';

// From the page (index.astro): each page the room edits, its content file's text and version, its draft of its own on GitHub if it has
// one (src/lib/lagring.ts: the page laid out as a content file, the draft file's version, the page's version it began from, who saved it
// and when), its form, its templates, whether visitors see it (Publiser then puts it live), and its addresses: where they do, and its
// hidden pages, as saved and of its draft, and where visitors see it, in her words; and whether this copy saves (the one on the Mac doesn't)
interface Draft { text: string; version: string; base: string; by: string; saved: string }
interface Side { side: string; name: string; text: string; version: string; utkast: Draft | null; form: Field; templates: Template[]; shown: boolean; address: string; hidden: string; preview: string; where: string }
const data: { start: string; saving: boolean; sides: Side[] } = JSON.parse(document.getElementById('sidene')!.textContent!);

// What is open in the panel: a part (its number in the form's list), the whole page, the parts' list, gallery or templates, the
// earlier versions, or the guide
type View = number | 'page' | 'parts' | 'add' | 'maler' | 'versjoner' | 'hjelp' | null;
// One step for Angre: the draft, what was done (her words), the panel to show either way, and the field it changed there (as its
// data-path), to be shown too. Not the version the draft replaces (base): that changes only when she saves, or chooses at the
// warning, and Angre leaves it be.
interface State { draft: string }
interface Step { state: State; what: string; undo?: View; redo?: View; field?: string }

// Where her work starts when this browser keeps nothing: the page's draft on GitHub if it has one, otherwise the page as saved; with the
// version of the content file it began from (base) and of the draft (utkast; '' : none)
const from = (s: Pick<Side, 'text' | 'version' | 'utkast'>) => s.utkast ? { text: s.utkast.text, base: s.utkast.base, utkast: s.utkast.version } : { text: s.text, base: s.version, utkast: '' };
// The page and its draft on GitHub, as the room has them
type Saved = Pick<Side, 'text' | 'version' | 'utkast'>;
const pages = data.sides.map(s => {
  // The draft this browser kept, if any (one that can't be read as a page is let go, and one that is what is saved now: a save that was
  // stopped, put out since by whoever looks after the code); else where her work starts
  const start = from(s), last = sent<Saved & { base: string; drafted: string }>(s.side);
  let draft = JSON.parse(start.text), k = kept(s.side);
  try {
    const d = k && JSON.parse(k.text);
    if (d && typeof d === 'object' && !Array.isArray(d) && JSON.stringify(d) !== JSON.stringify(draft)) draft = d; else k = null;
  } catch { k = null; }
  // restored: her draft from before is what the page shows; fetched: the page's draft on GitHub is; warn: hers began before the page
  // or its draft was saved elsewhere, or the draft on GitHub began before the page was saved in the form. saved: her work as it is
  // saved (the starting point: Lagre has nothing new while the draft is this), and its text. base and drafted: the versions of the
  // content file and the draft file a save replaces, which GitHub holds it to; known: the other versions of the two her draft comes
  // after, any of which a save may replace as well, while a save of hers isn't known to be live (lagring.ts, lagre). last: that save;
  // without: the page opened without it, and with no draft in this browser: if it was stopped, it is put back as her draft; following:
  // the next look at what has become of it. versions: its earlier versions as last fetched, or what was said instead (module E11).
  return { ...s, draft, saved: JSON.stringify(JSON.parse(start.text)), savedText: start.text, base: k?.base ?? start.base,
    drafted: k ? k.utkast ?? '' : start.utkast, known: knowing(last?.eller, k?.eller?.side ?? [], k?.eller?.utkast ?? []),
    last, without: !k && !!last && last.version !== (last.to === 'siden' ? s.version : s.utkast?.version),
    following: undefined as ReturnType<typeof setTimeout> | undefined, restored: !!k, fetched: !k && !!s.utkast,
    warn: (!!k && savedSince(k, start)) || (!!s.utkast && s.utkast.base !== s.version), steps: history<State, Step>(),
    versions: null as Listed | { melding: string } | null };
});
let page = pages.find(p => p.side === data.start) ?? pages[0];
// The kinds of part "Delene på siden" offers; null: a page without parts (Om oss)
const kinds = (p = page) => p.form.fields!.find(f => f.name === 'sections')?.blocks ?? null;
const sections = (): Record<string, unknown>[] => page.draft.sections ?? [];

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const panel = $('#panel'), whole = $('#hele'), all = $('#delene'), status = $('#status'), note = $('#melding');
const undoButton = $('#angre'), redoButton = $('#gjor-om'), warning = $('#varsel');
const saveButton = $('#lagre'), publishButton = $('#publiser'), goesTo = $('#hvor'), keptLine = $('#utkast'), saveStatus = $('#lagring');
const marksButton = $('#merkene'), versionsButton = $('#versjoner'), helpButton = $('#hjelp'), ov = $<HTMLDialogElement>('#ov');
const notOut = $<HTMLDialogElement>('#ikke-ute');
let frame = $<HTMLIFrameElement>('#siden');
const frameDoc = () => frame.contentDocument!;

// The content file's text as Lagre saves it: untouched, exactly the file as it was; changed, laid out as the editing
// tool lays out its files (two spaces, a line at the end), so only what she changed differs from the file. Also what is drawn.
const text = (p = page) => JSON.stringify(p.draft) === p.saved ? p.savedText : `${JSON.stringify(p.draft, null, 2)}\n`;
// Kept in the browser while it differs from her work as saved
const remember = (p = page) => keep(p.side, JSON.stringify(p.draft) === p.saved ? null : { base: p.base, utkast: p.drafted,
  ...(p.known.side.length || p.known.utkast.length ? { eller: p.known } : {}), text: text(p) });

// The page in the frame: live while it is a course page (a mistake in the draft can draw a page that lists what is missing
// instead); shown, the form's number of each part on it, in order; tried, the template she is trying, or looking, the earlier
// version she looks at (module E11), and showsTried, whether the page in the frame shows it yet; goTo, the part to scroll to once the
// newest drawing is in
let live: ReturnType<typeof framed> | null = null, shown: number[] = [];
let tried: Template | null = null, looking: Listed['list'][number] | null = null, showsTried = false, goTo = 0;
let goToId = '';   // the place on the page a menu link led to (byMenu), scrolled to once the page is drawn
// The same on a page without parts: the list item just added or moved, by its place ("team.2")
let goToItem = '';
// inFrame: the drawing the frame shows, for the overview; bare: the marks hidden ("Skjul merkene")
let inFrame = '', bare = false;
const draw = drawer(drawn);
// The handle at a supporter's logo (corner.ts), in the frame's page now
let atCorner: ReturnType<typeof corner> = () => {};
// held: a drawing back while she types on the page, which waits until she leaves the words (module E8b, write)
let held: Parameters<typeof drawn> | null = null;
const behind = () => draw.waiting || !!held;
// Whoever waits for the page in the frame to be the newest drawing (the overview) is told once it is
const waiting: (() => void)[] = [];
const drawnNow = () => new Promise<void>(done => behind() ? waiting.push(done) : done());
function busy() {
  frame.setAttribute('aria-busy', String(behind()));
  if (!behind()) for (const done of waiting.splice(0)) done();
}

function drawn(drawing: Drawing | null, side: string) {
  if (side !== page.side) return;   // another page was opened since
  if (writing) {
    held = [drawing, side];
    return busy();
  }
  if (!drawing) tell('Siden kunne ikke oppdateres. Endre noe for å prøve igjen.');
  else {
    const next = prepare(drawing.html);
    // A mistake the page can't be drawn with (no name, a photo without a description): the hidden page's list of what is missing
    // is said here, and the page as it was stays in the frame until it is put right. An earlier version can have one too.
    const other = instead() !== null && drawing.text === instead(), lacking = next.querySelector('main > .note');
    if (live && lacking) tell(`${other && looking ? 'Denne versjonen kan ikke vises' : 'Siden kan ikke vises slik den er nå'}: ${[...lacking.querySelectorAll('li')].map(li => li.textContent).join('; ')}.`);
    else {
      tell('');
      showsTried = other;
      inFrame = drawing.html;
      if (!live) return load(next, drawing.parts);
      live.update(next);
      started();
      shown = drawing.parts;
      mark();
      reopen();
      settle();
    }
  }
  busy();
}

// A whole page into the frame: the first drawing of a page, or one after a page that couldn't be drawn. Into a new frame each time,
// so each kind's script defines its element once in it (a second define throws), and written into it as the browser reads any
// page: it gets the room's own address, so a script that reads the page's address runs as on the site (a frame filled from a
// string with srcdoc has none, "about:srcdoc", and Oppfordring's share button stopped there).
function load(next: Document, parts: number[]) {
  live = null;
  const fresh = frame.cloneNode() as HTMLIFrameElement;
  frame.replaceWith(fresh);
  frame = fresh;
  const doc = frameDoc();
  // Hjem's films take a step in the browser's history when opened, and step back when closed (Films.astro). In a frame written into, a
  // step back leaves it empty, so here they take none
  Object.assign(doc.defaultView!.history, { pushState() {}, back() {} });
  doc.open();
  doc.write(`<!doctype html>\n${next.documentElement.outerHTML}`);
  doc.close();
  doc.addEventListener('DOMContentLoaded', () => {   // its scripts have run
    doc.head.append(Object.assign(doc.createElement('style'), { textContent: marks }));
    doc.documentElement.classList.toggle('km-uten', bare);
    doc.addEventListener('click', clicked);
    doc.addEventListener('pointerover', pointed);
    doc.addEventListener('pointerout', e => { if (!e.relatedTarget && !writing) doc.querySelector('body > .km-navn')?.remove(); });   // out of the page
    doc.addEventListener('submit', e => e.preventDefault());
    doc.addEventListener('keydown', keys);
    if (!doc.querySelector('main > .note')) live = framed(doc, next);
    paintWatch = new (doc.defaultView as typeof window).ResizeObserver(clearOfPaint);
    atCorner = corner(doc, { percent: i => page.draft.supporters[i].size || 100, tag: (logo, words) => tagOver(logo, words), done: resized });
    doc.defaultView!.addEventListener('resize', () => atCorner());
    shown = parts;
    mark();
    settle();
    busy();
  }, { once: true });
}

// The calendar is drawn in the visitor's browser, so a new drawing of it is started anew (Calendar.astro), on the month of the event or the
// closed days she is working on
const started = () => frameDoc().dispatchEvent(new (frameDoc().defaultView as typeof window).CustomEvent('klipperommet', { detail: get(page.draft, [...place(touched).slice(0, 2), 'start']) }));

// Once the newest drawing is in: the part just added, moved or brought back by Angre is scrolled to, or the place a menu link led to
function settle() {
  if (goToId && !draw.waiting) {
    frameDoc().getElementById(goToId)?.scrollIntoView();
    goToId = '';
  }
  if (goToItem && !draw.waiting) {
    // Not there yet: an event with no date, shown once it has one, in its month (.days)
    const its = `[data-felt^="/${goToItem}."]`, item = (frameDoc().querySelector(`.days ${its}`) ?? frameDoc().querySelector(its))?.closest('article, li');
    item?.scrollIntoView({ block: 'center' });
    if (item) goToItem = '';
  }
  if (!goTo || draw.waiting) return;
  (showsTried ? frameDoc().querySelector('.course > .s') : partOn(goTo))?.scrollIntoView({ block: 'start' });
  goTo = 0;
}

const tell = (words: string) => { status.textContent = words; };
// What was just done, for a few seconds, over the page (K1's note); read out by screen readers
let noteTimer: ReturnType<typeof setTimeout> | undefined;
function toast(words: string) {
  note.textContent = words;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { note.textContent = ''; }, 6000);
}

// The marks (K1): a tab on each part with its number in the form's list and its kind, which opens its fields. A part that isn't on
// the page (hidden with "Vis på siden", or with nothing to show yet) is a striped band where it would be, with its tab, so it can
// be found again (K1). No marks on a template being tried: that page is only to be looked at.
let open: View = null;
const partOn = (n: number) => frameDoc().querySelector(`.km-merke[data-n="${n}"]`)?.parentElement ?? null;
const kind = (n: number) => kindOf(sections()[n - 1], kinds() ?? []);
function mark() {
  const doc = frameDoc(), course = doc.querySelector('.course');
  doc.documentElement.classList.toggle('km-prove', showsTried);   // nothing to click on a template tried, so nothing lights up (marks.css)
  if (showsTried) doc.querySelector('body > .km-navn')?.remove();
  if (!course) return atCorner();
  if (showsTried) return doc.querySelectorAll('.km-merke, .km-skjult').forEach(el => el.remove());
  const drawnParts = [...course.querySelectorAll<HTMLElement>(':scope > .s')];
  drawnParts.forEach((part, i) => tab(part, shown[i]));
  const bands = new Map([...course.querySelectorAll<HTMLElement>(':scope > .km-skjult')].map(b => [Number(b.dataset.n), b]));
  sections().forEach((_, i) => {
    const n = i + 1, band = bands.get(n);
    if (shown.includes(n)) return band?.remove();
    const b = band ?? Object.assign(doc.createElement('div'), { className: 'km-skjult' });
    b.dataset.n = String(n);
    const after = drawnParts.find((_, j) => shown[j] > n);
    if (after) after.before(b); else course.append(b);
    tab(b, n);
  });
  for (const [n, b] of bands) if (n > sections().length) b.remove();
  clearOfPaint();
  paintWatch?.disconnect();   // the words on the page now, not those drawn over
  course.querySelectorAll(':scope > .sp .spray').forEach(words => paintWatch?.observe(words));
}
// The tab of the part under a Spraytekst, lower, clear of its paint (K1). The paint lies above every part (Spray.astro), so where it
// reaches it would hide that tab, and take its clicks, as the words take clicks in the room (marks.css). How far it reaches depends on
// the words, their size, tilt and drips, and the page's width, so it is measured: at each drawing, and whenever the words change size
// (their letters loaded, the frame made wider or narrower, words typed on the page; paintWatch). From the edge the words lie on, so
// their way in (Inngang, rising into place) doesn't count; for more than one Spraytekst on the same edge, the lowest paint. A hidden
// part's band under it grows to hold its tab, so the part after it starts below the paint too.
let paintWatch: ResizeObserver | null = null;
function clearOfPaint() {
  const course = frameDoc().querySelector('.course'), view = frameDoc().defaultView;
  if (!course || !view) return;
  for (const under of course.querySelectorAll<HTMLElement>(':scope > :is(.s:not(.sp), .km-skjult)')) {
    const tab = under.querySelector<HTMLElement>(':scope > .km-merke');
    let reach = 0;
    for (let el = under.previousElementSibling; el && !el.matches('.s:not(.sp), .km-skjult'); el = el.previousElementSibling) {
      const words = el.matches('.sp') && el.querySelector<HTMLElement>('.spray'), edge = el.querySelector('.pos');
      if (!words || !edge) continue;   // the spray's script, the first time it is on the page
      const drips = (el as HTMLElement).dataset.look === 'drips' ? .4 * parseFloat(view.getComputedStyle(words).fontSize) : 0;
      reach = Math.max(reach, words.getBoundingClientRect().bottom + drips - edge.getBoundingClientRect().top);
    }
    const top = reach > 0 ? Math.max(60, Math.ceil(reach) + 12) : 0;
    tab?.style.setProperty('top', top ? `${top}px` : '');
    // At least a tab's height (36 px, marks.css): measured while the marks are hidden ("Skjul merkene"), it has none
    if (under.matches('.km-skjult')) under.style.minHeight = top && tab ? `${top + Math.max(36, tab.offsetHeight) + 10}px` : '';
  }
}
function tab(part: HTMLElement, n: number | undefined) {
  if (!n || !sections()[n - 1]) return;
  let tab = part.querySelector<HTMLButtonElement>(':scope > .km-merke');
  if (!tab) {
    tab = Object.assign(frameDoc().createElement('button'), { type: 'button', className: 'km-merke' });
    part.prepend(tab);
  }
  const off = part.matches('.km-skjult') && `<span class="off">${sections()[n - 1].show === 'Skjult' ? 'Skjult' : 'Vises ikke'}</span>`;
  const words = [`<span class="n">${n}</span>`, kind(n), off, '<span class="e">Endre</span>'].filter(Boolean).join(' ');
  if (tab.innerHTML !== words) tab.innerHTML = words;
  tab.dataset.n = String(n);
  tab.setAttribute('aria-expanded', String(open === n));
  part.classList.toggle('km-valgt', open === n);
}

// In the frame: a mark opens its part's fields (or closes them); a link doesn't lead the frame away from the page, as the room
// shows only this page. A link within the page still scrolls to its place; whatever a part does with its own links goes first.
// A click anywhere else on a part opens its fields too, marks shown or hidden, and a click on the top of the page the whole page's,
// at "Toppen" (Christopher, 2026-12-04): the page where it is, nothing scrolled. A part's own buttons and fields do their own thing
// (a question opened, a card turned, the ticker paused), as does a click that ends a selection of words. Not on a template tried.
// A click on a word from a field opens the panel at that field (module E8a, toField below), and the part's own button or link, if the
// word is on one, still does its own thing too. In the words she types in on the page (module E8b), a click only moves the cursor.
// A word from a field, or what another of the room's pages has (data-side: src/lib/felt.ts), whichever is the nearer: the hours in Hjem's
// Åpent studio, whose section is its photo's, are Kalender's
const OTHERS = pages.map(p => `[data-side="${p.side}"]`).join();
const wordAt = (target: Element) => {
  const el = target.closest<HTMLElement>(`[data-felt], ${OTHERS}`);
  return el?.dataset.felt ? el : null;
};
const OWN = 'button, summary, input, select, textarea, label, video, audio, [role="button"]';
// A link in the site's own menu at the top (and in the phone's menu panel under it) opens that page in the room, as the list in the
// bar does (Christopher, 2026-12-15): the logo and Hjem Forsiden, Kurs the course page /kurs/ shows now (or Hjem's Kurs section, when it
// shows none), Kalender and Om oss their own. A page the room doesn't change, or a link away from the site, only says so.
const MENU: Record<string, string> = { '/': 'forsiden', '/kurs/': data.start, '/kalender/': 'kalender', '/om-oss/': 'om-oss' };
function byMenu(href: string) {
  const url = new URL(href, 'https://filmlabung.no/'), ours = url.origin === 'https://filmlabung.no';
  const to = pages.find(p => ours && p.side === MENU[url.pathname]);
  if (!to) return toast(ours ? 'Denne siden endres ikke i Klipperommet.' : 'Lenker ut av nettsiden åpnes ikke i Klipperommet.');
  goToId = decodeURIComponent(url.hash.slice(1));
  if (to !== page) return turnTo(to);
  if (goToId) frameDoc().getElementById(goToId)?.scrollIntoView();
  else frameDoc().defaultView!.scrollTo(0, 0);
  goToId = '';
}
function clicked(e: MouseEvent) {
  const target = e.target as Element, tab = target.closest<HTMLElement>('.km-merke');
  if (tab) return open === Number(tab.dataset.n) ? close() : show(Number(tab.dataset.n));
  // A click in the words she types in on the page moves the cursor, and does nothing else (module E8b): a question she types in
  // stays open, also when the browser takes a space typed in it for a click on the question (Chrome does). A click anywhere else has
  // ended the typing before it comes here.
  if (writing && (writing.el.contains(target) || target.contains(writing.el))) return e.preventDefault();
  const selection = frameDoc().getSelection(), selected = !!selection?.toString();
  const word = !showsTried && toField(wordAt(target), e, selected ? selection!.getRangeAt(0) : null);
  if (e.defaultPrevented) return;
  if (word) atCorner(target.closest('[data-felt]'));
  const link = target.closest('a[href]');
  if (link) {
    e.preventDefault();
    const href = link.getAttribute('href')!;
    if (href.startsWith('#')) return frameDoc().getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView();
    if (!showsTried && link.closest('header')) return byMenu(href);
  }
  if (word || showsTried || target.closest(OWN) || selected) return;
  const back = page.name, other = pages.find(p => p.side === target.closest<HTMLElement>(OTHERS)?.dataset.side);
  if (other) {   // what another of the room's pages has (the logos, on Om oss): that page opens
    turnTo(other);
    return toast(`Dette endres i «${other.name}». Velg «${back}» i listen øverst for å gå tilbake.`);
  }
  const part = target.closest<HTMLElement>('.course > :is(.s, .km-skjult)');
  const n = Number(part?.querySelector<HTMLElement>(':scope > .km-merke')?.dataset.n);
  if (n) return open === n ? undefined : show(n, true, false);
  if (target.closest('.course > :is(.poster, .sign, .top)')) {
    if (open !== 'page') show('page');
    reveal('top');
  } else if (!kinds() && target.closest('main') && open !== 'page') show('page');
}
// Module E8a: the field a word on the page comes from. Each word from a field says which in the room's drawing (data-felt;
// src/lib/deler.ts, felt): in a part, its place there ("items.0.question"), after which comes the part's number from its mark; a field
// of the whole page, its place from the top, after a slash ("/course.price"). Given as the panel names them, "sections.3.items.0.question"
// and "course.price", with the panel that has it. Null: no word from a field, or none she can open (a template tried has no marks).
function fieldOf(word: Element | null): { view: Exclude<View, null>; field: string } | null {
  const felt = (word as HTMLElement | null)?.dataset.felt, n = Number(word?.closest('.course > .s')?.querySelector<HTMLElement>(':scope > .km-merke')?.dataset.n);
  if (!felt || !felt.startsWith('/') && !n) return null;
  return felt.startsWith('/') ? { view: 'page', field: felt.slice(1) } : { view: n, field: `sections.${n - 1}.${felt}` };
}
// A word clicked: its panel opens, the page staying where it is, and the field is shown as Angre shows one (reveal): scrolled to, the
// item it is in opened, lit. On a computer the cursor goes where she clicked, in the words on the page, ready to type (module E8b,
// write); where the page shows the field otherwise than it is stored (a date, "15 plasser"), or the words are on a button,
// it goes into the field in the panel, at the end. A phone keeps its keyboard down, as it would cover the page she just tapped.
// chosen: words she selected with this click, which she can type over in the same way; elsewhere a selection does nothing.
// False: no word from a field, or nothing to do.
function toField(word: HTMLElement | null, e: MouseEvent, chosen: Range | null) {
  const at = fieldOf(word);
  if (!at) return false;
  const { view, field } = at, fine = matchMedia('(pointer: fine)').matches, here = fine ? hers(word!, field) : null;
  if (chosen && !(here && here.el.contains(chosen.commonAncestorContainer))) return false;
  const caret = here ? chosen ?? caretAt(e, here.el) : null;   // before the panel opens, which can move the words
  if (here && here.el.closest('details[open] > summary')) e.preventDefault();   // a question opened stays open
  if (open !== view) show(view, false, false);
  reveal(field);
  if (!fine) return true;
  if (here) {
    write(here.el, field, here.how, caret!);
    return true;
  }
  const control = panel.querySelector<HTMLElement>(`[data-path="${field}"]:is(:checked, :not([type="radio"])), [data-velg="${field}"]`);
  control?.focus({ preventScroll: true });
  if (control instanceof HTMLTextAreaElement || control instanceof HTMLInputElement && control.type === 'text') control.setSelectionRange(control.value.length, control.value.length);
  return true;
}
// A word pointed at with a mouse or a pen (not a finger, which has no pointing): a tag over it names the field a click opens it at,
// "Overskrift", or "Hele siden · Pris" when the whole page's fields open; with the dashed line round the words (marks.css), what can be
// clicked can be seen before clicking (Christopher, 2026-12-04). Only the smallest words under the pointer, as the line; none on a
// template tried. Words she can type in straight on the page (module E8b) show the cursor for typing. While she types on the page, the
// tag stays over those words, and pointing elsewhere shows only the dashed line.
function pointed(e: PointerEvent) {
  if (e.pointerType === 'touch' || writing) return;
  const doc = frameDoc(), word = showsTried ? null : wordAt(e.target as Element), at = fieldOf(word);
  if (!at) return doc.querySelector('body > .km-navn')?.remove();
  const name = tagName(at.field);
  if (!name) return doc.querySelector('body > .km-navn')?.remove();
  word!.classList.toggle('km-skrivbar', !!hers(word!, at.field));
  tagOver(word!, name);
  atCorner(word);
}
// A field's name in the tag: "Spørsmål", or "Hele siden · Pris" for the whole page's. Empty: a field the draft no longer has (a part
// moved, not drawn yet).
function tagName(field: string) {
  let label = '';
  try { label = esc(fieldAt(place(field)).label); } catch { /* not there */ }
  return label && (field.startsWith('sections.') ? label : `<b>Hele siden</b> · ${label}`);
}
// The tag over words on the page: in the frame's page, out of the course page, so the room's comparing and drawing never meet it; hidden
// from screen readers. Above the words, or under them at the top of the screen; never past its edges.
function tagOver(word: HTMLElement, html: string, typing = false) {
  const doc = word.ownerDocument, win = doc.defaultView!;
  const tag = doc.querySelector<HTMLElement>('body > .km-navn') ?? doc.body.appendChild(Object.assign(doc.createElement('div'), { className: 'km-navn' }));
  tag.setAttribute('aria-hidden', 'true');
  tag.classList.toggle('skriv', typing);
  tag.innerHTML = html;
  const box = word.getBoundingClientRect(), above = box.top - tag.offsetHeight - 6;
  tag.style.top = `${(above < 0 ? box.bottom + 6 : above) + win.scrollY}px`;
  tag.style.left = `${Math.max(4, Math.min(box.left, doc.documentElement.clientWidth - tag.offsetWidth - 4)) + win.scrollX}px`;
}

// Module E8b, typing straight on the page (Christopher's go, 2026-12-04): on a computer, words she typed in a field are typed in
// where they stand. The words become the browser's own place to type in (contenteditable), the cursor where she clicked, and stay
// plain: what is pasted comes as plain words, bold and the like can't be typed, nothing can be dragged in. (Not the browser's own
// "plaintext-only": Chrome then shows every space in the page's code, which adds a line to a headline as she starts.) The panel
// shows the same field, lit, and follows letter by letter; the tag over the words names the field, and says what the form would
// refuse there as she types. Her typing there is one step for Angre, as in a field of the panel, and Cmd+Z in the words is
// theirs. Nothing is drawn until she leaves the words (a click elsewhere, Esc, or Enter in a field of one line): drawn while she
// types, the part would be put in anew under her cursor, so a drawing that comes back meanwhile waits too (held). Then the page is
// drawn with her words as the site will show them: a headline split into its lines, a text into its paragraphs.
interface Writing { el: HTMLElement; field: string; label: string; single: boolean; before: string; stop: AbortController }
let writing: Writing | null = null;
// The part she typed in, drawn anew once she leaves it, keeps its questions open as they were, so her words stay in view
let unfolded: { n: number; open: boolean[] } | null = null;
function reopen() {
  if (!unfolded) return;
  const { n, open } = unfolded, folds = partOn(n)?.querySelectorAll('details');
  if (folds?.length === open.length) folds.forEach((d, i) => { d.open = open[i]; });
  unfolded = null;
}
// The page's own words inside a field's: "Vises ikke ennå" on an item not finished, words only screen readers get ("Notat:")
const PAGES_OWN = '.wait, .sr';

// The words in an element as a field stores them: its text as it is; a line break for each <br>, and between its lines (a headline's,
// a list's); an empty line between its paragraphs. A line break that ends a block shows no line on the page, so it is none here.
function words(el: Element) {
  let out = '', gap = 0;
  const put = (s: string) => {
    if (gap && !s.trim()) return;   // the spaces between two lines or paragraphs in the page's own code
    if (gap && out) out += '\n'.repeat(gap);
    gap = 0;
    out += s;
  };
  const edge = (lines: number) => { out = out.replace(/\n$/, ''); gap = Math.max(gap, lines); };
  const walk = (node: Node) => node.childNodes.forEach(c => {
    if (c.nodeType === Node.TEXT_NODE) return put((c as Text).data);
    if (c.nodeName === 'BR') return put('\n');
    if (c.nodeType !== Node.ELEMENT_NODE || (c as Element).matches(PAGES_OWN)) return;
    const display = el.ownerDocument.defaultView!.getComputedStyle(c as Element).display;
    if (display === 'none') return;
    const block = display.startsWith('inline') || display === 'contents' ? 0 : c.nodeName === 'P' ? 2 : 1;
    if (block) edge(block);
    walk(c);
    if (block) edge(block);
  });
  walk(el);
  return out.replace(/\n$/, '').replace(/\u00a0/g, ' ');   // a space the browser keeps at the end of a line, as a plain one
}
// What a field stores of the words typed: one line, or the lines as typed; spaces as the page shows them, one between two words and
// none round the words (a space typed beside one the page already has would otherwise be two)
const stored = (typed: string, single: boolean) => (single ? typed.replace(/\s*\n\s*/g, ' ') : typed).replace(/[ \t]+/g, ' ').trim();

// Words she can type straight on the page, and how: a field for words, of one line ("string") or several ("text"), shown as it is
// stored, as the page tidies it (brackets off, spaces round it, a text in paragraphs, a headline in its lines, a quote's own marks off:
// the page's «» stand round the words, and her first letter stores them without hers, as the form asks). Not words on a button,
// link or label, which do their own thing; not copies a screen reader skips (a ticker's); not where another field's words are inside.
// starting: the starting words in brackets ("[Skriv overskriften her]"), which her first letter replaces. Null: the panel's field.
function typeable(word: HTMLElement, field: string) {
  let f: Field | undefined;
  try { f = fieldAt(place(field)); } catch { return null; }
  const path = place(field), value = get(page.draft, path), single = f?.type === 'string';
  if (!f || !single && f.type !== 'text' || typeof value !== 'string' || !('contentEditable' in word)) return null;
  if (word.closest('button, a[href], label, [role="button"], [aria-hidden="true"]') || word.querySelector('[data-felt], a[href]')) return null;
  const tidy = (s: string) => stored(s.replace(/[[\]]/g, '').replace(/\u00a0/g, ' ').split('\n').map(line => line.trim()).join('\n').replace(/\n{3,}/g, '\n\n'), single);
  const quote = path.length === 3 && path[2] === 'title' && (get(page.draft, path.slice(0, 2)) as { _block?: string } | undefined)?._block === 'quote';
  return tidy(words(word)) === tidy(quote ? unquote(value) : value) ? { label: f.label ?? '', single, starting: /^\s*\[[^\]]*\]\s*$/.test(value) } : null;
}
// The words she types in when a word from a field is clicked: the word itself; or, on the line round her words that holds the page's
// own too (a quote's «», "01" before a photo's name, "Dag 1 av 5 · mandag:"), her words in it, which stand in an element of their own
// with the same field (2026-12-06). So a click on the page's own words beside hers, or on the edge where they meet (Chrome gives a
// big quote's last pixels to its »), types in hers. Null: the panel's field.
function hers(word: HTMLElement, field: string) {
  const inner = word.querySelectorAll<HTMLElement>(`[data-felt="${word.dataset.felt}"]`), el = inner.length === 1 ? inner[0] : word;
  const how = typeable(el, field);
  return how && { el, how };
}
// Where a click lands among the words, as the browser reckons it: the place for the cursor. Otherwise (on the page's own words in
// them, or beside them) the nearer end of hers: their start for a click before them (a quote's «, "01"), else their end, after their
// last letter, not after the space before the page's own.
function caretAt(e: MouseEvent, word: HTMLElement) {
  const doc = word.ownerDocument, range = doc.createRange(), p = doc.caretPositionFromPoint?.(e.clientX, e.clientY);
  const r = p ? null : doc.caretRangeFromPoint?.(e.clientX, e.clientY), node = p?.offsetNode ?? r?.startContainer;
  const offset = p?.offset ?? r?.startOffset ?? 0;
  if (node?.nodeType === Node.TEXT_NODE && word.contains(node) && !node.parentElement!.closest(PAGES_OWN)) {
    range.setStart(node, offset);
    return range;
  }
  range.selectNodeContents(word);
  const before = !!node && range.comparePoint(node, offset) < 0;
  const texts = doc.createTreeWalker(word, NodeFilter.SHOW_TEXT);
  let first: Text | null = null, last: Text | null = null;
  for (let t = texts.nextNode() as Text | null; t; t = texts.nextNode() as Text | null) if (t.data.trim() && !t.parentElement!.closest(PAGES_OWN)) { first ??= t; last = t; }
  if (before && first) range.setStart(first, first.data.length - first.data.trimStart().length);
  else if (last) range.setStart(last, last.data.trimEnd().length);
  range.collapse(true);
  return range;
}
function write(word: HTMLElement, field: string, how: { label: string; single: boolean; starting: boolean }, caret: Range) {
  const doc = word.ownerDocument, stop = new AbortController(), on = { signal: stop.signal };
  writing = { el: word, field, label: how.label, single: how.single, before: JSON.stringify(page.draft), stop };
  word.dataset.kmSkriv = '';
  word.classList.remove('km-skrivbar');
  word.contentEditable = 'true';
  word.querySelectorAll(PAGES_OWN).forEach(el => el.setAttribute('contenteditable', 'false'));
  word.addEventListener('input', typedHere, on);
  word.addEventListener('keydown', e => {
    if (e.key !== 'Escape' && !(e.key === 'Enter' && how.single && !e.isComposing)) return;
    e.preventDefault();
    e.stopPropagation();   // Esc leaves the words; Esc once more closes the panel (keys)
    word.blur();
  }, on);
  // Pasted: as plain words, on one line in a field of one line. The browser's own way to put words where the cursor is (execCommand),
  // so Cmd+Z in the words takes them back.
  word.addEventListener('paste', e => {
    e.preventDefault();
    const pasted = (e.clipboardData?.getData('text/plain') ?? '').replace(/\r\n?/g, '\n');
    doc.execCommand('insertText', false, how.single ? pasted.replace(/\s*\n\s*/g, ' ') : pasted);
  }, on);
  word.addEventListener('drop', e => e.preventDefault(), on);   // words dragged in from elsewhere
  word.addEventListener('beforeinput', e => { if (e.inputType.startsWith('format')) e.preventDefault(); }, on);   // bold and the like
  word.addEventListener('focusout', leave, on);
  word.focus({ preventScroll: true });
  if (how.starting) caret.selectNodeContents(word);
  const selection = doc.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(caret);
  said();
}
// A letter typed on the page: into the draft, one step for Angre from her first letter until she leaves the words, and into the
// panel's field. Not drawn yet.
function typedHere() {
  const w = writing!, value = stored(words(w.el), w.single);
  if (typing !== w.field) step(`${where()}: «${w.label}»`, open ?? undefined, open ?? undefined, w.field);
  typing = w.field;
  set(page.draft, place(w.field), value);
  const control = panel.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-path="${w.field}"]`);
  if (control) {
    control.value = value;
    summed(control);
  }
  changed(true);
  said();
}
// The tag over the words she types in: the field's name, and what the form would refuse there, as the panel says it
function said() {
  const w = writing!, no = refused(page.draft, page.form).filter(b => at(b.path) === w.field).map(b => b.no).join(' ');
  const f = fieldAt(place(w.field)), count = !kinds() && !no && counts(f) ? ` · ${counted(get(page.draft, place(w.field)), f.options!.maxlength!)}` : '';
  tagOver(w.el, `${tagName(w.field)}${count}${no ? ` · <span class="nei">${esc(no)}</span>` : ''}`, true);
}
// She leaves the words: they are hers again to click, and the page is drawn with them; the drawing held back meanwhile is older, if
// she typed, and goes
function leave() {
  const w = writing;
  if (!w) return;
  writing = null;
  w.stop.abort();
  w.el.removeAttribute('contenteditable');
  delete w.el.dataset.kmSkriv;
  w.el.querySelectorAll(PAGES_OWN).forEach(el => el.removeAttribute('contenteditable'));
  w.el.ownerDocument.querySelector('body > .km-navn')?.remove();
  if (typing === w.field) typing = null;
  const h = held, part = w.el.closest('.course > .s'), n = Number(part?.querySelector<HTMLElement>(':scope > .km-merke')?.dataset.n);
  held = null;
  unfolded = n ? { n, open: [...part!.querySelectorAll('details')].map(d => d.open) } : null;
  if (JSON.stringify(page.draft) !== w.before) draw.now(page.side, text());
  else if (h) drawn(...h);
  busy();
}

// The keys, in the room and in the frame: Esc closes the panel. Cmd+Z (Ctrl+Z) is Angre and Cmd+Shift+Z (Ctrl+Y) Gjør om, except in
// a field she types in: there they are the field's own, as in any text field, and her typing in it is one step for Angre.
function keys(e: KeyboardEvent) {
  if ((e.target as Element).closest?.('dialog')) return;   // the list of photos: Esc closes only that
  if (e.key === 'Escape' && open !== null && !resting) return close();
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
  const key = e.key.toLowerCase(), again = key === 'y' || key === 'z' && e.shiftKey;
  if (key !== 'z' && key !== 'y') return;
  if ((e.target as Element).closest?.('textarea, input:not([type="radio"], [type="checkbox"]), [contenteditable]')) return;
  e.preventDefault();
  undo(again ? 'redo' : 'undo');
}

// The panel: a sheet from below on phones, a column on the right on wide screens (K1). focus: false when Angre opens it, so the
// keyboard stays on Angre. scroll: false when the part was clicked on the page, which then stays where it is. chosen: "Hele siden"
// pressed in the bar; opened any other way where it can rest (below), it rests, unless it was chosen already.
function show(what: Exclude<View, null>, focus = true, scroll = true, chosen = false) {
  if (typeof what === 'number' && !sections()[what - 1]) return;
  if ((tried && what !== 'maler') || (looking && what !== 'versjoner')) untry();
  resting = what === 'page' && !chosen && rests() && (open !== 'page' || resting);
  open = what;
  render();
  panel.hidden = false;
  expanded();
  mark();
  if (focus) $('#panel-title').focus({ preventScroll: true });
  if (typeof what === 'number' && scroll) partOn(what)?.scrollIntoView({ block: 'start' });
}
const expanded = () => {
  whole.setAttribute('aria-expanded', String(open === 'page' && !resting));
  all.setAttribute('aria-expanded', String(open === 'parts' || open === 'add' || open === 'maler'));
  versionsButton.setAttribute('aria-expanded', String(open === 'versjoner'));
  helpButton.setAttribute('aria-expanded', String(open === 'hjelp'));
};
function render() {
  // The page's name over the heading, spaced out as the site's small labels (over the guide, which is for every page, "Hjelp")
  const heading = (title: string, words = '', button = '<button class="tbtn" type="button" data-close>Ferdig</button>', more = '', over = page.name) =>
    `<div class="panel-h"><div><span class="over">${esc(over)}</span><h2 id="panel-title" tabindex="-1">${title}</h2>${words && `<p>${words}</p>`}${more}</div>${button}</div>`;
  const back = '<button class="tbtn" type="button" data-view="parts">Tilbake</button>', blocks = kinds() ?? [];
  if (open === 'page') panel.innerHTML = heading('Hele siden', 'Valg som gjelder hele siden.', resting ? '' : undefined) + group(page.form, [], page.draft, ['sections'], !kinds());
  else if (open === 'parts') panel.innerHTML = heading('Delene på siden', 'Trykk på en del for å endre den. Dra i ⋮⋮, eller trykk ↑ ↓, for å flytte den.')
    + list(sections(), blocks)
    + `<div class="acts"><button type="button" class="save" data-view="add">Legg til en del</button>${
      page.templates.length ? '<button type="button" class="tbtn" data-view="maler">Start fra en mal</button>' : ''}</div>`;
  else if (open === 'add') panel.innerHTML = heading('Legg til en del', 'Den nye delen kommer nederst på siden.', back) + gallery(blocks);
  else if (open === 'maler') panel.innerHTML = tried
    ? heading(`Malen «${tried.name}»`, tried.about, '<button class="tbtn" type="button" data-view="maler">Tilbake</button>') + trying(tried, blocks)
    : heading('Start fra en mal', 'Velg en mal for å se siden med den. Ingenting byttes ut før du trykker «Bruk malen».', back) + templates(page.templates);
  else if (open === 'versjoner') {
    const v = page.versions;
    panel.innerHTML = looking
      ? heading('Tidligere versjon', when(looking.tid), '<button class="tbtn" type="button" data-view="versjoner">Tilbake</button>')
        + versionView(looking, clock, JSON.stringify(JSON.parse(looking.tekst!)) === JSON.stringify(page.draft))
      : heading('Tidligere versjoner', 'Hver lagring av siden, den nyeste først. Trykk på en for å se siden slik den var.') + (!v ? '<p>Henter de tidligere versjonene …</p>'
        : 'melding' in v ? `<p class="msg">${esc(v.melding)}</p>` : versionList(v, day, clock, page.shown ? 'Vises nå' : 'Lagret nå'));
  }
  // The guide (module E7b; veiledning.md, handed over by the room's page), and the welcome again at its foot
  else if (open === 'hjelp') panel.innerHTML = heading('Slik bruker du Klipperommet', '', undefined, '', 'Hjelp')
    + `<div class="veiledning">${guideFor()}</div><p><button class="tbtn" type="button" data-velkommen>Les velkomsten igjen</button></p>`;
  else if (typeof open === 'number') {
    const n = open, block = blocks.find(b => b.name === sections()[n - 1]._block)!;
    // Its number as its mark on the page has it, and a link to its kind's examples
    panel.innerHTML = heading(`<span class="nr">${n}</span><span class="sr"> · </span>${esc(block.label)}`, '', undefined, examples(block))
      + group(block, ['sections', n - 1], sections()[n - 1])
      + `<div class="fld"><p class="lbl" id="plass">Plass på siden</p><div class="chips" role="group" aria-labelledby="plass">
        <button class="tbtn" type="button" data-move="${n} -1"${n === 1 ? ' disabled' : ''}>↑ Flytt opp</button>
        <button class="tbtn" type="button" data-move="${n} 1"${n === sections().length ? ' disabled' : ''}>↓ Flytt ned</button></div></div>
        <div class="fld"><button class="tbtn" type="button" data-fjern>Fjern delen</button><p class="help">Angre henter den tilbake.</p></div>`;
  }
  say(panel, page.draft, page.form);
  faces(panel, page.draft);
}
// focus: false when Angre closes it. Where the page's own panel can rest, it does.
function close(focus = true) {
  const was = open;
  if (tried || looking) untry();
  open = null;
  resting = false;
  panel.hidden = true;
  rest();
  expanded();
  mark();
  if (!focus) return;
  (was === 'page' ? whole : was === 'versjoner' ? versionsButton : was === 'hjelp' ? helpButton : typeof was === 'number' ? frameDoc().querySelector<HTMLElement>(`.km-merke[data-n="${was}"]`) : kinds() ? all : whole)
    ?.focus({ preventScroll: true });
}

// On the five pages without parts, on PC, the panel's column shows "Hele siden" whenever nothing else is open (Christopher, 2026-12-16),
// in place of the column's line: resting there. Nobody chose it, so it takes no keyboard, its button in the bar isn't lit, and it has no
// "Ferdig"; pressing the button chooses it, as on any page, and pressing it again lets it rest. Not at Mobil, where the column isn't kept,
// nor on the course pages, where the column waits for a part to be clicked.
let resting = false;
const column = matchMedia('(min-width: 900px)');
const rests = () => !kinds() && column.matches && $('.stage').dataset.bredde === 'pc';
function rest() {
  if (!rests()) return;
  open = 'page';
  resting = true;
  render();
  panel.hidden = false;
}
// The room made wider or narrower, or set to PC or Mobil: resting where it can, and not where it can't
function fit() {
  if (open === null) rest();
  else if (resting && !rests()) { open = null; resting = false; panel.hidden = true; }
  expanded();
}

// Every change goes into the draft: a step for Angre first, then the change; then it is checked against the form, kept in the
// browser, and drawn after the pause
let touched = '';                   // the field changed last, or shown last (reveal): on Kalender, the day in the calendar to show
let typing: string | null = null;   // the field she is typing in: its letters are one step until she leaves it
function step(what: string, undo?: View, redo?: View, field?: string) {
  page.steps.did({ state: { draft: JSON.stringify(page.draft) }, what, undo, redo, field });
  typing = null;
  touched = field ?? '';
}
// later: typed on the page, which is drawn when she leaves the words (module E8b)
function changed(later = false) {
  say(panel, page.draft, page.form);
  points(panel, page.draft);
  faces(panel, page.draft);
  remember();
  buttons();
  if (!later) draw.soon(page.side, text());
  busy();
}
// Angre, Gjør om, Lagre and Publiser say when there is nothing to undo, redo, save or publish, and stay where they are for the keyboard
const unsaved = (p = page) => JSON.stringify(p.draft) !== p.saved;
// Where Lagre puts her work: while visitors see the page, in its draft (module E10); otherwise the page itself, seen on its hidden page
const lagre = (p = page): To => p.shown ? 'utkast' : 'siden';
// Something to save there: what she changed; or, to the page, also a draft saved before and not yet put on it
const pending = (to: To, p = page) => unsaved(p) || (to === 'siden' && !!p.utkast);
function buttons() {
  undoButton.setAttribute('aria-disabled', String(!page.steps.canUndo));
  redoButton.setAttribute('aria-disabled', String(!page.steps.canRedo));
  saveButton.setAttribute('aria-disabled', String(!pending(lagre()) || saving));
  publishButton.setAttribute('aria-disabled', String(!pending('siden') || saving));
  // The line by Lagre: where her work is. Changed since it was saved: in this browser (draft.ts); saved in the page's draft: there.
  keptLine.textContent = !unsaved() && page.utkast ? 'Utkastet er lagret, ikke publisert' : keeps ? 'Utkastet huskes på denne maskinen' : 'Utkastet huskes bare til fanen lukkes';
  keptLine.classList.toggle('kort', !keeps && keptLine.textContent !== 'Utkastet er lagret, ikke publisert');
}
// Angre (undo) or Gjør om (redo): the draft as it was before or after that step, and the panel where it happened
function undo(way: 'undo' | 'redo') {
  if (tried || looking) untry();
  const s = page.steps[way]({ draft: JSON.stringify(page.draft) });
  if (!s) return;
  page.draft = JSON.parse(s.state.draft);
  typing = null;
  const view = s[way];
  if (view === null || typeof open === 'number' && view === undefined && !sections()[open - 1]) close(false);
  else if (view !== undefined) show(view, false);
  else if (open !== null) render();
  if (typeof view === 'number') goTo = view;
  mark();
  changed();
  if (s.field) reveal(s.field);
  if (view === 'page' && kinds()) frameDoc().defaultView?.scrollTo(0, 0);   // a course page's own fields show at its top
  toast(`${way === 'undo' ? 'Angret' : 'Gjort om'}: ${s.what}.`);
}
// Where Angre or Gjør om changed something in the panel: the field (or the list, or its item) scrolled to, the item it is in opened, and
// lit up for a moment. The keyboard stays on Angre. A field no longer there (its item taken away) gives way to the nearest one around it.
function reveal(field: string) {
  touched = field;
  let el: HTMLElement | null = null;
  for (let path = place(field); !el && path.length; path = path.slice(0, -1)) {
    const w = at(path);
    el = panel.querySelector(`[data-path="${w}"], [data-at="${w}"], [data-velg="${w}"], [data-sikte="${w}"]`);
  }
  const box = el?.closest<HTMLElement>('.fld, .grp, .item');
  if (!box) return;
  for (let d = box.closest('details'); d; d = d.parentElement!.closest('details')) d.open = true;
  box.scrollIntoView({ block: 'center' });
  box.classList.remove('km-blink');
  void box.offsetWidth;   // so the light starts again on a field lit a moment ago
  box.classList.add('km-blink');
  setTimeout(() => box.classList.remove('km-blink'), 1600);
}
undoButton.addEventListener('click', () => undo('undo'));
redoButton.addEventListener('click', () => undo('redo'));

// Where in the room a field is, and what was done to it, for Angre: "2 · Fakta: «Utseende» Filmklapper", "Hele siden: «Navn»"
const where = () => typeof open === 'number' ? `${open} · ${kind(open)}` : 'Hele siden';
function edited(path: Path, el: HTMLInputElement) {
  const f = fieldAt(path), value = f.options?.multiple ? `${el.value} ${el.checked ? 'på' : 'av'}` : f.type === 'select' ? choices(f).find(c => c.value === el.value)?.label : f.type === 'boolean' ? el.checked ? 'på' : 'av' : '';
  return `${where()}: «${f.label}»${value ? ` ${value}` : ''}`;
}

// What she does in the panel goes into the draft, is checked against the form, and is drawn after the pause
panel.addEventListener('input', e => {
  const el = e.target as HTMLInputElement;
  if (!el.dataset.path) return;
  const path = place(el.dataset.path), typed = el.matches('textarea, input:not([type="radio"], [type="checkbox"])');
  if (!typed || typing !== el.dataset.path) step(edited(path, el), open ?? undefined, open ?? undefined, el.dataset.path);
  if (typed) typing = el.dataset.path;
  // As the tool stores it: a number as a number (anything else is left for the check to name), on or off as true or false
  // Several choices in one field: those chosen, in the form's order
  const several = el.dataset.flere !== undefined && [...panel.querySelectorAll<HTMLInputElement>(`[data-path="${el.dataset.path}"]:checked`)].map(c => c.value);
  set(page.draft, path, several || el.type === 'checkbox' ? several || el.checked : el.type === 'number' && el.value !== '' ? Number(el.value) : el.value);
  summed(el);
  changed();
});
// A list item's folded line, after a field in it changed
function summed(el: Element) {
  const item = el.closest<HTMLElement>('details.item');
  if (item) item.querySelector('summary > .t')!.textContent = summary(item.dataset.summary || undefined, get(page.draft, place(item.dataset.at!)), Number(item.dataset.at!.split('.').at(-1)));
}
panel.addEventListener('focusout', e => { if ((e.target as HTMLElement).dataset.path === typing) typing = null; });
panel.addEventListener('click', e => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!button || button.disabled) return;
  const d = button.dataset;
  if (d.close !== undefined) return close();
  if (d.play !== undefined) return entrance();
  if (d.velkommen !== undefined) return welcome();
  if ((d.view === 'maler' && tried) || (d.view === 'versjoner' && looking)) {   // from a template tried, or a version, back to the list
    untry();
    render();
    return $('#panel-title').focus();
  }
  if (d.view) return show(d.view as Exclude<View, number | null>);
  if (d.open) return show(Number(d.open));
  if (d.move) {
    const [n, by] = d.move.split(' ').map(Number);
    return move(n - 1, n - 1 + by, `[data-move="${n + by} ${by}"]`);
  }
  if (d.fjern !== undefined) return remove(open as number);
  if (d.ny !== undefined) return add(...d.ny.split(' ') as [string, string]);
  if (d.mal) return tryTemplate(d.mal);
  if (d.bruk !== undefined) return useTemplate();
  if (d.versjon) return look(Number(d.versjon));
  if (d.tilbake !== undefined) return restore();
  if (d.eldre !== undefined) {
    button.disabled = true;
    button.textContent = 'Henter …';
    return fetchList(page, true);
  }
  if (d.velg) return choose(place(d.velg), button);
  if (d.uten) return photo(place(d.uten), '');
  // A list's items: one more, with the starting values the form gives a new one, opened; or one fewer. The panel is made again.
  if (d.flytt) {
    const [item, by] = d.flytt.split(' '), path = place(item), from = Number(path.at(-1));
    return moveItem(path.slice(0, -1), from, from + Number(by), `[data-flytt="${at([...path.slice(0, -1), from + Number(by)])} ${by}"]`);
  }
  if (d.add) {
    const path = place(d.add), items = (get(page.draft, path) ?? []) as unknown[];
    step(`${where()}: la til i «${fieldAt(path).label}»`, open ?? undefined, open ?? undefined, at(path));
    set(page.draft, path, [...items, fresh(fieldAt(path))]);
    if (!kinds()) goToItem = at([...path, items.length]);
    render();
    changed();
    const item = panel.querySelector<HTMLDetailsElement>(`details[data-at="${at([...path, items.length])}"]`)!;
    item.open = true;
    item.querySelector<HTMLElement>('input, textarea')?.focus();
  }
  if (d.remove) {
    const path = place(d.remove), list = path.slice(0, -1);
    step(`${where()}: fjernet fra «${fieldAt(list).label}»`, open ?? undefined, open ?? undefined, at(path));
    (get(page.draft, list) as unknown[]).splice(Number(path.at(-1)), 1);
    render();
    changed();
    panel.querySelector<HTMLElement>(`[data-add="${at(list)}"]`)?.focus();
  }
});
// Photos (module E6, photos.ts). "Velg et bilde" opens the list of the site's photos; the one picked goes into the draft, and the
// keyboard then goes to its description if it has one not written yet (the form requires it), otherwise back to the button. A tap on
// a photo above its focus point's numbers sets the point there. Each is one step for Angre.
function choose(path: Path, opener: HTMLElement) {
  const f = fieldAt(path);
  pick({ to: `${where()}: «${f.label}»`, folder: f.options!.path!, current: String(get(page.draft, path) ?? ''), chosen: image => photo(path, image), opener });
}
function photo(path: Path, image: string) {
  step(`${where()}: «${fieldAt(path).label}» ${image ? image.split('/').at(-1) : 'fjernet'}`, open ?? undefined, open ?? undefined, at(path));
  set(page.draft, path, image);
  // Another portrait: the face is somewhere else in it, so it is placed anew (Om oss)
  const person = path.slice(0, -1), face = fieldAt(person).fields?.find(f => f.component === 'ansikt')?.name;
  if (face) delete (get(page.draft, person) as Record<string, unknown>)[face];
  refresh();
  changed();
  const alt = panel.querySelector<HTMLTextAreaElement>(`[data-path="${at([...path.slice(0, -1), 'alt'])}"]`);
  if (face) return reveal(at([...person, face]));
  (image && alt && !alt.value.trim() ? alt : panel.querySelector<HTMLElement>(`[data-velg="${at(path)}"]`))?.focus();
}
panel.addEventListener('click', e => {
  const flate = (e.target as Element).closest<HTMLElement>('.flate'), portrait = flate?.closest<HTMLElement>('[data-ansikt]');
  if (!flate) return;
  if (portrait) {   // the face, placed with two taps: one step for Angre, once both are there
    const face = faceTapped(e, portrait), path = place(portrait.dataset.ansikt!);
    if (!face) return faces(panel, page.draft);
    step(`${where()}: «${fieldAt(path).label}» plassert`, open ?? undefined, open ?? undefined, at(path));
    set(page.draft, path, face);
    for (const [k, v] of Object.entries(face)) {
      const input = panel.querySelector<HTMLInputElement>(`[data-path="${at([...path, k])}"]`);
      if (input) input.value = String(v);
    }
    return changed();
  }
  const path = place(flate.closest<HTMLElement>('[data-sikte]')!.dataset.sikte!), { x, y } = tapped(e, flate);
  step(`${where()}: «${fieldAt(path).label}» ${x} og ${y}`, open ?? undefined, open ?? undefined, at(path));
  set(page.draft, [...path, 'x'], x);
  set(page.draft, [...path, 'y'], y);
  for (const [k, v] of [['x', x], ['y', y]] as const) {
    const input = panel.querySelector<HTMLInputElement>(`[data-path="${at([...path, k])}"]`);
    if (input) input.value = String(v);
  }
  changed();
});
// The panel made again where it stands: the list items that were open stay open, it keeps its place, and the keyboard stays where it
// was, in a field at the same letter (found in a keyboard check, module E7b: the earlier versions' list, arriving after the panel
// opened, left the keyboard on nothing; and so would the photos' small copies, arriving while she types in a part's field)
const FOCUSABLE = 'h2[tabindex], button, input, textarea, select, summary, a[href]';
function refresh() {
  const opened = [...panel.querySelectorAll<HTMLElement>('details[open]')].map(d => d.dataset.at), top = panel.scrollTop;
  const was = [...panel.querySelectorAll(FOCUSABLE)].indexOf(document.activeElement!), field = document.activeElement as HTMLInputElement;
  const caret = was >= 0 && typeof field.selectionStart === 'number' ? [field.selectionStart, field.selectionEnd ?? field.selectionStart] as const : null;
  render();
  for (const a of opened) panel.querySelector(`details[data-at="${a}"]`)?.setAttribute('open', '');
  const now = panel.querySelectorAll<HTMLInputElement>(FOCUSABLE)[was];
  now?.focus({ preventScroll: true });
  if (caret && now && typeof now.selectionStart === 'number') now.setSelectionRange(...caret);
  panel.scrollTop = top;
}
// The photos' small copies are fetched as the room opens, and a panel open by then is made again with them. New photos kept here that the
// site has now, or that no draft uses any more, are let go of: as the room opens, and when a save is through.
const inUse = (image: string) => pages.some(p => [text(p), p.utkast?.text, p.last?.text].some(t => t?.includes(`"${image}"`)));
loaded.then(() => renew(inUse)).then(() => { if (open !== null && panel.querySelector('[data-velg]')) refresh(); });

// A logo let go at another size (corner.ts), in percent; the panel's number follows, open or not
function resized(i: number, percent: number) {
  const path = ['supporters', i, 'size'];
  step(`${named(path)} ${percent}`, 'page', 'page', at(path));
  set(page.draft, path, percent);
  const input = panel.querySelector<HTMLInputElement>(`[data-path="${at(path)}"]`);
  if (input) input.value = String(percent);
  frameDoc().querySelector('body > .km-navn')?.remove();
  changed();
}

// The form's field at a place in the draft: by name in a group, by kind in "Delene på siden", an item in any other list
function fieldAt(path: Path): Field {
  let f = page.form;
  for (const k of path) {
    if (typeof k === 'string') f = f.fields!.find(x => x.name === k)!;
    else if (f.type === 'block') f = f.blocks!.find(b => b.name === page.draft.sections[k]?._block)!;
    else f = { ...f, list: false };
  }
  return f;
}

// The parts: added from the gallery, at the end of the list as in the form, with its panel open; moved one place or dragged;
// removed, with Angre to bring it back instead of a question first
function add(name: string, look: string) {
  const block = kinds()!.find(b => b.name === name)!, part: Record<string, unknown> = { _block: name, ...fresh(block) };
  if (look) part.look = look;
  const n = sections().length + 1;
  step(`La til ${block.label}`, 'add', n);
  (page.draft.sections ??= []).push(part);
  goTo = n;
  show(n);
  changed();
  toast(`La til ${block.label} nederst på siden.`);
}
// from, to: places in the list from 0. focus: the button to keep the keyboard on, in the list or panel made again.
function move(from: number, to: number, focus?: string) {
  const list = sections();
  if (from === to || to < 0 || to >= list.length) return render();   // a drag given up, or put back where it was
  const name = kind(from + 1), here = typeof open === 'number';
  step(`Flyttet ${name} fra plass ${from + 1} til ${to + 1}`, here ? from + 1 : undefined, here ? to + 1 : undefined);
  list.splice(to, 0, ...list.splice(from, 1));
  if (here) open = to + 1;   // the panel goes with its part
  goTo = to + 1;
  render();
  mark();
  changed();
  toast(`Flyttet ${name} til plass ${to + 1}.`);
  const keep = focus && panel.querySelector<HTMLButtonElement>(focus);
  (keep && !keep.disabled ? keep : panel.querySelector<HTMLElement>(`[data-move^="${to + 1} "]:not([disabled])`) ?? $('#panel-title')).focus({ preventScroll: true });
}
// An item of a list in a page's own fields (Om oss's team and board), moved one place or dragged. The items open stay open.
function moveItem(list: Path, from: number, to: number, focus?: string) {
  const items = get(page.draft, list) as unknown[], f = fieldAt(list);
  if (from === to || to < 0 || to >= items.length) return refresh();
  const lines = () => [...panel.querySelectorAll<HTMLDetailsElement>(`.list[data-at="${at(list)}"] > .item`)];
  const put = <T>(a: T[]) => { a.splice(to, 0, ...a.splice(from, 1)); return a; };
  // Dragged, the lines already stand as they will; with a button, as they were
  const shown = lines(), dragged = shown[to]?.dataset.at === at([...list, from]), opened = dragged ? shown.map(d => d.open) : put(shown.map(d => d.open));
  const name = summary(typeof f.list === 'object' ? f.list.collapsible?.summary : undefined, items[from], from);
  step(`${where()}: flyttet ${name} til plass ${to + 1}`, open ?? undefined, open ?? undefined, at(list));
  put(items);
  goToItem = at([...list, to]);
  const top = panel.scrollTop;
  render();
  lines().forEach((d, i) => { d.open = opened[i]; });
  panel.scrollTop = top;
  changed();
  toast(`Flyttet ${name} til plass ${to + 1}.`);
  const keep = focus && panel.querySelector<HTMLButtonElement>(focus);
  (keep && !keep.disabled ? keep : lines()[to].querySelector<HTMLElement>(focus ? '[data-flytt]:not([disabled])' : 'summary'))?.focus({ preventScroll: !focus });
}
function remove(n: number) {
  const name = `${n} · ${kind(n)}`;
  step(`Fjernet ${name}`, n, null);
  sections().splice(n - 1, 1);
  close(false);
  changed();
  toast(`Fjernet ${name}. Angre henter den tilbake.`);
  undoButton.focus();
}
dragging(panel, (from, to, list) => list === undefined ? move(from, to) : moveItem(place(list), from, to));

// "Start fra en mal": a template is tried first, on the page in the frame, with her top, look and facts; only "Bruk malen" puts its
// parts in the draft, as the form's button does (src/lib/maler.ts): only the parts change. Angre brings back the parts before.
// The page in the frame instead of her draft: a template tried, its parts on her page; or an earlier version looked at (module E11)
const instead = () => tried ? `${JSON.stringify({ ...page.draft, sections: tried.sections }, null, 2)}\n` : looking?.tekst ?? null;
function tryTemplate(id: string) {
  tried = page.templates.find(t => t.id === id)!;
  render();
  $('#panel-title').focus();
  goTo = 1;
  draw.now(page.side, instead()!);
  busy();
}
// Back to her own page in the frame
function untry() {
  tried = looking = null;
  draw.now(page.side, text());
  busy();
}
function useTemplate() {
  const t = tried!;
  step(`Malen «${t.name}»`, 'parts', 'parts');
  page.draft.sections = structuredClone(t.sections);
  tried = null;
  showsTried = false;   // the page in the frame is now the draft
  show('parts');
  changed();
  toast(`Siden har nå malens deler. Angre henter de forrige tilbake.`);
}

// "Tidligere versjoner" (module E11; versions.ts): every save of the page, fetched anew each time the list is opened from the bar, so
// a save made since, here or elsewhere, is in it. A version is looked at on the page in the frame, as a template tried: nothing
// changes until "Gå tilbake til denne", which makes it her draft, one step for Angre; Lagre then saves it as a new version.
versionsButton.addEventListener('click', () => {
  if (open === 'versjoner') return close();
  page.versions = null;
  show('versjoner');
  fetchList(page);
});
// The list from the server, or the next, older one (more), shown if the panel still shows the list
async function fetchList(p: typeof page, more = false) {
  const had = more && p.versions && 'list' in p.versions ? p.versions : undefined;
  const got = await fetchVersions(p.side, had?.eldre ?? undefined);
  if ('melding' in got) {
    if (had) toast(got.melding); else p.versions = got;
  } else {
    p.versions = listed([...had?.list ?? [], ...got.versjoner], got, part => kindOf(part as never, kinds(p) ?? []),
      name => p.form.fields!.find(f => f.name === name)?.label);
  }
  if (p !== page || open !== 'versjoner' || looking) return;
  refresh();
  if (had) panel.querySelector<HTMLElement>(`[data-versjon="${had.list.length}"]`)?.focus();   // the first one fetched now
}
function look(i: number) {
  const v = page.versions && 'list' in page.versions ? page.versions.list[i] : null;
  if (!v?.tekst) return;
  looking = v;
  render();
  $('#panel-title').focus();
  draw.now(page.side, v.tekst);
  busy();
}
function restore() {
  const v = looking!;
  step(`Gikk tilbake til versjonen fra ${when(v.tid)}`);
  page.draft = JSON.parse(v.tekst!);
  looking = null;
  showsTried = false;   // the page in the frame is now the draft
  close(false);
  changed();
  const then = !unsaved() ? '' : page.shown ? ' Lagre den som utkast, eller publiser den.' : ' Trykk Lagre for å lagre den slik.';
  toast(`Siden er nå slik den var ${when(v.tid)}.${then} Angre henter det du hadde, tilbake.`);
  undoButton.focus();
}

// "Spill av inngangen": the part's entrance once more, where it can be seen
function entrance() {
  const part = typeof open === 'number' ? partOn(open) : null;
  if (!part) return;
  part.scrollIntoView({ block: 'start' });
  part.classList.remove('pre', 'go');
  void part.offsetWidth;   // so the browser sees the entrance end before it starts again
  part.classList.add('go');
}

// The warning, when her draft started from a version of the page, or of its draft on GitHub, that has been saved over since (in the
// form, or from another browser), found when the room opens or when Lagre is refused for it: keep the draft, which a save then puts in
// place of what is saved now, or start again from what is saved now (Angre brings the draft back): the draft on GitHub, unless the page
// was saved in the form after it began, then the page
function warn() {
  warning.hidden = !page.warn;
}
warning.addEventListener('click', e => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!button) return;
  page.warn = false;
  warn();
  page.base = page.version;
  page.drafted = page.utkast?.version ?? '';
  page.known = knowing(undefined, [], []);
  if (button.dataset.nytt === undefined) {
    remember();
    return (kinds() ? all : whole).focus();
  }
  step('Begynte fra den lagrede siden');
  page.draft = JSON.parse(page.utkast?.base === page.version ? page.utkast.text : page.text);
  if (open !== null) close(false);
  mark();
  changed();
  toast('Du ser nå siden slik den er lagret. Angre henter utkastet ditt tilbake.');
  undoButton.focus();
});

// Lagre (module E5): the draft, checked by the form's rules here first and by the server again, saved on GitHub as one commit in
// place of the version it began from (src/pages/klipperommet/lagre.ts). Then the status line follows the automatic checks until the
// save is live, or stopped (post@ gets the notice). New photos go with it, in the same commit (local.ts). Saved elsewhere since: nothing is overwritten, the room is handed what is saved
// now, and the warning lets her choose. Her draft is kept in the browser until the save is through.
// Where it goes (module E10, To): the page itself ('siden'), or the page's draft on GitHub ('utkast'). While visitors see the page,
// Lagre saves the draft, and Publiser the page, which puts it live: the overview comes first, with the choice (approved), and the draft
// on GitHub goes with it.
type To = 'siden' | 'utkast';
let saving = false;
const report = (words: string, how: '' | 'ok' | 'bad' = '') => { saveStatus.textContent = words; saveStatus.className = `lagring ${how}`; };
async function save(to: To, approved = false) {
  if (saving) return;
  if (looking) return toast('Du ser på en tidligere versjon. Trykk «Gå tilbake til denne» for å fortsette fra den, eller «Tilbake».');
  if (!pending(to)) return toast(to === 'siden' && page.shown ? 'Ingenting nytt å publisere.' : 'Ingenting nytt å lagre.');
  // A page's own words, tidied just before they are saved (src/lib/rydd.ts)
  const tidy = kinds() ? page.draft : tidied(page.draft, page.form);
  if (JSON.stringify(tidy) !== JSON.stringify(page.draft)) {
    page.draft = tidy;
    if (open !== null) refresh();
    changed();
    if (!pending(to)) return toast(to === 'siden' && page.shown ? 'Ingenting nytt å publisere.' : 'Ingenting nytt å lagre.');
  }
  const p = page, broken = refused(p.draft, p.form).filter(b => to === 'siden' || kinds(p) || !unfilled(b));   // Om oss's draft can wait for a portrait (lagring.ts)
  if (broken.length) {
    const said = broken.slice(0, 3).map(b => `${named(b.path)} ${b.no}`);
    return report(`Ikke lagret: ${broken.length === 1 ? 'ett felt' : `${broken.length} felt`} må rettes først. ${said.join(' ')}${broken.length > 3 ? ' …' : ''}`, 'bad');
  }
  if (to === 'siden' && p.shown && !approved) return overview(true);
  const words = text(p), draft = JSON.stringify(p.draft), known = p.known.side.length || p.known.utkast.length ? { eller: p.known } : {};
  saving = true;
  buttons();
  clearTimeout(p.following);
  report('Lagrer …');
  const not = (why = 'Ikke lagret: fikk ikke kontakt. Er du logget ut? Last inn siden på nytt; utkastet ditt er husket i denne nettleseren.') => {
    saving = false;
    report(why, 'bad');
    buttons();
  };
  const lacking = await missing(words);
  if (lacking.length) {
    return not(`Ikke lagret: ${lacking.length === 1 ? `bildet ${lacking[0]} er` : `bildene ${lacking.join(', ')} er`} ikke på nettsiden ennå. Er det nettopp lagret fra en annen maskin, vent 5–10 minutter. Ellers velg det på nytt.`);
  }
  // Her new photos first, for the save to bring along (local.ts). The copy on the Mac sends none: its save is refused below
  const photos = data.saving ? await sendAhead(words) : { bilder: [] };
  if (!('bilder' in photos)) return not(photos.melding);
  // Not followed anywhere: logged out, Access would send it to its login page, and that is no save
  const answer = await fetch('/klipperommet/lagre', { method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
    body: JSON.stringify({ side: p.side, text: words, base: p.base, utkast: p.drafted, til: to, ...known, ...(photos.bilder.length && photos) }) }).catch(() => null);
  const body = await answer?.json().catch(() => null) ?? {};
  saving = false;
  if (answer?.ok && typeof body.version === 'string' && typeof body.commit === 'string') {
    const before = p.last?.before ?? { text: p.text, version: p.version, utkast: p.utkast, base: p.base, drafted: p.drafted };
    p.known = knowing(p.known, [p.base, ...(to === 'siden' ? [body.version] : [])], [p.drafted, to === 'utkast' ? body.version : '']);
    if (to === 'utkast') {
      const base = body.base ?? p.base;
      Object.assign(p, { base, utkast: { text: words, version: body.version, base, by: body.by ?? '', saved: body.saved ?? '' }, drafted: body.version });
    } else Object.assign(p, { text: words, version: body.version, base: body.version, utkast: null, drafted: '' });
    report(checking(p, to));
    Object.assign(p, { saved: draft, savedText: words, without: false });
    p.last = { commit: body.commit, at: new Date().toISOString(), to, version: body.version, text: words, before, eller: p.known };
    keepSent(p.side, p.last);
    remember(p);   // forgotten, unless she changed more while it was saved
    if (p === page && open === 'versjoner' && !looking) fetchList(p);   // the list open: with this save in it
    p.following = setTimeout(() => follow(p), FOLLOW);
  } else if (answer?.status === 409 && typeof body.text === 'string') {
    savedAs(p, { text: body.text, version: body.version, utkast: body.utkast ?? null });
    p.warn = true;
    if (p === page) warn();
    report(`${body.melding} Velg i den gule boksen.`, 'bad');
  } else not(body.melding);
  buttons();
}
saveButton.addEventListener('click', () => save(lagre()));
publishButton.addEventListener('click', () => save('siden'));
// Where something the form refuses is, in her words: "2 · Fakta: «Overskrift»", "Hele siden: «Navn»"
function named(path: Path) {
  const n = path[0] === 'sections' && typeof path[1] === 'number' ? path[1] + 1 : 0;
  let label: string | undefined;
  try { label = fieldAt(path)?.label; } catch { /* a field the form doesn't have */ }
  // On a page without parts, which person it is: "Teamet, Kari Nordmann: «Portrett»"
  const list = !n && !kinds() && typeof path[1] === 'number' ? fieldAt([path[0]]) : undefined;
  const item = list && `${list.label}, ${summary(typeof list.list === 'object' ? list.list.collapsible?.summary : undefined, get(page.draft, path.slice(0, 2)), Number(path[1]))}`;
  return `${n ? `${n} · ${kind(n)}` : item ?? 'Hele siden'}${label ? `: «${label}»` : ''}`;
}

// What is saved on GitHub, as the room has it from now on: her work as saved is the page, or its draft
function savedAs(p: typeof page, { text, version, utkast }: Saved) {
  Object.assign(p, { text, version, utkast });
  const now = from(p).text;
  Object.assign(p, { saved: JSON.stringify(JSON.parse(now)), savedText: now });
}

// What becomes of her last save of a page (p.last), asked every FOLLOW ms (src/pages/klipperommet/sjekk.ts) for up to GIVE_UP; and
// once more each time the room is opened, until it is known (opening: nothing is said then of a save that went well), for up to a week
const FOLLOW = 10_000, GIVE_UP = 20 * 60_000, WEEK = 7 * 24 * 60 * 60_000;
const checking = (p: typeof page, to: To) => `${to === 'utkast' ? 'Utkastet er lagret, og vises ikke for alle før du trykker Publiser' : `${p.name} er lagret`}. De automatiske sjekkene går nå; det tar 5–10 minutter …`;
async function follow(p: typeof page, opening = false) {
  const s = p.last!, age = Date.now() - Date.parse(s.at);
  const state = await fetch(`/klipperommet/sjekk?lagring=${s.commit}`).then(r => r.ok ? r.json() : null).catch(() => null);
  if (p.last !== s) return;   // saved again meanwhile: that save is followed, and takes this one with it
  if (state?.sjekk === 'ferdig') {
    settled(p);
    p.known = knowing(undefined, [], []);
    remember(p);
    renew(inUse, !opening);
    if (!opening) report(s.to === 'utkast' ? `Lagret ✓ Utkastet er sjekket, og ligger på forhåndsvisningen: filmlabung.no${p.preview}`
      : p.shown ? `Publisert ✓ ${p.name} er ute ${p.where}.` : `Lagret ✓ ${p.name} er sjekket, og ligger på forhåndsvisningen: filmlabung.no${p.hidden}`, 'ok');
    return;
  }
  if (state?.sjekk === 'stoppet') return stopped(p);
  if (age > WEEK) return settled(p);
  if (age > GIVE_UP) return opening ? undefined : report(`Sjekkene tar lenger tid enn vanlig.${keeps ? ' Du kan lukke siden: går noe galt, får du vite det neste gang du åpner Klipperommet.' : ''}`);
  if (state?.sjekk === 'erstattet') report('En nyere lagring kom rett etter. Den sjekkes nå, med denne.');
  else if (opening && state) report(checking(p, s.to));
  p.following = setTimeout(() => follow(p), FOLLOW);
}
function settled(p: typeof page) {
  p.last = null;
  keepSent(p.side, null);
}
// The checks stopped it (README, "When a save is stopped"): the page is as it was, GitHub sets the save aside, and her work is her draft
// again, kept in this browser, for Lagre to save once more when it's sorted. Not hers to mend, so the message says only that.
function stopped(p: typeof page) {
  const s = p.last!;
  settled(p);
  // As saved, what there was before; unless the room was opened since, and has what GitHub has now
  if (s.version === (s.to === 'siden' ? p.version : p.utkast?.version)) savedAs(p, s.before);
  if (p.without) {
    // Her work from the save; Angre brings back what the room opened with
    if (p === page && (tried || looking)) untry();
    p.steps.did({ state: { draft: JSON.stringify(p.draft) }, what: 'Hentet fram endringen som ikke er publisert' });
    Object.assign(p, { draft: JSON.parse(s.text), base: s.before.base, drafted: s.before.drafted, without: false });
    p.warn ||= savedSince({ base: p.base, utkast: p.drafted, eller: p.known }, from(p));
    if (p === page) {
      if (open !== null) close(false);
      mark();
      changed();
      warn();
    }
  }
  remember(p);
  buttons();
  report(`Endringen i ${p.name} er ikke publisert ennå. Siden er som før, og arbeidet ditt er tatt vare på her.`, 'bad');
  notPublished();
}
// The message, over everything, whatever she is doing; once for each save stopped
function notPublished() {
  if (!notOut.open) notOut.showModal();
  $('#ikke-ute-tittel').focus();
}

// The overview ("Oversikt"; Christopher, 2026-12-04): the whole page at once, small, as a phone shows it, so its order, colours,
// photos and rhythm can be seen together. Drawn from the drawing in the frame, as visitors will see the page: without the hidden
// pages' strip and list, and without the parts not finished yet, which /kurs/ leaves out (said under the title). Into a frame of its
// own as tall as the page, with --skjerm set to a phone's screen, so the parts sized by the screen are as on a phone (Section.astro),
// and a line where each phone screen ends. Nothing on it can be pressed (inert), and its films stand still.
// Before Publiser it is the last look (publish): "Godkjenn og publiser" saves; "Noe er ikke riktig? Gå tilbake", or Esc, saves nothing.
const PHONE = { width: 390, height: 700 };   // a phone's screen with the browser's bars, in CSS pixels
async function overview(publish: boolean) {
  $('#ov-tittel').textContent = publish ? 'Se over siden før den publiseres' : 'Oversikt';
  const about = $('#ov-om');
  about.textContent = publish ? `Slik blir ${page.name} ${page.where}, på en telefon. Er alt riktig?` : 'Hele siden slik en telefon viser den.';
  $('#ov-valg').hidden = !publish;
  calendarCard();
  ov.querySelector<HTMLElement>('.panel-h [data-lukk]')!.hidden = publish;
  const area = $('#ov-flate');
  area.replaceChildren();
  ov.showModal();
  $('#ov-tittel').focus();
  if (publish && tried) untry();   // what is published is her draft, not a template tried
  await drawnNow();
  if (!ov.open || !inFrame) return;
  const next = prepare(inFrame), unfinished = next.querySelectorAll('.course > .s:has(> .mark)');
  next.querySelectorAll('.course > .notes').forEach(el => el.remove());
  unfinished.forEach(el => el.remove());
  if (unfinished.length) about.textContent += ` ${unfinished.length === 1 ? 'Én del er' : `${unfinished.length} deler er`} ikke med, fordi ${unfinished.length === 1 ? 'den' : 'de'} ikke er ferdig${unfinished.length === 1 ? '' : 'e'} ennå.`;
  about.textContent += ' Den stiplede linja viser hvor hver skjerm slutter.';
  // Small enough to show some two screens at once, never under a third or over half
  const scale = Math.min(.5, Math.max(.3, (area.clientHeight - 40) / (PHONE.height * 2.2)));
  const side = Object.assign(document.createElement('div'), { className: 'ov-side' }), view = document.createElement('iframe');
  view.title = 'Oversikt over siden';
  view.style.transform = `scale(${scale})`;
  side.append(view);
  area.append(side);
  const doc = view.contentDocument!;
  doc.open();
  doc.write(`<!doctype html>\n${next.documentElement.outerHTML}`);
  doc.close();
  doc.documentElement.style.setProperty('--skjerm', `${PHONE.height}px`);
  doc.addEventListener('play', e => (e.target as HTMLMediaElement).pause(), true);
  // As tall as the page, and the lines where each screen ends, again whenever the page's height changes (its photos, its fonts)
  const fit = () => {
    const height = Math.max(PHONE.height, doc.documentElement.scrollHeight);
    view.style.height = `${height}px`;
    side.style.width = `${PHONE.width * scale}px`;
    side.style.height = `${height * scale}px`;
    side.querySelectorAll('.skjerm').forEach(line => line.remove());
    for (let n = 1; n * PHONE.height < height; n++) side.insertAdjacentHTML('beforeend',
      `<div class="skjerm" style="top: ${n * PHONE.height * scale}px"><span>${n === 1 ? 'Første skjerm' : `${n}.`}</span></div>`);
  };
  view.style.width = `${PHONE.width}px`;
  fit();
  new (doc.defaultView as typeof window).ResizeObserver(fit).observe(doc.documentElement);
}
// The course as Kalender and Hjem's tickets will show it once published (asEvent, src/lib/kurs.ts): the picture chosen for the calendar,
// else the one at the top; its name, dates, hours and short line. "Bytt bildet i kalenderen" leads to that field in Hele siden.
// Only on the course page: the page between courses is never in the calendar.
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
function calendarCard() {
  const card = $('#ov-kal');
  card.hidden = page.side !== 'kurset';
  if (card.hidden) return card.replaceChildren();
  const c = (page.draft.course ?? {}) as Record<string, unknown>, top = (page.draft.top ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => typeof v === 'string' ? v.trim() : '';
  const own = str(c.image), image = own || str(top.image), pic = image && small(image);
  const when = isDay(c.start) ? dates({ start: c.start, end: isDay(c.end) ? c.end : c.start }) : '';
  const line = [`<b>${esc(str(c.name) || 'Kurset uten navn')}</b>`, when, str(c.time)].filter(Boolean).join(' · ');
  card.innerHTML = `${pic ? `<img ${pic} alt="">` : '<span class="tomt"></span>'}<div><h3>Slik vises kurset i kalenderen</h3>
    <p>${line}</p><p>${esc(str(c.lead)) || 'Ingen kort linje ennå.'}</p><p class="help">${own ? 'Et eget bilde for kalenderen.' : 'Bildet øverst på siden.'}</p></div>
    <div class="chips"><button class="tbtn" type="button" data-kalbilde>${own ? 'Bytt bildet i kalenderen' : 'Velg et annet bilde for kalenderen'}</button></div>`;
}
ov.addEventListener('click', e => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!button) return;
  if (button.dataset.kalbilde !== undefined) {
    ov.close();
    show('page');
    const field = at(['course', 'image']);
    reveal(field);
    panel.querySelector<HTMLElement>(`[data-velg="${field}"]`)?.focus();
    return;
  }
  if (button.dataset.godkjenn !== undefined) {
    ov.close();
    save('siden', true);
  } else if (button.dataset.lukk !== undefined) ov.close();
});
ov.addEventListener('close', () => $('#ov-flate').replaceChildren());
$('#oversikt').addEventListener('click', () => overview(false));

// "Skjul merkene": the page without the room's marks, the bands of the parts not on it and the line round the open part (marks.css),
// to see it undisturbed; pressed again ("Vis merkene"), they are back. It stays so as pages are opened.
marksButton.addEventListener('click', () => {
  bare = !bare;
  frameDoc().documentElement.classList.toggle('km-uten', bare);
  marksButton.classList.toggle('av', bare);
  marksButton.querySelector('.ord')!.textContent = marksButton.title = bare ? 'Vis merkene' : 'Skjul merkene';
  toast(bare ? 'Merkene er skjult. «Vis merkene» henter dem tilbake.' : 'Merkene er tilbake.');
});

// The bar: which page, how wide, the parts and the whole page's fields
whole.addEventListener('click', () => open === 'page' && !resting ? close() : show('page', true, true, true));
helpButton.addEventListener('click', () => open === 'hjelp' ? close() : show('hjelp'));
all.addEventListener('click', () => open === 'parts' || open === 'add' || open === 'maler' ? close() : show('parts'));
const picker = $<HTMLSelectElement>('#side');
picker.addEventListener('change', () => turnTo(pages.find(p => p.side === picker.value)!));
function turnTo(to: typeof page) {
  page = to;
  picker.value = to.side;
  tried = looking = null;
  showsTried = false;
  typing = null;
  goTo = 0;
  if (open !== null) { open = null; resting = false; panel.hidden = true; expanded(); }
  live = null;
  inFrame = '';
  frame.title = `Siden: ${page.name}`;
  opened();
}
$('#bredde').addEventListener('change', e => { $('.stage').dataset.bredde = (e.target as HTMLInputElement).value; fit(); });
column.addEventListener('change', fit);
document.addEventListener('keydown', keys);

// A page opened: drawn as it is now, its own Angre, its warning, where Lagre puts it; and said if it is her draft from before, or the
// page's draft from GitHub
function opened() {
  frame.setAttribute('aria-busy', 'true');
  draw.now(page.side, text());
  buttons();
  warn();
  // Publiser beside Lagre while visitors see the page (the overview comes first); under the name, which it is; Delene if it has parts
  publishButton.hidden = !page.shown;
  all.hidden = !kinds();
  if (open === null) { rest(); expanded(); }
  goesTo.textContent = !data.saving ? 'En prøve på denne maskinen: herfra lagres ingenting'
    : page.shown ? `${page.name} vises for alle ${page.where}` : `${page.name} vises ikke for alle ennå`;
  if (page.restored && !page.warn) toast('Utkastet ditt fra denne nettleseren er hentet fram igjen.');
  else if (page.fetched && !page.warn) toast(`Utkastet som ${page.utkast!.by || 'ble'} lagret ${when(page.utkast!.saved)}, er hentet fram.${page.shown ? ' Det er ikke publisert ennå.' : ''}`);
  page.restored = page.fetched = false;
}
// The guide with the page's own section first and open, the others folded under their names (Christopher, 2026-12-16). The course pages,
// built of parts, open Endre and Delene
function guideFor() {
  const box = document.createElement('div'), own = kinds() ? ['Endre', 'Delene'] : [page.name];
  box.innerHTML = $('#veiledning').innerHTML;
  const all = [...box.querySelectorAll<HTMLDetailsElement>(':scope > details')], mine = all.filter(d => own.includes(d.dataset.avsnitt!));
  for (const d of mine) d.open = true;
  box.append(...mine, ...all.filter(d => !mine.includes(d)));
  return box.innerHTML;
}
// A time as she would say it: "lørdag 9. januar kl. 14.03", with the year if it isn't this one ("fredag 27. november 2026 kl. 19.00");
// its day and its time of day, for the earlier versions' list
const day = (iso: string) => {
  const t = new Date(iso), year = t.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } as const : {};
  return t.toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long', ...year });
};
const clock = (iso: string) => new Date(iso).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
const when = (iso: string) => `${day(iso)} kl. ${clock(iso)}`;
frame.title = `Siden: ${page.name}`;
opened();
greet(() => show('hjelp'));
for (const p of pages) if (p.last) follow(p, true);
