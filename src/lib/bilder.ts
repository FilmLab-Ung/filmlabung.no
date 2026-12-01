// Photos and logos named in the content files (src/data/). A content file names a photo by its place in the project,
// "/src/assets/kurs/1_ide_0650.jpg": that is what the editing tool writes (.pages.yml), and what the build finds the file by.
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<ImageMetadata>('/src/assets/**/*.{jpg,jpeg,png,webp,svg}', { eager: true, import: 'default' });

// focus: the point that must stay in view however the photo is cropped ("where are the people"),
// in percent from the photo's left edge (x) and top edge (y). Left out = the middle.
export interface Photo { image: string; alt?: string; focus?: { x: number; y: number } }

// The file behind a name. A name with no file stops the build, so a missing picture never reaches the site.
export function file(image: string) {
  const found = files[image];
  if (!found) throw new Error(`No picture at "${image}". Check the name in the content file (src/data/) and that the file is in src/assets/.`);
  return found;
}

// The focus point as CSS (object-position): that point of the photo is laid on the same point of its frame,
// so it stays inside the frame on every screen.
export const at = ({ focus }: Photo) => focus && `object-position: ${focus.x}% ${focus.y}%`;

// Is there a file behind this name? For the hidden course pages, which list a missing picture instead of stopping the build.
export const exists = (image: string) => image in files;
