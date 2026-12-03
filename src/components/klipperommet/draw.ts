// The one place the room asks the server for a page (src/pages/klipperommet/index.astro). It sends the whole draft, a content file's
// text, and gets the whole page back, drawn by the site's own parts (src/pages/klipperommet/[side].astro, module E1).
// Cloudflare's free plan allows 10 ms of drawing per request, and the whole catalogue page takes more (README, "Klipperommet"):
// whether to pay for Workers Paid or draw one part at a time is Christopher's choice, and either way only this file changes.
// Nothing is sent while she is still typing (PAUSE), and never more than one request at a time: a draft changed while one is on
// its way waits for it, and only the newest is sent.

export interface Drawing { side: string; html: string; parts: number[] }   // parts: the number in the form's list of each part shown
export const PAUSE = 400;   // ms without a change before the page is drawn

// shown: a drawing is back (null: it failed)
export function drawer(shown: (drawing: Drawing | null, side: string) => void) {
  let next: { side: string; text: string } | null = null, timer: ReturnType<typeof setTimeout> | undefined, sending = false;

  async function send() {
    timer = undefined;
    if (sending || !next) return;   // the one on its way sends this when it is back
    const { side, text } = next;
    next = null;
    sending = true;
    const drawing = await fetch(`/klipperommet/${side}/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: text })
      .then(async answer => answer.ok ? { side, html: await answer.text(), parts: (answer.headers.get('Klipperommet-Deler') ?? '').split(' ').filter(Boolean).map(Number) } : null)
      .catch(() => null);
    sending = false;
    if (next && !timer) send();   // changed while this was on its way, and she has paused since
    shown(drawing, side);
  }
  function ask(side: string, text: string, wait: number) {
    next = { side, text };
    clearTimeout(timer);
    timer = setTimeout(send, wait);
  }

  return {
    soon: (side: string, text: string) => ask(side, text, PAUSE),   // while she types
    now: (side: string, text: string) => ask(side, text, 0),        // a page opened
    get waiting() { return sending || !!next; },                     // a newer drawing is coming
  };
}
