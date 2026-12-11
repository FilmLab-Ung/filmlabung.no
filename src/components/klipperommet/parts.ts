// Klipperommet's "Delene" (module E4): the page's parts as a list, to open, move and find again; the gallery to add one from; and the
// templates to start from. Made from the form as the panel is: the kinds, their looks and their Norwegian names are the blocks of
// "Delene på siden" in .pages.yml, so a kind or a look added there is in the gallery by itself. Laid out as K1's form: a row per
// part with its grip (⋮⋮) to drag and ↑ ↓ for the keyboard, "Skjult" on a part that is hidden.
import { choices, type Field } from '../../lib/regler';
import { esc } from './panel';

// A part as the draft holds it, as far as the list needs; a template as the room's page hands it over (src/lib/maler.ts)
interface Stored { _block?: string; show?: string; title?: string }
export interface Template { id: string; name: string; about: string; sections: Stored[] }

export const kindOf = (p: Stored | undefined, blocks: Field[]) => blocks.find(b => b.name === p?._block)?.label ?? 'Del';
// "Se eksempler ↗": the catalogue page in a new tab, opened at this kind's examples (src/pages/kurs/forhandsvisning/alle-delene.astro)
export const examples = (b: Field) => `<a class="eks" href="/kurs/forhandsvisning/alle-delene/#del-${esc(b.name)}" target="_blank" rel="noopener">Se eksempler<span class="sr"> av ${esc(b.label)}, åpnes i en ny fane</span> <span aria-hidden="true">↗</span></a>`;
const first = (s?: string) => String(s ?? '').split('\n')[0];

// The list. A row opens its part; ↑ and ↓ move it one place ("<number> -1"), as the part's own Flytt opp and Flytt ned do.
export function list(sections: Stored[], blocks: Field[]) {
  if (!sections.length) return '<p class="help">Ingen deler ennå.</p>';
  return `<ol class="rows">${sections.map((p, i) => {
    const n = i + 1, kind = kindOf(p, blocks), name = esc(`${n} · ${kind}`);
    return `<li class="row" data-n="${n}"><span class="grip" aria-hidden="true">⋮⋮</span>
      <button type="button" class="open" data-open="${n}"><span class="n">${n}</span><span class="k">${esc(kind)}</span><span class="t">${esc(first(p.title))}</span>${
        p.show === 'Skjult' ? '<span class="off">Skjult</span>' : ''}</button>
      <button type="button" class="mv" data-move="${n} -1" aria-label="Flytt ${name} opp"${n === 1 ? ' disabled' : ''}>↑</button>
      <button type="button" class="mv" data-move="${n} 1" aria-label="Flytt ${name} ned"${n === sections.length ? ' disabled' : ''}>↓</button></li>`;
  }).join('')}</ol>`;
}

// The gallery: every kind, with a button for each of its looks and the form's words about them, and a link to its examples. A plain
// list, as the page in the frame shows the new part in its look at once, and the catalogue page shows them all.
export function gallery(blocks: Field[]) {
  return `<p class="help">Alle delene i alle utseender: <a href="/kurs/forhandsvisning/alle-delene/" target="_blank" rel="noopener">eksempelsiden</a> (åpnes i en ny fane).</p>${
    blocks.map(b => {
      const look = b.fields!.find(f => f.name === 'look'), looks = look ? choices(look) : [{ value: '', label: 'Legg til' }];
      return `<div class="kind"><div><h3>${esc(b.label)}</h3>${examples(b)}</div>${look?.description ? `<p class="help">${esc(look.description)}</p>` : ''}
        <div class="chips">${looks.map(l => `<button type="button" class="tbtn" data-ny="${esc(`${b.name} ${l.value}`)}">${esc(l.label)}<span class="sr">, ${esc(b.label)}</span></button>`).join('')}</div></div>`;
    }).join('')}`;
}

// The templates for this page, each tried first
export const templates = (list: Template[]) => `<ul class="rows">${list.map(t =>
  `<li class="row"><button type="button" class="open" data-mal="${esc(t.id)}"><span class="k">${esc(t.name)}</span><span class="t">${esc(t.about)}</span></button></li>`).join('')}</ul>`;

// A template being tried: what it brings, and the choice
export const trying = (t: Template, blocks: Field[]) =>
  `<p>Siden vises nå med malens deler: ${t.sections.map(p => esc(kindOf(p, blocks))).join(', ')}.</p>
  <p class="help">Toppen, utseendet og kursets fakta blir som de er. Delene som er på siden nå, byttes ut. Angre henter dem tilbake.</p>
  <div class="acts"><button type="button" class="save" data-bruk>Bruk malen</button></div>`;

// Dragging a row by its grip, with a mouse, a finger or a pen (pointer events). The rows around it make way as it passes their
// middle, and the page follows once it is let go: moved(from, to), places in the list from 0, the same place if it was given up.
// The dragged row itself never leaves the list, so the pointer stays with it; near the panel's edges the panel scrolls.
// The same for the items of a list in a page's own fields (Om oss's team; panel.ts), folded while dragged: list is then the list's place.
export function dragging(panel: HTMLElement, moved: (from: number, to: number, list?: string) => void) {
  let row: HTMLElement | null = null, from = 0;
  const ROWS = '.rows > .row, .list > .item', rows = () => [...row!.parentElement!.children].filter(el => el.matches(ROWS));
  const beside = (el: Element | null) => el?.matches(ROWS) ? el : null;
  const middle = (el: Element) => { const box = el.getBoundingClientRect(); return box.top + box.height / 2; };
  panel.addEventListener('pointerdown', e => {
    const grip = (e.target as Element).closest<HTMLElement>('.row > .grip, .item > summary > .grip');
    if (!grip || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();   // no text is selected
    grip.setPointerCapture(e.pointerId);
    row = grip.closest<HTMLElement>('.row, .item')!;
    row.removeAttribute('open');
    from = rows().indexOf(row);
    row.classList.add('dragging');
  });
  panel.addEventListener('pointermove', e => {
    if (!row) return;
    let other: Element | null;
    while ((other = beside(row.previousElementSibling)) && e.clientY < middle(other)) row.after(other);
    while ((other = beside(row.nextElementSibling)) && e.clientY > middle(other)) row.before(other);
    const box = panel.getBoundingClientRect();
    if (e.clientY < box.top + 56) panel.scrollBy(0, -12);
    else if (e.clientY > box.bottom - 40) panel.scrollBy(0, 12);
  });
  const end = (e: PointerEvent) => {
    if (!row) return;
    const to = e.type === 'pointerup' ? rows().indexOf(row) : from, list = row.closest<HTMLElement>('.list')?.dataset.at;
    row.classList.remove('dragging');
    row = null;
    moved(from, to, list);
  };
  panel.addEventListener('pointerup', end);
  panel.addEventListener('pointercancel', end);
  panel.addEventListener('click', e => { if ((e.target as Element).closest('summary > .grip')) e.preventDefault(); });   // the grip only drags
}
