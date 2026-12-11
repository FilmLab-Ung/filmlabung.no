// Klipperommet's panel: the fields of one part, or of the whole page ("Hele siden"), made from the editing tool's own form
// (.pages.yml, read through src/lib/regler.ts): the same fields in the same order, with the form's Norwegian words, help texts,
// choices and limits, so a field added to the form appears here by itself. Laid out the K1 way: every choice as buttons, and a
// group's fields together under its name ("Visning", "Bare for Filmplakat"); a list's items folded, each under the line the form
// folds it to. What the form would refuse is said at the field as she types, by the same check the tests and the server use.
// A photo field, and a photo's focus point, are drawn by photos.ts (module E6).
// On a page without parts (Om oss), own: its lists are the page itself, so their items can be moved, by their grip or with the buttons;
// and a longer text with a limit counts its letters.
import { choices, refused, type Break, type Field, type Path } from '../../lib/regler';
import { photoField, aimer, facer } from './photos';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
// A field's place in the draft, written out: "sections.2.items.0.question" (data-path), and read back
export const at = (path: Path) => path.join('.');
export const place = (written: string): Path => written.split('.').map(k => /^\d+$/.test(k) ? Number(k) : k);
const id = (path: Path) => `f-${path.join('-')}`;
type Value = Record<string | number, unknown> | undefined;
export const get = (o: unknown, path: Path) => path.reduce<unknown>((v, k) => (v as Value)?.[k], o);
export function set(o: unknown, path: Path, value: unknown) {
  const parent = path.slice(0, -1).reduce<Value>((v, k) => (v![k] ??= {}) as Value, o as Value)!;
  parent[path.at(-1)!] = value;
}

// The fields of a group at path, value being what the draft holds there. skip: fields of the form the room leaves to other modules.
// A focus point is set on the photo in the same group, so it is handed that photo.
// A field nobody can change (a film's file name) isn't shown
export function group(f: Field, path: Path, value: unknown, skip: string[] = [], own = false): string {
  const photo = f.fields!.find(x => x.type === 'image')?.name;
  return f.fields!.filter(x => !x.readonly && !skip.includes(x.name!))
    .map(x => field(x, [...path, x.name!], (value as Value)?.[x.name!], photo && (value as Value)?.[photo], own)).join('');
}

// A list item folded, as the form folds it ("{question}", "{index}. {alt}")
export const summary = (pattern: string | undefined, item: unknown, i: number) =>
  (pattern ?? '{index}').replace(/\{(\w+)\}/g, (_, k: string) => k === 'index' ? String(i + 1) : String((item as Value)?.[k] ?? '').split('\n')[0]).trim() || `Nr. ${i + 1}`;
const pattern = (f: Field) => typeof f.list === 'object' ? f.list.collapsible?.summary : undefined;

// A new item in a list, or a new part: the starting values its form gives, also inside its groups ("Visning"), in the form's order
export function fresh(f: Field) {
  const values: Record<string, unknown> = {};
  for (const x of f.fields!) {
    if (x.default !== undefined) values[x.name!] = structuredClone(x.default);
    else if (x.type === 'object' && !x.list) {
      const inside = fresh(x);
      if (Object.keys(inside).length) values[x.name!] = inside;
    }
  }
  return values;
}

// photo: the photo in the field's group, for a focus point
function field(f: Field, path: Path, value: unknown, photo?: unknown, own = false): string {
  const help = f.description ? `<p class="help" id="${id(path)}-h">${esc(f.description)}</p>` : '';
  const msg = `<p class="msg" id="${id(path)}-m" data-msg="${at(path)}"></p>`;
  const ids = `${f.description ? `${id(path)}-h ` : ''}${id(path)}-m`, described = `aria-describedby="${ids}"`;
  if (f.list) return list(f, path, Array.isArray(value) ? value : [], help, msg, described, own);
  if (f.component === 'ansikt') return `<fieldset class="grp" data-at="${at(path)}" ${described}><legend>${esc(f.label)}</legend>${facer(path, photo)}${msg}
    <details class="tall"><summary>Skriv tallene selv</summary>${help}${group(f, path, value, [], own)}</details></fieldset>`;
  if (f.type === 'object') return `<fieldset class="grp" data-at="${at(path)}" ${described}><legend>${esc(f.label)}</legend>${help}${
    f.component === 'fokus' ? aimer(path, photo, value) : ''}${group(f, path, value, [], own)}${msg}</fieldset>`;
  if (f.type === 'select' && f.options?.multiple) return `<fieldset class="fld" ${described}><legend>${esc(f.label)}</legend>${help}<div class="chips">${choices(f).map(c =>
    `<label class="chip"><input type="checkbox" value="${esc(c.value)}" data-path="${at(path)}" data-flere${Array.isArray(value) && value.includes(c.value) ? ' checked' : ''}>${esc(c.label)}</label>`).join('')}</div>${msg}</fieldset>`;
  if (f.type === 'select') {
    // Shown as the page reads it: a choice not made yet is the form's standard one, which the page shows too
    const chosen = value ?? f.default;
    // One that may stand empty, with no standard choice, can be emptied again
    const none = own && !f.required && f.default === undefined ? [{ value: '', label: 'Ingen av disse' }] : [];
    return `<fieldset class="fld" ${described}><legend>${esc(f.label)}</legend>${help}<div class="chips">${[...none, ...choices(f)].map(c =>
      `<label class="chip"><input type="radio" name="${id(path)}" value="${esc(c.value)}" data-path="${at(path)}"${c.value === (chosen ?? '') ? ' checked' : ''}>${esc(c.label)}</label>`).join('')}</div>${msg}</fieldset>`
      + (path.at(-2) === 'view' && path.at(-1) === 'entrance' ? play() : '');
  }
  if (f.type === 'boolean') return `<div class="fld"><label class="sw"><input type="checkbox" id="${id(path)}" data-path="${at(path)}" ${described}${(value ?? f.default) === true ? ' checked' : ''}>${esc(f.label)}</label>${help}${msg}</div>`;
  if (f.type === 'image') return photoField(f, path, value, help, msg, ids);
  const required = f.required ? ' aria-required="true"' : '';
  const control = f.type === 'text'
    ? `<textarea id="${id(path)}" data-path="${at(path)}" rows="${Math.min(8, Math.max(own && counts(f) ? 5 : 2, String(value ?? '').split('\n').length + 1))}" ${described}${required}>${esc(value)}</textarea>`
    : `<input id="${id(path)}" data-path="${at(path)}" type="${f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}" value="${esc(value)}" ${described}${required}${
      f.type === 'number' ? ` inputmode="numeric"${f.options?.min !== undefined ? ` min="${f.options.min}"` : ''}${f.options?.max !== undefined ? ` max="${f.options.max}"` : ''}` : ''}>`;
  return `<div class="fld"><label for="${id(path)}">${esc(f.label)}</label>${help}${control}${counts(f) && own ? `<p class="teller" data-teller="${at(path)}" data-most="${f.options!.maxlength}"></p>` : ''}${msg}</div>`;
}
// How much of a longer text's limit is used, said under its field and over the words she types on the page
export const counts = (f: Field) => f.type === 'text' && !!f.options?.maxlength;
export const counted = (value: unknown, most: number | string) => `${String(value ?? '').length} av ${most} tegn`;

// A list: each item folded under its line, with Fjern; and Legg til below. As many as the form allows, and no fewer.
function list(f: Field, path: Path, items: unknown[], help: string, msg: string, described: string, own: boolean) {
  const { min = 0, max = Infinity } = typeof f.list === 'object' ? f.list : {}, item = { ...f, list: false };
  const moves = own && !f.fields?.some(x => x.type === 'date');   // what has a date stands by its date on the page (Kalender), wherever it is in the list
  const closed = !!f.fields?.some(x => x.readonly);   // an item has something she can't give it (a film's files): none are added or taken away here
  return `<fieldset class="grp list" data-at="${at(path)}" ${described}><legend>${esc(f.label)}</legend>${help}${items.map((v, i) =>
    `<details class="item" data-at="${at([...path, i])}" data-summary="${esc(pattern(f))}"><summary>${moves ? '<span class="grip" aria-hidden="true">⋮⋮</span>' : ''}<span class="t">${esc(summary(pattern(f), v, i))}</span><span class="bad-note">Må rettes</span></summary>
      ${group(item, [...path, i], v, [], own)}
      ${moves ? `<div class="chips"><button type="button" class="tbtn" data-flytt="${at([...path, i])} -1"${i === 0 ? ' disabled' : ''}>↑ Flytt opp</button>
        <button type="button" class="tbtn" data-flytt="${at([...path, i])} 1"${i === items.length - 1 ? ' disabled' : ''}>↓ Flytt ned</button></div>` : ''}
      ${closed ? '' : `<button type="button" class="tbtn" data-remove="${at([...path, i])}"${items.length <= min ? ' disabled' : ''}>Fjern<span class="sr"> ${esc(f.label)} ${i + 1}</span></button>`}</details>`).join('')}
    ${closed ? '' : `<button type="button" class="tbtn" data-add="${at(path)}"${items.length >= max ? ' disabled' : ''}>Legg til<span class="sr"> i ${esc(f.label)}</span></button>`}${msg}</fieldset>`;
}

// "Spill av inngangen" under Inngang (K1), unless this screen asks for less motion: then the page has no entrances to play
const play = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  ? '<p class="help">Inngangene står stille her, fordi denne skjermen ber om mindre bevegelse.</p>'
  : '<div class="fld"><button type="button" class="tbtn" data-play>Spill av inngangen</button></div>';

// What the form would refuse, said at each field in the panel; an item that holds one is marked while folded
export function say(panel: HTMLElement, draft: unknown, form: Field) {
  const found = new Map<string, Break[]>();
  for (const b of refused(draft, form)) found.set(at(b.path), [...found.get(at(b.path)) ?? [], b]);
  for (const el of panel.querySelectorAll<HTMLElement>('[data-msg]')) {
    const here = found.get(el.dataset.msg!) ?? [];
    el.textContent = here.map(b => b.no).join(' ');
    for (const control of panel.querySelectorAll(`[data-path="${el.dataset.msg}"]`))
      if (here.length) control.setAttribute('aria-invalid', 'true'); else control.removeAttribute('aria-invalid');
  }
  for (const el of panel.querySelectorAll<HTMLElement>('[data-teller]')) {
    el.textContent = counted(get(draft, place(el.dataset.teller!)), el.dataset.most!);
  }
  for (const item of panel.querySelectorAll<HTMLElement>('details.item'))
    item.classList.toggle('bad', [...found.keys()].some(k => k.startsWith(`${item.dataset.at}.`)));
}
