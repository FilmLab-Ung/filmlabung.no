// Klipperommet's photos (module E6; README, "Photos in the room"). A photo field in the panel shows its photo and "Velg et bilde", which
// opens the list of the site's photos in a dialog (index.astro), as small copies made when the site is built (src/pages/klipperommet/
// bilder.json.ts); a new photo can be uploaded from there. Where a photo has a focus point ("Hvor i bildet er menneskene?"), the photo
// is there to tap where the people are, with how a phone and a PC may cut it around that point.
// An upload is made anew here first: at most 2400 pixels on its longest side, as a JPG, and without what a phone keeps in a photo
// besides the picture (where and when it was taken: the repository is public). It is saved on GitHub at once (src/pages/klipperommet/
// last-opp.ts), and the site has it after the next update, a couple of minutes later: only then can a page show it. Until then it waits
// at the top of the list, and the room says when it is ready, or that it was stopped, also if she had left meanwhile (draft.ts, uploads).
import type { Field, Path } from '../../lib/regler';
import { crop, faceFrom, frames, placed, MIDDLE, type Face } from '../../lib/filmstripe';
import { esc, at, place, get } from './panel';
import { uploads, keepUpload, forgetUpload } from './draft';

interface Photo { image: string; src: string; srcset: string }
const LIST = '/klipperommet/bilder.json', LONGEST = 2400, EVERY = 10_000;
let listed: Photo[] = [];
// Uploaded from here and not in the site yet: by name, the photo as made here, to show meanwhile
const waiting = new Map<string, string>();
const fetchList = () => fetch(LIST, { cache: 'no-store' }).then(r => r.ok ? r.json() as Promise<Photo[]> : null).catch(() => null);
// The list, once it is in: the room makes the panel again then, so its photos show
export const loaded = fetchList().then(list => { listed = list ?? []; });

const name = (image: string) => image.split('/').at(-1)!;
// A photo's <img> attributes: its small copy (240 pixels wide), or with sizes both copies to choose from (240 and 640); the photo
// made here while it waits; or nothing (a photo the site doesn't have)
function img(image: string, sizes?: string) {
  const p = listed.find(x => x.image === image), local = waiting.get(image);
  return p ? `src="${esc(p.src)}"${sizes ? ` srcset="${esc(p.srcset)}" sizes="${sizes}"` : ''}` : local ? `src="${esc(local)}"` : '';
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

// The list to pick from: the photos of the field's own folder first, where an upload goes (one waiting at the top), then the rest of
// the site's. Picking one hands it to the room (chosen), which puts it in the draft; closing gives the keyboard back to the opener.
interface Ask { to: string; folder: string; current: string; chosen(image: string): void; opener: HTMLElement }
const dialog = document.getElementById('bilder') as HTMLDialogElement, list = document.getElementById('bilder-liste')!;
const file = document.getElementById('opp-fil') as HTMLInputElement, status = document.getElementById('opp-status')!;
let asked: Ask | null = null, ready: (image: string) => void = () => {}, stopped: () => void = () => {};

// saving: whether this copy saves (the one on the Mac doesn't); done: told when an upload is in the site; not: when the checks stopped one
export function setup(saving: boolean, done: (image: string) => void, not: () => void) {
  ready = done;
  stopped = not;
  // Uploads from before the room was opened, not known to be in the site: looked for once the list is in
  loaded.then(() => { for (const u of uploads()) watch(u.image, u.commit, Date.parse(u.at), true); });
  file.disabled = !saving;
  document.getElementById('opp-hjelp')!.textContent = saving
    ? 'Fra telefonen eller maskinen. Bildet lagres med en gang, og kan brukes på siden om et par minutter, når nettsiden er oppdatert.'
    : 'En prøve på denne maskinen: herfra lastes ingenting opp.';
}
export function pick(a: Ask) {
  asked = a;
  document.getElementById('bilder-til')!.textContent = a.to;
  show();
  dialog.showModal();
  (dialog.querySelector<HTMLElement>('[aria-current="true"]') ?? document.getElementById('bilder-tittel')!).focus();
}
// Made again when an upload goes up or is ready: the keyboard stays on the photo it was on
function show() {
  if (!asked) return;
  const on = (document.activeElement as HTMLElement | null)?.dataset.bilde;
  const { folder, current } = asked, here = (image: string) => image.slice(0, image.lastIndexOf('/')) === `/${folder}`;
  const button = (image: string, pic: string, wait = false) => `<li><button type="button" class="bilde" data-bilde="${esc(image)}"${wait ? ' disabled' : ''}${
    image === current ? ' aria-current="true"' : ''}>${pic ? `<img ${pic} loading="lazy" alt="">` : '<span class="tomt"></span>'}<span class="navn">${esc(name(image))}</span>${
    wait ? '<span class="off">Klar om et par minutter</span>' : image === current ? '<span class="valgt">Valgt</span>' : ''}</button></li>`;
  const own = [...[...waiting.keys()].filter(here).map(i => button(i, img(i), true)), ...listed.filter(p => here(p.image)).map(p => button(p.image, img(p.image)))];
  list.innerHTML = `<h3>${folder.endsWith('/kursside') ? 'Til kurssiden' : `I mappen ${esc(folder)}`}</h3><ul class="bildene">${own.join('') || '<li class="help">Ingen ennå.</li>'}</ul>
    <h3>Fra resten av nettsiden</h3><ul class="bildene">${listed.filter(p => !here(p.image)).map(p => button(p.image, img(p.image))).join('')}</ul>`;
  if (on) [...list.querySelectorAll<HTMLElement>('[data-bilde]')].find(b => b.dataset.bilde === on)?.focus();
}
dialog.addEventListener('close', () => { if (asked?.opener.isConnected) asked.opener.focus(); asked = null; });
dialog.addEventListener('click', e => {
  if (e.target === dialog) return dialog.close();   // pressed beside it, on the darkened room
  const button = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!button || button.disabled) return;
  if (button.dataset.lukk !== undefined) return dialog.close();
  if (!button.dataset.bilde || !asked) return;
  const { chosen } = asked;
  asked = null;   // the room puts the keyboard where it belongs next
  dialog.close();
  chosen(button.dataset.bilde);
});

// An upload: made anew here, sent, then waited for until the site has it
const say = (words: string, how: '' | 'ok' | 'bad' = '') => { status.textContent = words; status.className = `lagring ${how}`; };
file.addEventListener('change', async () => {
  const chosen = file.files?.[0], folder = asked?.folder;
  file.value = '';
  if (!chosen || !folder) return;
  file.disabled = true;
  say('Gjør klar bildet …');
  const made = await remake(chosen).catch(() => null);
  if (!made) {
    file.disabled = false;
    return say('Bildet kunne ikke leses. Velg et bilde i JPG, PNG eller WebP.', 'bad');
  }
  say('Laster opp …');
  // Not followed anywhere: logged out, Access would send it to its login page, and that is no upload
  const answer = await fetch('/klipperommet/last-opp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
    body: JSON.stringify({ mappe: folder, navn: chosen.name, innhold: await base64(made) }) }).catch(() => null);
  const body = await answer?.json().catch(() => null) ?? {};
  file.disabled = false;
  if (!answer?.ok || typeof body.image !== 'string' || typeof body.commit !== 'string') {
    return say(body.melding ?? 'Ikke lastet opp: fikk ikke kontakt. Er du logget ut? Last inn siden på nytt; utkastet ditt er husket i denne nettleseren.', 'bad');
  }
  waiting.set(body.image, URL.createObjectURL(made));
  keepUpload({ image: body.image, commit: body.commit, at: new Date().toISOString() });
  say(`Lastet opp ✓ ${name(body.image)} er lagret, og kan brukes om et par minutter, når nettsiden er oppdatert. Du kan jobbe videre imens.`, 'ok');
  show();
  setTimeout(() => watch(body.image, body.commit, Date.now()), EVERY);
});

// The photo as the site will keep it: at most LONGEST pixels on its longest side, turned the way the phone took it (an <img> does
// that by itself), on white where it is see-through, as a JPG. A canvas keeps only the picture: nothing else from the phone's file.
async function remake(chosen: File) {
  const url = URL.createObjectURL(chosen), photo = new Image();
  photo.src = url;
  try { await photo.decode(); } finally { URL.revokeObjectURL(url); }
  const k = Math.min(1, LONGEST / Math.max(photo.naturalWidth, photo.naturalHeight));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(photo.naturalWidth * k), height: Math.round(photo.naturalHeight * k) });
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(photo, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((done, failed) => canvas.toBlob(b => b ? done(b) : failed(new Error('no JPG')), 'image/jpeg', .86));
}
const base64 = (made: Blob) => new Promise<string>((done, failed) => {
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result).split(',')[1]);
  reader.onerror = failed;
  reader.readAsDataURL(made);
});

// Until the site has it: the list of photos asked for every EVERY ms, for up to a quarter of an hour, and the checks after the upload
// (src/pages/klipperommet/sjekk.ts) for whether they stopped it. Asking the list itself also finds it when a newer save took over
// the checks (sjekk.yml's queue) and put both live. opening: one from before the room was opened, for which it being in the site is no
// news; and one given up on is looked for again at the next opening, for up to a week.
async function watch(image: string, commit: string, since: number, opening = false) {
  const newer = await fetchList(), local = waiting.get(image);
  if (newer?.some(p => p.image === image)) {
    listed = newer;
    if (local) URL.revokeObjectURL(local);
    waiting.delete(image);
    forgetUpload(image);
    if (opening) return;
    say(`${name(image)} er klart ✓`, 'ok');
    show();
    return ready(image);
  }
  const checks = await fetch(`/klipperommet/sjekk?lagring=${commit}`).then(r => r.ok ? r.json() : null).catch(() => null);
  if (checks?.sjekk === 'stoppet') {
    waiting.delete(image);
    forgetUpload(image);
    show();
    say(`Bildet ${name(image)} er ikke publisert ennå.`, 'bad');
    return stopped();
  }
  const age = Date.now() - since;
  if (age > 7 * 24 * 60 * 60_000) forgetUpload(image);
  if (age > 20 * 60_000) return opening ? undefined : say(`${name(image)} tar lenger tid enn vanlig. Last inn siden på nytt om litt; da står det i listen.`);
  setTimeout(() => watch(image, commit, since), EVERY);
}
