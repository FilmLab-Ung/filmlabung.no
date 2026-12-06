// The welcome (module E7b): Christopher's words to Bilge (velkommen.md), in the browser's own dialog (Esc closes it, the keyboard stays
// inside it). It opens by itself the first time the room opens in a browser that keeps things, and is then marked as seen there,
// in localStorage beside the drafts (draft.ts), however it is closed. Where the browser keeps nothing (a private window) it would open
// at every visit, so it doesn't open by itself there. "Les velkomsten igjen", at the foot of the guide, brings it back anywhere.
// "Vis meg hvordan" opens the guide (room.ts); "Begynn" and Esc only close it.
import { keeps } from './draft';

const SEEN = 'klipperommet:velkommen';
const dialog = document.querySelector<HTMLDialogElement>('#velkommen')!;

export function welcome() {
  dialog.returnValue = '';   // Safari keeps the last button's value through Esc (Chrome empties it): Esc would open the guide again
  dialog.showModal();
  dialog.querySelector<HTMLElement>('#velkommen-tittel')!.focus();
}

// guide: what "Vis meg hvordan" does
export function greet(guide: () => void) {
  dialog.addEventListener('close', () => {
    try { localStorage.setItem(SEEN, '1'); } catch { /* full, or not allowed: it may greet her once more */ }
    if (dialog.returnValue === 'veiledning') guide();
  });
  if (keeps && !localStorage.getItem(SEEN)) welcome();
}
