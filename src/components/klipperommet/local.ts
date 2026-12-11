// Klipperommet's new photos, until the site has them (README, "Photos in the room"). A photo chosen from her phone or computer is made
// anew here: at most 2400 pixels on its longest side, as a JPG, and without what a phone keeps in a photo besides the picture (where
// and when it was taken: the repository is public). It is in her draft, and on the page in the frame, at once, from this copy; it leaves
// her computer only with a save that uses it, in the save's own commit. The copy is kept in this browser (IndexedDB, as localStorage
// is too small for photos), so it is there after a reload, and after a save the checks stopped; and let go once the site has the photo, or
// after two weeks in no draft. Where the browser keeps nothing (a private window), it lasts until the tab is closed.
import { named, onlyHere, photosIn, putBack } from '../../lib/bildenavn';

interface Copy { image: string; width: number; height: number; blob: Blob; at: number }
const LONGEST = 2400, LOGO = 800, UNUSED = 14 * 24 * 60 * 60_000;
// By the photo's name in the content files: the copy, its address in this browser, and GitHub's id for it once it has been sent
const copies = new Map<string, Copy & { url: string; sha?: string }>();
const have = (c: Copy) => copies.set(c.image, { ...c, url: URL.createObjectURL(c.blob) });

// The browser's store: one request on it, through once it is written to disk, or null where it keeps nothing
const store = new Promise<IDBDatabase | null>(done => {
  try {
    const ask = indexedDB.open('klipperommet', 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore('bilder', { keyPath: 'image' });
    ask.onsuccess = () => done(ask.result);
    ask.onerror = ask.onblocked = () => done(null);
    setTimeout(() => done(null), 3000);   // a browser that never answers: the page is drawn all the same
  } catch { done(null); }
});
const on = async <T>(mode: IDBTransactionMode, what: (bilder: IDBObjectStore) => IDBRequest<T>) => {
  const db = await store;
  return db && new Promise<T | null>(done => {
    try {
      const all = db.transaction('bilder', mode), ask = what(all.objectStore('bilder'));
      all.oncomplete = () => done(ask.result);
      all.onerror = all.onabort = () => done(null);   // full, or not allowed: the copy lasts while the tab is open
    } catch { done(null); }
  });
};
// The copies from before, once they are read: the first drawing waits for them (outgoing)
const read = on<Copy[]>('readonly', b => b.getAll()).then(kept => kept?.forEach(have));

export const url = (image: string) => copies.get(image)?.url;
export const here = () => [...copies.keys()].reverse();   // the newest first
// Let go of: those the site has now, and those two weeks old that no draft uses. The address is left as it is: the page in the frame may
// still show it.
export async function letGo(inSite: (image: string) => boolean, used: (image: string) => boolean) {
  await read;
  for (const { image, at } of [...copies.values()]) if (inSite(image) || !used(image) && Date.now() - at > UNUSED) forget(image);
}
export function forget(image: string) {
  copies.delete(image);
  on('readwrite', b => b.delete(image));
}

// A draft as it is sent to be drawn, with the size of each photo only this browser has; and the page drawn, with her copies in
export async function outgoing(text: string) {
  await read;
  return photosIn(text).reduce((t, image) => copies.has(image) ? t.replaceAll(`"${image}"`, `"${onlyHere(image, copies.get(image)!)}"`) : t, text);
}
export const incoming = (html: string) => putBack(html, url);

// A photo chosen: made anew, named after its own name and its content, and kept. Its name in the content files, in the folder the field
// uploads to. One that can't be read throws.
export async function take(file: File, folder: string) {
  const logo = folder === 'src/assets/stotte', made = await remake(file, logo);
  const image = `/${folder}/${named(file.name, await crypto.subtle.digest('SHA-256', await made.blob.arrayBuffer()), logo ? 'png' : 'jpg')}`;
  if (copies.has(image)) return image;
  const copy = { image, ...made, at: Date.now() };
  have(copy);
  await on('readwrite', b => b.put(copy));
  return image;
}

// Sent ahead of the save that uses them (src/pages/klipperommet/last-opp.ts), one at a time: what Lagre then names them by, or the words
// for why not. Once sent, a photo isn't sent again for the next save.
export async function sendAhead(text: string): Promise<{ bilder: { image: string; sha: string }[] } | { melding?: string }> {
  const bilder: { image: string; sha: string }[] = [];
  for (const image of photosIn(text)) {
    const copy = copies.get(image);
    if (!copy) continue;
    if (!copy.sha) {
      // Not followed anywhere: logged out, Access would send it to its login page, and that is no upload
      const answer = await fetch('/klipperommet/last-opp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
        body: JSON.stringify({ innhold: await base64(copy.blob) }) }).catch(() => null);
      const body = await answer?.json().catch(() => null) ?? {};
      if (!answer?.ok || typeof body.sha !== 'string') return { melding: body.melding };
      copy.sha = body.sha as string;
    }
    bilder.push({ image, sha: copy.sha });
  }
  return { bilder };
}

// The photo as the site will keep it: at most LONGEST pixels on its longest side, turned the way the phone took it (an <img> does
// that by itself), on white where it is see-through, as a JPG. A canvas keeps only the picture: nothing else from the phone's file.
// A logo: see-through as it is, as a PNG at most LOGO pixels (the site shows one at most 158 wide, three times that on a sharp screen). One
// drawn in lines (SVG) is drawn at that size too: the file itself could hold a script, and would be on the site's own address.
async function remake(chosen: File, logo = false) {
  const url = URL.createObjectURL(chosen), photo = new Image();
  photo.src = url;
  try { await photo.decode(); } finally { URL.revokeObjectURL(url); }
  const k = Math.min(logo && chosen.type.includes('svg') ? Infinity : 1, (logo ? LOGO : LONGEST) / Math.max(photo.naturalWidth, photo.naturalHeight));
  const size = { width: Math.round(photo.naturalWidth * k), height: Math.round(photo.naturalHeight * k) }, canvas = Object.assign(document.createElement('canvas'), size);
  const g = canvas.getContext('2d')!;
  if (!logo) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, size.width, size.height);
  }
  g.imageSmoothingQuality = 'high';
  g.drawImage(photo, 0, 0, size.width, size.height);
  const blob = await new Promise<Blob>((done, failed) => canvas.toBlob(b => b ? done(b) : failed(new Error('no picture')), logo ? 'image/png' : 'image/jpeg', .86));
  return { ...size, blob };
}
const base64 = (made: Blob) => new Promise<string>((done, failed) => {
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result).split(',')[1]);
  reader.onerror = failed;
  reader.readAsDataURL(made);
});
