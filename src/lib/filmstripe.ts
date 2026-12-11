// Om oss's film strips: where each frame cuts a portrait, around the face placed in it. Used by the page (Team.astro) and by
// Klipperommet's panel, which shows the strip as the face is placed (src/components/klipperommet/photos.ts). Tested in filmstripe.test.ts.
// face: in percent of the photo. x, y = the point midway between the eyes and the chin; d = the distance from eyes to chin, in percent
// of the photo's height.
export interface Face { x: number; y: number; d: number }
export interface Size { width: number; height: number }

// The three framings: how big the face is in the frame (T: eyes to chin, as a share of the frame's height) and where its centre sits
const FRAMING = [{ T: .2665, tx: .43, ty: .406 }, { T: .426, tx: .388, ty: .546 }, { T: .64, tx: .332, ty: .612 }];
const NAMES = ['wide', 'medium', 'close'];
// Where one frame (3:2) shows the portrait: --s = the photo's width in frame widths, --l and --t = its left and top edge.
// A portrait too tight to hit the target is cropped as close as it allows, and each framing is at least 30% closer
// than the one before, so a tight portrait still gives three different frames.
export function crop({ width, height }: Size, face: Face, k: number) {
  const a = width / height, hr = 1.5 / a;   // hr = the photo's height in frame heights, when it is one frame wide
  const x = face.x / 100, y = face.y / 100, d = face.d / 100;
  const s = FRAMING.slice(0, k + 1).reduce((prev, f) => Math.max(f.T * a / (1.5 * d), 1, 1 / hr, prev * 1.3), 0);
  const clamp = (v: number, lo: number) => Math.min(0, Math.max(lo, v));
  const { tx, ty } = FRAMING[k];
  return `--s:${s.toFixed(3)};--l:${clamp(tx - x * s, 1 - s).toFixed(3)};--t:${clamp(ty - y * s * hr, 1 - s * hr).toFixed(3)}`;
}
// The strip's five frames, by framing: the lit one in the middle, the other two mirrored either side, so no two neighbours are the same
export function frames(lit?: string) {
  const middle = Math.max(0, NAMES.indexOf(lit ?? '')), [a, b] = [0, 1, 2].filter(k => k !== middle);
  return [b, a, middle, a, b];
}

// Is a face placed: the three numbers there? Not in a person just added, nor under a new portrait
export const placed = (face?: Partial<Face>): face is Face => [face?.x, face?.y, face?.d].every(Number.isFinite);
// Not placed yet, in a draft: about where one is in most portraits
export const MIDDLE: Face = { x: 50, y: 42, d: 20 };

// The face from two taps on the portrait, in percent of its width and height: between the eyes, and on the chin. A head held at an angle
// counts by its length. Null: the chin isn't under the eyes, or hardly; the taps came in the wrong order, or both on the same spot.
type Tap = { x: number; y: number };
const MOST_TILTED = 1;   // the chin at most as far to the side as it is down
export function faceFrom({ width, height }: Size, eyes: Tap, chin: Tap): Face | null {
  const down = chin.y - eyes.y, aside = (chin.x - eyes.x) * width / height;
  if (down < 3 || Math.abs(aside) > down * MOST_TILTED) return null;
  const one = (v: number) => Math.round(v * 10) / 10;
  return { x: one((eyes.x + chin.x) / 2), y: one((eyes.y + chin.y) / 2), d: one(Math.hypot(down, aside)) };
}
