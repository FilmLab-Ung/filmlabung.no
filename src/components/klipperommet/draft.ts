// Klipperommet's draft, kept in this browser until it is saved (the plan's choice 7; saving is module E5): it survives a reload and
// a closed tab. One per page, in localStorage, on the room's own page only: nothing is stored on the public site. With it go the
// version of the content file the draft started from, and of the page's draft on GitHub if it started from one (module E10), so the
// room can tell when the page was saved elsewhere since (in the form, or from another browser). Where the browser keeps nothing (a
// private window, storage blocked), the room works all the same, and the draft lasts until the tab is closed.

// base: the version of the content file the draft started from; utkast: the version of the page's draft on GitHub it started from
// ('' : none; a draft kept before E10 has none); text: the draft, as the room hands it back (room.ts, text())
export interface Kept { base: string; utkast?: string; text: string }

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
export const savedSince = (draft: Kept, now: { base: string; utkast: string }) => draft.base !== now.base || (draft.utkast ?? '') !== now.utkast;
