// Klipperommet's photos (module E6; README, "Photos in the room"): every photo the room can pick, by its name in the content files,
// with a small copy for the room's list and a bigger one for setting its focus point. Made when the site is built, as the room itself
// is drawn on request, where photos come only as their original files. Read by the room's script (src/components/klipperommet/
// photos.ts), also to see when an uploaded photo is in the site. Behind the door like every address under /klipperommet
// (worker/index.ts), which hands it on to the built file.
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { photos } from '../../lib/bilder';

export const prerender = true;

export const GET: APIRoute = async () => Response.json(await Promise.all(photos.map(async ([image, file]) => {
  const small = await getImage({ src: file, width: 240, widths: [240, 640], format: 'webp' });
  return { image, src: small.src, srcset: small.srcSet.attribute };
})));
