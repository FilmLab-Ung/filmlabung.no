// Klipperommet's draft, kept in this browser until it is saved (the plan's choice 7; saving is module E5): it survives a reload and
// a closed tab. One per page, in localStorage, on the room's own page only: nothing is stored on the public site. With it goes the
// version of the content file the draft started from, so the room can tell when the page was saved elsewhere since (in the form, or
// from another browser). Where the browser keeps nothing (a private window, storage blocked), the room works all the same, and the
// draft lasts until the tab is closed.

// base: the version of the content file the draft started from; text: the draft, as the room hands it back (room.ts, text())
export interface Kept { base: string; text: string }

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

// Was the page saved elsewhere since the draft began? The one place this is decided. `now` is the version of the content file the
// room was given: today git's own name for the file's content, made by the room's page (index.astro); from module E5 the version
// GitHub gives for its latest save, which is the same name for the same content.
export const savedSince = (draft: Kept, now: string) => draft.base !== now;
