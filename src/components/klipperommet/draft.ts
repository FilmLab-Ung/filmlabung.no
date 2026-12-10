// Klipperommet's draft, kept in this browser until it is saved (the plan's choice 7; saving is module E5): it survives a reload and
// a closed tab. One per page, in localStorage, on the room's own page only: nothing is stored on the public site. With it go the
// version of the content file the draft started from, and of the page's draft on GitHub if it started from one (module E10), so the
// room can tell when the page was saved elsewhere since (in the form, or from another browser). Where the browser keeps nothing (a
// private window, storage blocked), the room works all the same, and the draft lasts until the tab is closed.
// Beside it, her last save of the page (Sent) and her uploads, until it is known what became of them: a save the checks stop is set
// aside on GitHub some minutes later (README, "When a save is stopped"), and the room tells her, also if she had left by then, and
// puts her work back as her draft.
import type { Known } from '../../lib/lagring';

// base: the version of the content file the draft started from; utkast: the version of the page's draft on GitHub it started from
// ('' : none; a draft kept before E10 has none); eller: the other versions it comes after, if a save of hers is not known to be live
// (lagring.ts, lagre); text: the draft, as the room hands it back (room.ts, text())
export interface Kept { base: string; utkast?: string; eller?: Known; text: string }

const key = (side: string) => `klipperommet:${side}`;

// Does this browser keep anything? Not in a private window, or with storage blocked: there the draft lasts until the tab is closed,
// and the line by Lagre says so (room.ts)
export const keeps = (() => {
  try {
    localStorage.setItem(key('prøve'), '');
    localStorage.removeItem(key('prøve'));
    return true;
  } catch {
    return false;
  }
})();

// The draft this browser holds for a page, or null
export function kept(side: string): Kept | null {
  try {
    const k = JSON.parse(localStorage.getItem(key(side)) ?? 'null');
    return typeof k?.base === 'string' && typeof k?.text === 'string' ? k : null;
  } catch {
    return null;
  }
}

// Keep a page's draft, or forget it (null: there is nothing to keep, as the draft is the page as saved)
export function keep(side: string, draft: Kept | null) {
  try {
    if (draft) localStorage.setItem(key(side), JSON.stringify(draft));
    else localStorage.removeItem(key(side));
  } catch {
    // Full, or not allowed: the draft stays in the tab
  }
}

// Was the page, or its draft on GitHub, saved elsewhere since this draft began? The one place this is decided. `now`: the versions
// the room would start from now (git's own names for the files' content, as GitHub gives them): the content file's, and the draft's
// on GitHub ('' : none).
// Not if the version there now is one the draft comes after besides (eller): a save of hers set aside puts back the one before it.
export const savedSince = (draft: Omit<Kept, 'text'>, now: { base: string; utkast: string }) =>
  !(draft.base === now.base || draft.eller?.side.includes(now.base)) || !((draft.utkast ?? '') === now.utkast || draft.eller?.utkast.includes(now.utkast));

// The versions a draft comes after, with more of them: each once, the newest forty
export const knowing = (known: Known | undefined, side: string[], utkast: string[]): Known => ({
  side: [...new Set([...known?.side ?? [], ...side])].slice(-40), utkast: [...new Set([...known?.utkast ?? [], ...utkast])].slice(-40) });

// Her last save of a page, not known to be live yet: the save (commit, when, where it went, the version it made, the text), and the page
// and its draft on GitHub as the room had them before it (before: before the first of them, if she has saved again since), to go back to
// if it is stopped. Kept in this browser until it is live or she has been told it isn't.
export interface Sent<Before = unknown> { commit: string; at: string; to: 'siden' | 'utkast'; version: string; text: string; before: Before; eller: Known }
// An upload, the same way: the photo's name in the content files, and its commit
export interface Uploaded { image: string; commit: string; at: string }
const sentKey = (side: string) => key(`${side}:lagret`);
function stored<T>(k: string): T | null {
  try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; }
}
function store(k: string, value: unknown) {
  try {
    if (value) localStorage.setItem(k, JSON.stringify(value)); else localStorage.removeItem(k);
  } catch {
    // Full, or not allowed: she is told while the tab is open
  }
}
export const sent = <Before>(side: string) => {
  const s = stored<Sent<Before>>(sentKey(side));
  return s?.commit && s.text && s.before && s.eller ? s : null;
};
export const keepSent = (side: string, s: Sent | null) => store(sentKey(side), s);
const UPLOADS = sentKey('bilder');
export const uploads = () => { const u = stored<Uploaded[]>(UPLOADS); return Array.isArray(u) ? u : []; };
export const keepUpload = (u: Uploaded) => store(UPLOADS, [...uploads(), u]);
export const forgetUpload = (image: string) => { const left = uploads().filter(u => u.image !== image); store(UPLOADS, left.length ? left : null); };
