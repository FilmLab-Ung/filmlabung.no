// The one place the room asks the server for a page (src/pages/klipperommet/index.astro). It sends the whole draft, a content file's
// text, and hands the room the whole page, drawn by the site's own parts (src/pages/klipperommet/[side].astro, module E1).
// One part at a time (Christopher's choice, 2026-12-03): Cloudflare's free plan allows 10 ms of drawing per request, and every part
// on the page adds to it (README, "Klipperommet"). So with the draft go the fingerprints of the parts the room already has; the
// server leaves those parts out, and they are put back in here from the page drawn before. The room is handed the whole page as the
// server would draw it, and swaps in only what changed (swap.ts). The first drawing of each page is whole.
// A drawing Cloudflare turns away (503, over its time) is asked for again, twice at most, unless a newer draft is waiting: that one
// goes instead, as it holds the same change.
// Nothing is sent while she is still typing (PAUSE), and never more than one request at a time: a draft changed while one is on
// its way waits for it, and only the newest is sent. A photo only this browser has goes as its size, and her copy is put in the page
// that comes back (local.ts). A draft the frame already shows isn't sent again (a template tried and then
// taken, a word typed and taken back within the pause).

import { incoming, outgoing } from './local';

// text: the draft it was drawn from; parts: the number in the form's list of each part shown
export interface Drawing { side: string; text: string; html: string; parts: number[] }
export const PAUSE = 400;      // ms without a change before the page is drawn
const AGAIN = [1000, 3000];    // ms before asking again for a drawing Cloudflare turned away

// A page as drawn last: the page, and the fingerprint of each part on it, in order
interface Drawn { page: Document; prints: string[] }
const list = (header: string | null) => (header ?? '').split(' ').filter(Boolean);
const code = (s: Element) => s.getAttribute('src') ?? s.textContent ?? '';

// shown: a drawing is back (null: it failed)
export function drawer(shown: (drawing: Drawing | null, side: string) => void) {
  let next: { side: string; text: string; tries?: number } | null = null, timer: ReturnType<typeof setTimeout> | undefined, sending = false;
  let last = '';   // the page and draft drawn last
  const before = new Map<string, Drawn>();   // each page as drawn last, to keep its parts from

  async function send() {
    timer = undefined;
    if (sending || !next) return;
    const { side, text, tries = 0 } = next;
    next = null;
    sending = true;
    const drawing = await draw(side, text);
    sending = false;
    if (drawing === 'refused') {
      if (next) {   // the newer draft goes instead
        if (!timer) send();
        return;
      }
      if (tries < AGAIN.length) {
        next = { side, text, tries: tries + 1 };
        timer = setTimeout(send, AGAIN[tries]);
        return;
      }
    }
    if (drawing && drawing !== 'refused') last = `${side}\n${text}`;
    if (next && !timer) send();   // changed while this was on its way, and she has paused since
    shown(drawing === 'refused' ? null : drawing, side);
  }

  // One drawing, with the parts the room has put back in. A page that can't be drawn as the draft is (the hidden page's "Noe
  // mangler") is handed on as it is: the room says what is missing, and the parts are kept from the page before it.
  async function draw(side: string, text: string): Promise<Drawing | 'refused' | null> {
    const had = before.get(side);
    const answer = await fetch(`/klipperommet/${side}/`, { method: 'POST', body: await outgoing(text),
      headers: { 'Content-Type': 'application/json', ...had && { 'Klipperommet-Har': had.prints.join(' ') } } }).catch(() => null);
    if (answer?.status === 503) return 'refused';
    if (!answer?.ok) return null;
    const html = await answer.text().then(incoming, () => null), parts = list(answer.headers.get('Klipperommet-Deler')).map(Number);
    if (html === null) return null;
    const page = new DOMParser().parseFromString(html, 'text/html'), prints = list(answer.headers.get('Klipperommet-Avtrykk'));
    if (!page.querySelector('.course')) return { side, text, html, parts };
    if (had && !together(page, had)) {   // a part to put back wasn't there: drawn whole instead
      before.delete(side);
      return draw(side, text);
    }
    if (page.querySelectorAll('.course > .s').length === prints.length) before.set(side, { page, prints });
    else before.delete(side);
    return { side, text, html: had ? `<!doctype html>\n${page.documentElement.outerHTML}` : html, parts };
  }

  function ask(side: string, text: string, wait: number) {
    next = { side, text };
    clearTimeout(timer);
    timer = setTimeout(send, wait);
  }

  return {
    // While she works. Back to the draft the frame shows: nothing to draw, and a drawing still waiting for the pause is let go.
    soon(side: string, text: string) {
      if (sending || `${side}\n${text}` !== last) return ask(side, text, PAUSE);
      clearTimeout(timer);
      timer = undefined;
      next = null;
    },
    now: (side: string, text: string) => ask(side, text, 0),        // a page opened, or a template tried
    get waiting() { return sending || !!next; },                     // a newer drawing is coming
  };
}

// The page drawn, with each part the server left out (<template data-behold="its fingerprint">) put back from the page before. Then
// the parts' scripts, each once and none lost: a kind's script comes with the first part of its kind drawn (Section's and Spraytekst's
// just after it), so a part kept may bring a script the page already has, and a part gone may take one that the parts kept still
// need: that one is put back at the end of the course page. So the page also runs on its own, written into a new frame.
// False: a part to put back isn't on the page before.
function together(page: Document, had: Drawn) {
  const parts = [...had.page.querySelectorAll('.course > .s')];
  for (const hole of page.querySelectorAll<HTMLTemplateElement>('.course > template[data-behold]')) {
    const part = parts[had.prints.indexOf(hole.dataset.behold!)];
    if (!part) return false;
    hole.replaceWith(page.importNode(part, true));
  }
  const course = page.querySelector('.course')!, ran = new Set<string>();
  for (const s of course.querySelectorAll('script')) if (ran.has(code(s))) s.remove(); else ran.add(code(s));
  for (const s of had.page.querySelectorAll('.course script')) if (!ran.has(code(s))) {
    ran.add(code(s));
    course.append(page.importNode(s, true));
  }
  return true;
}
