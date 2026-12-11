// Klipperommet's photos (module E6; README, "Photos in the room"): every photo and logo the room can pick, by its name in the content files,
// with a small copy for the room's list and a bigger one for setting its focus point; and whether it can be deleted there (ledig): no
// content file names it, and it is in a folder the room's photo fields upload to (the server looks again: src/lib/opplasting.ts). Made when the site is built, as the room itself
// is drawn on request, where photos come only as their original files. Read by the room's script (src/components/klipperommet/
// photos.ts), also to see when a new photo is in the site. Behind the door like every address under /klipperommet
// (worker/index.ts), which hands it on to the built file.
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import config from '../../../.pages.yml';
import { logos, photos } from '../../lib/bilder';
import { folders, usedIn } from '../../lib/opplasting';

export const prerender = true;

const texts = Object.entries(import.meta.glob<string>('/src/data/**/*.json', { eager: true, query: '?raw', import: 'default' })).map(([file, text]) => ({ file: file.slice(1), text }));
const deletable = folders(config);

export const GET: APIRoute = async () => Response.json(await Promise.all([...photos, ...logos].map(async ([image, file]) => {
  // A logo drawn in lines (SVG) has no sizes
  const small = image.endsWith('.svg') ? { src: file.src, srcSet: { attribute: '' } } : await getImage({ src: file, width: 240, widths: [240, 640], format: 'webp' });
  const ledig = deletable.has(image.slice(1, image.lastIndexOf('/'))) && !usedIn(image, texts, config).length;
  return { image, src: small.src, srcset: small.srcSet.attribute, ...(ledig && { ledig }) };
})));
