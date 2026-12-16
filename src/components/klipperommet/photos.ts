// Klipperommet's photos (module E6; README, "Photos in the room"). A photo field in the panel shows its photo and "Velg et bilde", which
// opens the list of the site's photos in a dialog (index.astro), as small copies made when the site is built (src/pages/klipperommet/
// bilder.json.ts); a new photo can be chosen from there. Where a photo has a focus point ("Hvor i bildet er menneskene?"), the photo
// is there to tap where the people are, with how a phone and a PC may cut it around that point.
// A new photo is shown from the copy here until the site has it, and goes to GitHub with the save that uses it (local.ts). One that no
// page uses can be deleted from the list.
import type { Field, Path } from '../../lib/regler';
import { crop, faceFrom, frames, placed, MIDDLE, type Face } from '../../lib/filmstripe';
import { esc, at, place, get } from './panel';
import { photosIn } from '../../lib/bildenavn';
import { forget, here, letGo, take, url } from './local';

interface Photo { image: string; src: string; srcset: string; ledig?: boolean }   // ledig: in no content file as the site was built
const LIST = '/klipperommet/bilder.json';
let listed: Photo[] = [];
const deleted = new Set<string>();   // from here: the site's list has them until its next update is through
const fetchList = () => fetch(LIST, { cache: 'no-store' }).then(r => r.ok ? r.json() as Promise<Photo[]> : null).then(l => l && l.filter(p => !deleted.has(p.image))).catch(() => null);
// The list, once it is in: the room makes the panel again then, so its photos show
export const loaded = fetchList().then(list => { listed = list ?? []; });

const name = (image: string) => image.split('/').at(-1)!;
const isLogo = (image: string) => image.startsWith('/src/assets/stotte/');
// A photo's <img> attributes: its small copy (240 pixels wide), or with sizes both copies to choose from (240 and 640); the copy
// here until the site has it; or nothing (a photo the site doesn't have)
function img(image: string, sizes?: string) {
  const p = listed.find(x => x.image === image), local = url(image);
  const logo = isLogo(image) ? 'class="logo" ' : '';   // shown whole, on grey: it can be white, or black
  return p ? `${logo}src="${esc(p.src)}"${sizes ? ` srcset="${esc(p.srcset)}" sizes="${sizes}"` : ''}` : local ? `${logo}src="${esc(local)}"` : '';
}

// A photo's small copy as <img> attributes, for a picture shown outside the panel (the calendar's, in the overview)
export const small = (image: string) => img(image);

// A photo field in the panel: the photo and its file's name, "Velg et bilde" or "Bytt bilde", and "Fjern bildet" where the form lets
// it stand empty. described: the ids of the field's help and message.
export function photoField(f: Field, path: Path, value: unknown, help: string, msg: string, described: string) {
  const image = typeof value === 'string' ? value : '', label = `f-${path.join('-')}`, pic = image && img(image);
  return `<div class="fld"><p class="lbl" id="${label}">${esc(f.label)}</p>${help}<div class="foto">${pic ? `<img ${pic} alt="">` : '<span class="tomt"></span>'}
    <div><p class="file" data-photo="${at(path)}">${image ? esc(name(image)) : 'Ingen valgt'}</p><div class="chips">
      <button type="button" class="tbtn" data-velg="${at(path)}" aria-describedby="${label} ${described}">${image ? 'Bytt bilde' : 'Velg et bilde'}</button>${
      image && !f.required ? `<button type="button" class="tbtn" data-uten="${at(path)}" aria-describedby="${label}">Fjern bildet</button>` : ''}</div></div></div>${msg}</div>`;
}

// A focus point, on the photo beside it in its group: tapped where the people are (room.ts), and shown with how the narrowest frame (a
// phone, 9:16) and the widest (a PC, 16:9) cut the photo around it. The number fields under it stay, for the keyboard and for screen
// readers, which the picture adds nothing for.
export function aimer(path: Path, image: unknown, focus: unknown) {
  const big = typeof image === 'string' && image ? img(image, '(max-width: 899px) 92vw, 340px') : '';
  if (!big) return '';
  const small = img(image as string, '171px');
  return `<p class="help">Trykk på bildet der menneskene er, eller skriv tallene under.</p>
    <div class="sikte" data-sikte="${at(path)}" style="${point(focus)}" aria-hidden="true"><div class="flate"><img ${big} alt=""><span class="punkt"></span></div>
    <div class="utsnitt"><div class="mobil"><img ${small} alt="">Mobil</div><div class="pc"><img ${small} alt="">PC</div></div></div>`;
}
// The face in a portrait on Om oss ("Ansiktet i portrettet"), placed with two taps: between the eyes, then on the chin; and the film
// strip as the page will cut it, under the photo. What to tap next is said over it. The number fields are folded under it, for the
// keyboard and for screen readers, which the picture adds nothing for.
export function facer(path: Path, image: unknown) {
  const big = typeof image === 'string' && image ? img(image, '(max-width: 899px) 92vw, 340px') : '';
  if (!big) return '<p class="steg">Velg portrettet først.</p>';
  return `<p class="steg" role="status"></p><div class="ansikt" data-ansikt="${at(path)}" aria-hidden="true">
    <div class="flate"><img ${big} alt=""><span class="punkt oye"></span><span class="punkt hake"></span></div>
    <div class="stripe">${frames().map((_, i) => `<div${i === 2 ? ' class="lit"' : ''}><img ${big} alt=""></div>`).join('')}</div></div>`;
}
// The first tap, between the eyes, until the chin is tapped too; and what was wrong with the last two, if they were no face
let eyes: { at: string; x: number; y: number } | null = null, amiss = false;
const size = (photo: HTMLImageElement) => ({ width: photo.naturalWidth, height: photo.naturalHeight });
// A tap on a portrait: the face, once both are tapped; null: only the first, or no face
export function faceTapped(e: MouseEvent, box: HTMLElement): Face | null {
  const flate = box.querySelector<HTMLElement>('.flate')!, r = flate.getBoundingClientRect(), tap = { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 };
  const here = box.dataset.ansikt!, first = eyes?.at === here ? eyes : null;
  eyes = first ? null : { at: here, ...tap };
  const face = first && faceFrom(size(flate.querySelector('img')!), first, tap);
  amiss = !!first && !face;
  return face;
}
// The photo, the strip and the words over them follow the draft: two taps, the numbers typed, another lit frame, another portrait, Angre
export function faces(panel: HTMLElement, draft: unknown) {
  for (const box of panel.querySelectorAll<HTMLElement>('[data-ansikt]')) {
    const path = place(box.dataset.ansikt!), face = get(draft, path) as Partial<Face> | undefined, set = placed(face), first = eyes?.at === box.dataset.ansikt ? eyes : null;
    const person = get(draft, path.slice(0, -1)) as { lit?: string }, photo = box.querySelector('img')!;
    box.previousElementSibling!.textContent = first ? '2. Trykk på haka.' : amiss ? 'Haka må være under øynene. Prøv igjen: trykk midt mellom øynene.'
      : set ? 'Slik klippes filmstripen. Ble det feil? Trykk midt mellom øynene på nytt.' : '1. Trykk midt mellom øynene.';
    const dot = (name: string, p: { x: number; y: number } | null) => {
      const el = box.querySelector<HTMLElement>(name)!;
      el.hidden = !p;
      if (p) el.setAttribute('style', `--x:${p.x};--y:${p.y}`);
    };
    dot('.oye', first ?? (set ? { x: face.x, y: face.y - face.d / 2 } : null));
    dot('.hake', !first && set ? { x: face.x, y: face.y + face.d / 2 } : null);
    box.querySelector('.stripe')!.classList.toggle('gjettet', !set);
    const cut = () => box.querySelectorAll('.stripe img').forEach((el, i) => el.setAttribute('style', crop(size(photo), set ? face : MIDDLE, frames(person.lit)[i])));
    if (photo.naturalWidth) cut(); else photo.addEventListener('load', cut, { once: true });
  }
}
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 50;   // the page's standard: the middle
const point = (focus: unknown) => { const f = (focus ?? {}) as Record<string, unknown>; return `--x:${num(f.x)};--y:${num(f.y)}`; };
// The points follow the draft: the numbers typed in, a tap, Angre
export function points(panel: HTMLElement, draft: unknown) {
  for (const el of panel.querySelectorAll<HTMLElement>('[data-sikte]')) el.setAttribute('style', point(get(draft, place(el.dataset.sikte!))));
}
// Where on the photo a tap is, in percent from its left and top edges, as the form takes it
export function tapped(e: MouseEvent, flate: HTMLElement) {
  const r = flate.getBoundingClientRect(), pc = (v: number) => Math.round(Math.min(100, Math.max(0, v * 100)));
  return { x: pc((e.clientX - r.left) / r.width), y: pc((e.clientY - r.top) / r.height) };
}

// The list to pick from: the photos of the field's own folder first, where a new one goes (those the site doesn't have yet at the top),
// then the rest of the site's. Picking one hands it to the room (chosen), which puts it in the draft; closing gives the keyboard back to the opener.
interface Ask { to: string; folder: string; current: string; chosen(image: string): void; opener: HTMLElement }
const dialog = document.getElementById('bilder') as HTMLDialogElement, list = document.getElementById('bilder-liste')!;
const file = document.getElementById('opp-fil') as HTMLInputElement, status = document.getElementById('opp-status')!;
let asked: Ask | null = null, used: (image: string) => boolean = () => true;

export function pick(a: Ask) {
  asked = a;
  say('');
  document.getElementById('bilder-til')!.textContent = a.to;
  show();
  dialog.showModal();
  (dialog.querySelector<HTMLElement>('[aria-current="true"]') ?? document.getElementById('bilder-tittel')!).focus();
}
function show() {
  if (!asked) return;
  const { folder, current } = asked, inFolder = (image: string) => image.slice(0, image.lastIndexOf('/')) === `/${folder}`;
  const button = (image: string, isNew = false) => { const pic = img(image); return `<li><button type="button" class="bilde" data-bilde="${esc(image)}"${
    image === current ? ' aria-current="true"' : ''}>${pic ? `<img ${pic} loading="lazy" alt="">` : '<span class="tomt"></span>'}<span class="navn">${esc(name(image))}</span>${
    isNew ? '<span class="off">Ikke på nettsiden ennå</span>' : ''}${image === current ? '<span class="valgt">Valgt</span>' : ''}</button>${
    (isNew || listed.find(p => p.image === image)!.ledig) && !used(image) ? `<button type="button" class="slett" data-slett="${esc(image)}" aria-label="Slett bildet ${esc(name(image))}">Slett bildet</button>` : ''}</li>`; };
  // Where a logo goes, the logos; anywhere else, the photos
  const inSite = listed.map(p => p.image).filter(i => isLogo(i) === isLogo(`/${folder}/`)), others = inSite.filter(i => !inFolder(i)), own = [...here().filter(i => inFolder(i) && !inSite.includes(i)).map(i => button(i, true)), ...inSite.filter(inFolder).map(i => button(i))];
  // A photo no draft uses, which the site still does: one she has just taken away gets "Slett bildet" only once the site is built without
  // it, as the list is made then (bilder.json.ts). Said, where it would be missed (Christopher's checks, 2026-12-16)
  const waits = inSite.some(i => inFolder(i) && !listed.find(p => p.image === i)!.ledig && !used(i));
  list.innerHTML = `<h3>${folder.endsWith('/kursside') ? 'Til kurssiden' : folder.endsWith('/team') ? 'Portretter' : folder.endsWith('/stotte') ? 'Logoene' : 'Til denne siden'}</h3><ul class="bildene">${own.join('') || '<li class="help">Ingen ennå.</li>'}</ul>${
    waits ? `<p class="help venter">«Slett bildet» kommer ved ${folder.endsWith('/stotte') ? 'en logo' : 'et bilde'} du har tatt bort når ingen side bruker ${folder.endsWith('/stotte') ? 'den' : 'det'} lenger, 5–10 minutter etter at endringen er publisert.</p>` : ''}${
    others.length ? `<h3>Fra resten av nettsiden</h3><ul class="bildene">${others.map(i => button(i)).join('')}</ul>` : ''}`;
}
dialog.addEventListener('close', () => { if (asked?.opener.isConnected) asked.opener.focus(); asked = null; });
dialog.addEventListener('click', e => {
  if (e.target === dialog) return dialog.close();   // pressed beside it, on the darkened room
  const button = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!button) return;
  if (button.dataset.lukk !== undefined) return dialog.close();
  if (button.dataset.slett) return sure(button);
  if (button.dataset.slettet) return remove(button.dataset.slettet);
  if (button.dataset.behold !== undefined) {
    const image = button.dataset.behold;
    show();
    return list.querySelector<HTMLElement>(`[data-slett="${image}"]`)?.focus();
  }
  if (!button.dataset.bilde || !asked) return;
  const { chosen } = asked;
  asked = null;   // the room puts the keyboard where it belongs next
  dialog.close();
  chosen(button.dataset.bilde);
});

// "Slett bildet", on a photo nothing uses: asked once more in its place, then taken off the site (src/pages/klipperommet/slett-bilde.ts,
// which looks again at what is saved now). One only this browser has is just let go of.
function sure(button: HTMLElement) {
  const image = esc(button.dataset.slett!);
  button.outerHTML = `<div class="sikker"><p>Slette bildet? Det kan ikke angres.</p><button type="button" class="tbtn" data-slettet="${image}">Ja, slett</button><button type="button" class="tbtn" data-behold="${image}">Behold</button></div>`;
  list.querySelector<HTMLElement>(`[data-behold="${image}"]`)!.focus();
}
async function remove(image: string) {
  const inSite = listed.some(p => p.image === image), done = (words: string, how?: 'bad') => {
    say(words, how);
    show();
    document.getElementById('bilder-tittel')!.focus();   // at the top, where the words are
  };
  if (inSite) {
    say('Sletter …');
    const answer = await fetch('/klipperommet/slett-bilde', { method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
      body: JSON.stringify({ image }) }).catch(() => null);
    if (!answer?.ok) {
      const { melding } = await answer?.json().catch(() => null) ?? {};
      return done(melding ?? 'Ikke slettet: fikk ikke kontakt. Er du logget ut? Last inn siden på nytt; utkastet ditt er husket i denne nettleseren.', 'bad');
    }
    deleted.add(image);
    listed = listed.filter(p => p.image !== image);
  }
  forget(image);
  done(`${name(image)} er slettet.${inSite ? ' Det er borte fra nettsiden om 5–10 minutter.' : ''}`);
}

// A new photo: made anew here (local.ts), and on the page at once. The list closed meanwhile: it is there to pick, at the top.
const say = (words: string, how: '' | 'bad' = '') => { status.textContent = words; status.className = `lagring ${how}`; };
file.addEventListener('change', async () => {
  const chosen = file.files?.[0], ask = asked;
  file.value = '';
  if (!chosen || !ask) return;
  file.disabled = true;
  say('Gjør klar bildet …');
  const image = await take(chosen, ask.folder).catch(() => null);
  file.disabled = false;
  if (!image) return say('Bildet kunne ikke leses. Velg et bilde i JPG, PNG eller WebP.', 'bad');
  say('');
  if (asked !== ask) return show();
  asked = null;
  dialog.close();
  ask.chosen(image);
});

// The copies here that the site has now are let go of; once a save is through (again), its list is fetched anew first. used: whether a
// draft uses the photo (room.ts)
export async function renew(inUse: (image: string) => boolean, again = false) {
  used = inUse;
  if (again) listed = await fetchList() ?? listed;
  await letGo(image => listed.some(p => p.image === image), used);
}
// The photos of a draft that neither the site nor this browser has: one chosen on another machine and saved a moment ago, or never saved.
// None where the list couldn't be read: the automatic checks look at it again. Fetched anew before any is said to be missing.
export async function missing(text: string) {
  await loaded;
  const lacking = () => listed.length ? photosIn(text).filter(i => !url(i) && !listed.some(p => p.image === i)) : [];
  if (lacking().length) listed = await fetchList() ?? listed;
  return lacking().map(name);
}
