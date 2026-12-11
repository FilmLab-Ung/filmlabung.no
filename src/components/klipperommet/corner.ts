// A supporter's logo made bigger or smaller by its corner (README, "Støttespillere in the room"): a round handle at the lower right of the
// logo pointed at, or tapped last. The logo follows the finger or the mouse as it will be on the site (src/lib/logo.ts), its percent
// said over it; let go, it is one step for Angre. Never past the form's limits, nor past where a logo grows no more. For the keyboard and
// for screen readers the number is in the panel, so the handle is hidden from them. In the frame's page, outside its main, so the
// room's comparing of drawings never meets it.
import { LEAST, logoSize, most } from '../../lib/logo';

const LOGO = /^\/supporters\.(\d+)\.logo$/;
// percent: a logo's percent in the draft; tag: words over the logo while it is dragged; done: let go at another percent
export interface Sizer { percent(i: number): number; tag(logo: HTMLElement, words: string): void; done(i: number, percent: number): void }
let last = '';   // the logo the handle is at, by its place in the draft
export function corner(doc: Document, { percent, tag, done }: Sizer) {
  const logo = () => last ? doc.querySelector<HTMLElement>(`[data-felt="${last}"]`) : null;
  // At the corner of the logo pointed at, or (left out) where it was, after a new drawing
  function over(word?: Element | null) {
    if (word && LOGO.test((word as HTMLElement).dataset.felt ?? '')) last = (word as HTMLElement).dataset.felt!;
    const img = logo()?.querySelector('img'), grip = doc.querySelector<HTMLElement>('body > .km-hjorne');
    if (!img) return grip?.remove();
    const el = grip ?? doc.body.appendChild(make()), box = img.getBoundingClientRect(), win = doc.defaultView!;
    el.style.left = `${box.right + win.scrollX}px`;
    el.style.top = `${box.bottom + win.scrollY}px`;
  }
  function make() {
    const el = Object.assign(doc.createElement('div'), { className: 'km-hjorne' });
    el.setAttribute('aria-hidden', 'true');
    el.addEventListener('pointerdown', e => {
      const a = logo(), img = a?.querySelector('img');
      if (!a || !img || e.button) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const i = Number(LOGO.exec(last)![1]), from = percent(i), box = img.getBoundingClientRect(), ratio = box.width / box.height;
      // The logo stands in the middle of its place, so it grows both ways from there: as far out along the line from its middle as the
      // finger is, against where it began
      const out = (p: PointerEvent) => [p.clientX - box.left - box.width / 2, p.clientY - box.top - box.height / 2], [sx, sy] = out(e);
      const far = (p: PointerEvent) => { const [x, y] = out(p); return (x * sx + y * sy) / (sx * sx + sy * sy); };
      let now = from;
      const move = (p: PointerEvent) => {
        now = Math.max(LEAST, Math.min(most(ratio), Math.round(from * far(p))));
        a.style.setProperty('--w', `${logoSize(ratio, now).w}px`);
        over();
        tag(a, `${now} %`);
      };
      el.addEventListener('pointermove', move);
      const end = (p: PointerEvent) => {
        el.removeEventListener('pointermove', move);
        for (const way of ['pointerup', 'pointercancel'] as const) el.removeEventListener(way, end);
        if (p.type === 'pointerup' && now !== from) return done(i, now);
        a.style.setProperty('--w', `${logoSize(ratio, from).w}px`);
        over();
      };
      for (const way of ['pointerup', 'pointercancel'] as const) el.addEventListener(way, end);
    });
    return el;
  }
  return over;
}
