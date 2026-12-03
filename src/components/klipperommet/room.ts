// Klipperommet, the room (module E3; README, "Klipperommet"): the course page, or the page between courses, in a frame at phone or
// PC width, drawn by the site's own parts from a draft; a mark on each part (K1), which opens that part's fields in the panel; and
// "Hele siden" for the page's own (its facts, its top, its colour and headings). The page follows as she types: after a short
// pause the server draws the whole draft (draw.ts), and only what changed is swapped into the page (swap.ts).
// The draft lives here, in memory, until the tab is closed: nothing is saved yet (module E5), nor kept in the browser (E4).
import { type Field, type Path } from '../../lib/regler';
import { drawer, type Drawing } from './draw';
import { prepare, framed } from './swap';
import { group, say, summary, fresh, at, place, get, set } from './panel';
import marks from './marks.css?inline';

// From the page (index.astro): each page the room edits, its content file's text, and its form
interface Side { side: string; name: string; text: string; form: Field }
const data: { start: string; sides: Side[] } = JSON.parse(document.getElementById('sidene')!.textContent!);
const pages = data.sides.map(s => ({ ...s, draft: JSON.parse(s.text), saved: JSON.stringify(JSON.parse(s.text)) }));
let page = pages.find(p => p.side === data.start) ?? pages[0];
const parts = (p = page) => p.form.fields!.find(f => f.name === 'sections')!;   // "Delene på siden"

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const panel = $('#panel'), whole = $('#hele'), status = $('#status');
let frame = $<HTMLIFrameElement>('#siden');
const frameDoc = () => frame.contentDocument!;

// The content file's text as Lagre will save it (module E5): untouched, exactly the file as it was; changed, laid out as the editing
// tool lays out its files (two spaces, a line at the end), so only what she changed differs from the file. Also what is drawn.
const text = (p = page) => JSON.stringify(p.draft) === p.saved ? p.text : `${JSON.stringify(p.draft, null, 2)}\n`;

// The page in the frame: live while it is a course page (a mistake in the draft can draw a page that lists what is missing
// instead); shown, the form's number of each part on it, in order
let live: ReturnType<typeof framed> | null = null, shown: number[] = [];
const draw = drawer(drawn);
const busy = () => frame.setAttribute('aria-busy', String(draw.waiting));

function drawn(drawing: Drawing | null, side: string) {
  if (side !== page.side) return;   // another page was opened since
  if (!drawing) tell('Siden kunne ikke oppdateres. Endre noe for å prøve igjen.');
  else {
    const next = prepare(drawing.html);
    // A mistake the page can't be drawn with (no name, a photo without a description): the hidden page's list of what is missing
    // is said here, and the page as it was stays in the frame until it is put right
    if (live && !next.querySelector('.course')) tell(`Siden kan ikke vises slik den er nå: ${[...next.querySelectorAll('.note li')].map(li => li.textContent).join('; ')}.`);
    else {
      tell('');
      if (!live) return load(next, drawing.parts);
      live.update(next);
      shown = drawing.parts;
      mark();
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
  doc.open();
  doc.write(`<!doctype html>\n${next.documentElement.outerHTML}`);
  doc.close();
  doc.addEventListener('DOMContentLoaded', () => {   // its scripts have run
    doc.head.append(Object.assign(doc.createElement('style'), { textContent: marks }));
    doc.addEventListener('click', clicked);
    doc.addEventListener('submit', e => e.preventDefault());
    doc.addEventListener('keydown', escape);
    if (doc.querySelector('.course')) live = framed(doc, next);
    shown = parts;
    mark();
    busy();
  }, { once: true });
}

const tell = (words: string) => { status.textContent = words; };

// The marks (K1): a tab on each part with its number in the form's list and its kind, which opens its fields
let open: number | 'page' | null = null;
const partOn = (n: number) => frameDoc().querySelector(`.km-merke[data-n="${n}"]`)?.parentElement ?? null;
const kind = (n: number) => parts().blocks!.find(b => b.name === page.draft.sections?.[n - 1]?._block)?.label ?? 'Del';
function mark() {
  [...frameDoc().querySelectorAll<HTMLElement>('.course > .s')].forEach((part, i) => {
    const n = shown[i];
    if (!n) return;
    let tab = part.querySelector<HTMLButtonElement>(':scope > .km-merke');
    if (!tab) {
      tab = Object.assign(frameDoc().createElement('button'), { type: 'button', className: 'km-merke' });
      part.prepend(tab);
    }
    const words = `<span class="n">${n}</span> ${kind(n)} <span class="e">Endre</span>`;
    if (tab.innerHTML !== words) tab.innerHTML = words;
    tab.dataset.n = String(n);
    tab.setAttribute('aria-expanded', String(open === n));
    part.classList.toggle('km-valgt', open === n);
  });
}

// In the frame: a mark opens its part's fields (or closes them); a link doesn't lead the frame away from the page, as the room
// shows only this page. A link within the page still scrolls to its place; whatever a part does with its own links goes first.
function clicked(e: MouseEvent) {
  const target = e.target as Element, tab = target.closest<HTMLElement>('.km-merke');
  if (tab) return open === Number(tab.dataset.n) ? close() : show(Number(tab.dataset.n));
  const link = target.closest('a[href]');
  if (!link || e.defaultPrevented) return;
  e.preventDefault();
  const href = link.getAttribute('href')!;
  if (href.startsWith('#')) frameDoc().getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView();
}
const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && open !== null) close(); };

// The panel: a sheet from below on phones, a column on the right on wide screens (K1)
function show(what: number | 'page') {
  open = what;
  render();
  panel.hidden = false;
  whole.setAttribute('aria-expanded', String(what === 'page'));
  mark();
  $('#panel-title').focus({ preventScroll: true });
  if (what !== 'page') partOn(what)?.scrollIntoView({ block: 'start' });
}
function render() {
  const heading = (title: string, words = '') => `<div class="panel-h"><div><h2 id="panel-title" tabindex="-1">${title}</h2>${words && `<p>${words}</p>`}</div>
    <button class="tbtn" type="button" data-close>Ferdig</button></div>`;
  if (open === 'page') panel.innerHTML = heading('Hele siden', 'Valg som gjelder hele siden.') + group(page.form, [], page.draft, ['sections']);
  else if (open !== null) {
    const block = parts().blocks!.find(b => b.name === page.draft.sections[open as number - 1]._block)!;
    panel.innerHTML = heading(`${open} · ${block.label}`) + group(block, ['sections', open - 1], page.draft.sections[open - 1], ['show']);
  }
  say(panel, page.draft, page.form);
}
function close() {
  const was = open;
  open = null;
  panel.hidden = true;
  whole.setAttribute('aria-expanded', 'false');
  mark();
  (was === 'page' ? whole : frameDoc().querySelector<HTMLElement>(`.km-merke[data-n="${was}"]`))?.focus({ preventScroll: true });
}

// What she does in the panel goes into the draft, is checked against the form, and is drawn after the pause
function changed() {
  say(panel, page.draft, page.form);
  frame.setAttribute('aria-busy', 'true');
  draw.soon(page.side, text());
}
panel.addEventListener('input', e => {
  const el = e.target as HTMLInputElement;
  if (!el.dataset.path) return;
  const path = place(el.dataset.path);
  // As the tool stores it: a number as a number (anything else is left for the check to name), on or off as true or false
  set(page.draft, path, el.type === 'checkbox' ? el.checked : el.type === 'number' && el.value !== '' ? Number(el.value) : el.value);
  const item = el.closest<HTMLElement>('details.item');
  if (item) item.querySelector('summary > span')!.textContent = summary(item.dataset.summary || undefined, get(page.draft, place(item.dataset.at!)), Number(item.dataset.at!.split('.').at(-1)));
  changed();
});
panel.addEventListener('click', e => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!button) return;
  if (button.matches('[data-close]')) return close();
  if (button.matches('[data-play]')) return entrance();
  // A list's items: one more, with the starting values the form gives a new one, opened; or one fewer. The panel is made again.
  if (button.dataset.add) {
    const path = place(button.dataset.add), items = (get(page.draft, path) ?? []) as unknown[];
    set(page.draft, path, [...items, fresh(fieldAt(path))]);
    render();
    changed();
    const item = panel.querySelector<HTMLDetailsElement>(`details[data-at="${at([...path, items.length])}"]`)!;
    item.open = true;
    item.querySelector<HTMLElement>('input, textarea')?.focus();
  }
  if (button.dataset.remove) {
    const path = place(button.dataset.remove), list = path.slice(0, -1);
    (get(page.draft, list) as unknown[]).splice(Number(path.at(-1)), 1);
    render();
    changed();
    panel.querySelector<HTMLElement>(`[data-add="${at(list)}"]`)?.focus();
  }
});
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
document.addEventListener('keydown', escape);

// "Spill av inngangen": the part's entrance once more, where it can be seen
function entrance() {
  const part = typeof open === 'number' ? partOn(open) : null;
  if (!part) return;
  part.scrollIntoView({ block: 'start' });
  part.classList.remove('pre', 'go');
  void part.offsetWidth;   // so the browser sees the entrance end before it starts again
  part.classList.add('go');
}

// The bar: which page, how wide, and the whole page's fields
whole.addEventListener('click', () => open === 'page' ? close() : show('page'));
$('#side').addEventListener('change', e => {
  page = pages.find(p => p.side === (e.target as HTMLInputElement).value)!;
  if (open !== null) { open = null; panel.hidden = true; whole.setAttribute('aria-expanded', 'false'); }
  live = null;
  frame.title = `Siden: ${page.name}`;
  frame.setAttribute('aria-busy', 'true');
  draw.now(page.side, text());
});
$('#bredde').addEventListener('change', e => { $('.stage').dataset.bredde = (e.target as HTMLInputElement).value; });

frame.title = `Siden: ${page.name}`;
draw.now(page.side, text());
