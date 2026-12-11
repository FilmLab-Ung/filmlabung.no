// How big each supporter's logo is shown (src/components/Supporters.astro; and Klipperommet, where a logo's corner is dragged).
// Every logo covers about the same area (AREA square pixels), and none starts out taller than MAX_H, whatever its shape. percent ("Størrelse
// i prosent", the form's 50–150) nudges one that still looks too big or small beside the others: a solid logo looks bigger. None gets wider
// than MAX_W, about one column, whatever its percent says. Imports nothing. Tested in logo.test.ts.
const AREA = 4000, MAX_H = 48, MAX_W = 158;
const high = (ratio: number) => Math.min(MAX_H, Math.sqrt(AREA / ratio));
export function logoSize(ratio: number, percent?: number) {
  const w = Math.round(Math.min(MAX_W, high(ratio) * (percent || 100) / 100 * ratio));
  return { w, h: Math.round(w / ratio) };
}
// The percent past which a logo of this shape grows no more; and the form's own limits
export const LEAST = 50;
export const most = (ratio: number) => Math.max(LEAST, Math.min(150, Math.ceil(MAX_W / (high(ratio) * ratio) * 100)));
