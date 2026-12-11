// Photos and logos named in the content files (src/data/). A content file names a photo by its place in the project,
// "/src/assets/kurs/1_ide_0650.jpg": that is what the editing tool writes (.pages.yml), and what the build finds the file by.
import type { ImageMetadata } from 'astro';
import { readOnlyHere } from './bildenavn.ts';

const files = import.meta.glob<ImageMetadata>('/src/assets/**/*.{jpg,jpeg,png,webp,svg}', { eager: true, import: 'default' });

// focus: the point that must stay in view however the photo is cropped ("where are the people"),
// in percent from the photo's left edge (x) and top edge (y). Left out = the middle.
export interface Photo { image: string; alt?: string; focus?: { x: number; y: number } }

// The file behind a name. A name with no file stops the build, so a missing picture never reaches the site.
export function file(image: string) {
  const found = files[image] ?? onlyInRoom(image);
  if (!found) throw new Error(`No picture at "${image}". Check the name in the content file (src/data/) and that the file is in src/assets/.`);
  return found;
}

// The focus point as CSS (object-position): that point of the photo is laid on the same point of its frame,
// so it stays inside the frame on every screen.
export const at = ({ focus }: Photo) => focus && `object-position: ${focus.x}% ${focus.y}%`;

// Is there a file behind this name? For the hidden course pages, which list a missing picture instead of stopping the build.
export const exists = (image: string) => image in files || !!onlyInRoom(image);
// A new photo in a draft drawn in Klipperommet's room, only in her browser so far (bildenavn.ts): its size is all the page needs; the
// room puts the photo in. No saved file holds such a name (src/lib/lagring.ts).
function onlyInRoom(image?: string): ImageMetadata | undefined {
  const here = image && readOnlyHere(image);
  return here ? { src: image, width: here.width, height: here.height, format: here.image.endsWith('.png') ? 'png' : 'jpg' } : undefined;
}

// The photos Klipperommet offers to pick (src/pages/klipperommet/bilder.json.ts), by name: what the editing tool's media folder
// "bilder" holds (.pages.yml), but not the supporters' logos, which have a folder of their own there ("logoer"), and are offered only where a logo goes
const LOGOS = '/src/assets/stotte/';
export const photos = Object.entries(files).filter(([image]) => !image.endsWith('.svg') && !image.startsWith(LOGOS));
export const logos = Object.entries(files).filter(([image]) => image.startsWith(LOGOS));

// A frame of any shape cut around a face measured on Om oss (om-oss.json, "face": the point midway between the eyes and the chin,
// and the distance from eyes to chin, in percent of the photo), the way the film strips there are cut (Team.astro). shape: the
// frame's width over its height; size: how much of the frame's height eyes to chin should fill; (x, y): where the face's middle
// should sit in the frame, in parts of its width and height. A photo too tight for that is cut as close as it allows.
// s: the photo's width in frame widths, so the file fetched is s times the frame's width. style: for an <img> laid out as
// position: absolute; width: calc(var(--s) * 100%); left: calc(var(--l) * 100%); top: calc(var(--t) * 100%).
export function aroundFace({ width, height }: { width: number; height: number }, face: { x: number; y: number; d: number }, shape: number, size: number, x = .5, y = .5) {
  const hr = shape / (width / height), s = Math.max(size / (face.d / 100 * hr), 1, 1 / hr);   // hr: the photo's height in frame heights, one frame wide
  const clamp = (v: number, lo: number) => Math.min(0, Math.max(lo, v));
  return { s, style: `--s:${s.toFixed(3)};--l:${clamp(x - face.x / 100 * s, 1 - s).toFixed(3)};--t:${clamp(y - face.y / 100 * s * hr, 1 - s * hr).toFixed(3)}` };
}
