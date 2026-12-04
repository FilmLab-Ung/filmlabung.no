// A photo uploaded in Klipperommet (module E6; README, "Photos in the room"): what an upload must pass before it goes to GitHub. The
// server's side of it (src/pages/klipperommet/last-opp.ts). The room has already made the photo anew as a JPG (its photos.ts), so a
// JPG is all that is taken. It goes into a folder a photo field in the two course forms uploads to (`path` in .pages.yml), under a
// plain name (no spaces, no æøå, as the editing tool names its uploads), and never over a photo that is there: a name taken gets a
// number. The answers carry Norwegian words for the room to show. Tested in opplasting.test.ts.
import { resolve, type Config, type Field } from './regler.ts';
import { SIDES, type Answer } from './lagring.ts';

// The room sends the photo in base64: at most this many characters, some 6 MB of photo (the room's are 0.3–2 MB)
export const MOST = 8_000_000;
const JPG = '/9j/';   // a JPG's first bytes (FF D8 FF), in base64

// What GitHub does (github.ts), handed in, so the tests can stand in for it
export interface Uploader {
  names(folder: string): Promise<string[]>;
  upload(file: string, content: string): Promise<{ commit: string } | 'finnes'>;
}
const no = (status: number, melding: string): Answer => ({ status, body: { melding } });

// The folders the course forms' photo fields upload to: a field's own (options.path), or the media folder's when it names none
export function folders(config: Config & { media?: { input: string }[] }) {
  const found = new Set<string>(), walk = (f: Field) => {
    if (f.type === 'image') found.add(f.options?.path ?? config.media?.[0]?.input ?? 'src/assets');
    [...f.fields ?? [], ...f.blocks ?? []].forEach(walk);
  };
  for (const { form } of Object.values(SIDES)) walk(resolve(config, { type: 'object', fields: config.content.find(e => e.name === form)!.fields }));
  return found;
}

// A plain name from the photo's own (the extension left off): small letters, æøå written out, every other letter without its marks,
// anything else a hyphen
export const plain = (name: string) => name.replace(/\.[^.]*$/, '').toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'bilde';

// sent: what the room sent, read as JSON: the folder (mappe), the photo's own name (navn) and the photo (innhold, base64)
export async function lastOpp(sent: unknown, config: Config, github: Uploader): Promise<Answer> {
  const { mappe, navn, innhold } = (sent ?? {}) as Record<string, unknown>;
  if (typeof mappe !== 'string' || !folders(config).has(mappe)) return no(404, 'Bilder kan bare lastes opp dit skjemaet tar dem.');
  // Checked no further here: GitHub refuses what isn't base64, and the build stops at a photo it can't read
  if (typeof innhold !== 'string' || !innhold.startsWith(JPG) || innhold.length % 4 || innhold.length > MOST) {
    return no(400, 'Bildet kom ikke fram slik det skulle. Prøv igjen.');
  }
  const taken = new Set(await github.names(mappe)), stem = plain(typeof navn === 'string' ? navn : '');
  let name = `${stem}.jpg`;
  for (let i = 2; taken.has(name); i++) name = `${stem}-${i}.jpg`;
  const done = await github.upload(`${mappe}/${name}`, innhold);
  if (done === 'finnes') return no(409, 'Bildet ble ikke lastet opp. Prøv igjen.');
  return { status: 200, body: { image: `/${mappe}/${name}`, commit: done.commit } };
}
