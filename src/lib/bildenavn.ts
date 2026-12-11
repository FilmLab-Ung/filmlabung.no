// A photo's name, and a photo only in her browser so far (README, "Photos in the room"). For the room, the server and the build alike, so
// it imports nothing. Tested in bildenavn.test.ts.

// A plain name from the photo's own (the extension left off): small letters, æøå written out, every other letter without its marks,
// anything else a hyphen
export const plain = (name: string) => name.replace(/\.[^.]*$/, '').toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'bilde';
// The name a new photo gets in the room: its own, plain, and six characters of its content's SHA-256: two photos never share a name, and
// the same photo chosen twice is the same file. Only such names are taken (NAMED).
// A logo is a PNG, every other photo a JPG.
export const named = (name: string, sha256: ArrayBuffer, kind: 'jpg' | 'png' = 'jpg') => `${plain(name)}-${[...new Uint8Array(sha256).slice(0, 3)].map(b => b.toString(16).padStart(2, '0')).join('')}.${kind}`;
export const NAMED = /^[a-z0-9_-]{1,40}-[0-9a-f]{6}\.(jpg|png)$/;

// The photos a content file names, each once
export const photosIn = (text: string) => [...new Set([...text.matchAll(/"(\/src\/assets\/[^"]+)"/g)].map(([, image]) => image))];

// A photo the site doesn't have yet, in a draft sent to be drawn: its name with its size, so the page is drawn round it as round any
// other (src/lib/bilder.ts), and the room puts her own copy in (src/components/klipperommet/photos.ts). Never in what is saved.
const ONLY_HERE = '/klipperommet/lokalt/';
export const onlyHere = (image: string, { width, height }: { width: number; height: number }) => `${ONLY_HERE}${width}x${height}${image}`;
export function readOnlyHere(image: string) {
  const m = /^\/klipperommet\/lokalt\/(\d{1,5})x(\d{1,5})(\/src\/assets\/[\w./-]+\.(?:jpg|png))$/.exec(image);
  return m && { width: Number(m[1]), height: Number(m[2]), image: m[3] };
}
// The drawn page with her own copy wherever such a photo stands, whatever size was asked for: url gives a photo's address in her browser
export const putBack = (html: string, url: (image: string) => string | undefined) =>
  html.replace(/\/klipperommet\/bilde\?href=([^"&\s,]+)(?:(?:&(?!quot;|#34;)[^"\s,&]*)*)|\/klipperommet\/lokalt\/[\w./-]+/g, (all, href?: string) => {
    const here = readOnlyHere(href ? decodeURIComponent(href) : all);
    return here ? url(here.image) ?? all : all;
  });
export const hasOnlyHere = (text: string) => text.includes(ONLY_HERE);
