// New photos in Klipperommet, and photos deleted (README, "Photos in the room"): what they must pass on the server. A
// photo goes with the save that uses it, in one commit: just before, its content is handed to GitHub (src/pages/klipperommet/last-opp.ts),
// and the save then names it (lagre.ts there). The room has already made the photo anew as a JPG (its photos.ts), so a JPG is all that is
// taken. It goes into a folder a photo field in the forms of its pages uploads to (`path` in .pages.yml), under the name the room gave it
// (bildenavn.ts), and never over another photo. The answers carry Norwegian words for the room to show. Tested in opplasting.test.ts.
import { resolve, type Config, type Field } from './regler.ts';
import { SIDES, type Answer } from './lagring.ts';
import { NAMED, photosIn } from './bildenavn.ts';

// The room sends the photo in base64: at most this many characters, some 6 MB of photo (the room's are 0.3–2 MB)
export const MOST = 8_000_000;
const JPG = '/9j/';   // a JPG's first bytes (FF D8 FF), in base64
const SHA = /^[0-9a-f]{40}$/;
const no = (status: number, melding: string): Answer => ({ status, body: { melding } });

// The folders those forms' photo fields upload to: a field's own (options.path), or the media folder's when it names none
export function folders(config: Config & { media?: { input: string }[] }) {
  const found = new Set<string>(), walk = (f: Field) => {
    if (f.type === 'image') found.add(f.options?.path ?? config.media?.[0]?.input ?? 'src/assets');
    [...f.fields ?? [], ...f.blocks ?? []].forEach(walk);
  };
  for (const { form } of Object.values(SIDES)) walk(resolve(config, { type: 'object', fields: config.content.find(e => e.name === form)!.fields }));
  return found;
}

// A photo's content, handed to GitHub. sent: what the room sent, read as JSON (innhold, base64); blob: what GitHub does (github.ts)
export async function lastOpp(sent: unknown, blob: (content: string) => Promise<string>): Promise<Answer> {
  const { innhold } = (sent ?? {}) as Record<string, unknown>;
  // Checked no further here: GitHub refuses what isn't base64, and the checks stop at a photo that can't be read
  if (typeof innhold !== 'string' || !innhold.startsWith(JPG) || innhold.length % 4 || innhold.length > MOST) {
    return no(400, 'Bildet kom ikke fram slik det skulle. Prøv igjen.');
  }
  return { status: 200, body: { sha: await blob(innhold) } };
}

// The photos a save brings along (bilder in what the room sent: each one's name in the content file, and its id from above), as the
// commit puts them on main; one the page doesn't use is left out. contents: a folder's files on main, with their ids (github.ts).
// Already there, the very same: nothing to bring. Another photo by that name: refused, so none is ever written over.
export async function brought(sent: unknown, config: Config, contents: (folder: string) => Promise<Map<string, string>>): Promise<{ photos: { file: string; sha: string }[] } | Answer> {
  const { bilder = [], text } = (sent ?? {}) as Record<string, unknown>, wrong = no(400, 'Bildene kom ikke fram slik de skulle. Prøv igjen.');
  if (!Array.isArray(bilder) || bilder.length > 40) return wrong;
  if (!bilder.length) return { photos: [] };
  if (typeof text !== 'string') return wrong;
  const used = new Set(photosIn(text)), allowed = folders(config), photos: { file: string; sha: string }[] = [];
  const listed = new Map<string, Promise<Map<string, string>>>();
  for (const b of bilder as { image?: unknown; sha?: unknown }[]) {
    if (typeof b?.image !== 'string' || typeof b.sha !== 'string' || !SHA.test(b.sha)) return wrong;
    const file = b.image.slice(1), cut = file.lastIndexOf('/'), folder = file.slice(0, cut), name = file.slice(cut + 1);
    if (!b.image.startsWith('/') || !allowed.has(folder) || !NAMED.test(name)) return no(404, 'Bilder kan bare lastes opp dit skjemaet tar dem.');
    if (!used.has(b.image)) continue;
    if (!listed.has(folder)) listed.set(folder, contents(folder));
    const there = (await listed.get(folder)!).get(name);
    if (there && there !== b.sha) return no(409, `Ikke lagret: det finnes alt et annet bilde som heter ${name}. Velg bildet på nytt.`);
    if (!there) photos.push({ file, sha: b.sha });
  }
  return { photos };
}

// Can a photo be deleted, as far as the content files tell? Those that name it, by their form's name in the editing tool. Deleted is only
// a photo no file names, a draft, a template or the catalogue page (where the parts' examples are) included. A file that can't be read
// counts as naming it.
export function usedIn(image: string, texts: { file: string; text: string | null }[], config: Config): string[] {
  return texts.filter(t => t.text === null || t.text.includes(`"${image}"`)).map(({ file }) => {
    const page = file.replace('src/data/utkast/', 'src/data/'), form = config.content.find(e => e.path === page)?.label;
    return form ? `${form}${page === file ? '' : ' (utkastet)'}` : 'eksemplene og malene';
  });
}
// "Slett bildet": taken off main, in a commit of its own. sent: what the room sent, read as JSON (image: its name in the content files)
export async function slett(sent: unknown, config: Config, github: {
  texts(): Promise<{ file: string; text: string | null }[]>;
  contents(folder: string): Promise<Map<string, string>>;
  remove(file: string): Promise<unknown>;
}): Promise<Answer> {
  const { image } = (sent ?? {}) as Record<string, unknown>, file = typeof image === 'string' && image.startsWith('/') ? image.slice(1) : '';
  const cut = file.lastIndexOf('/'), folder = file.slice(0, cut), name = file.slice(cut + 1);
  if (!folders(config).has(folder)) return no(404, 'Dette bildet kan ikke slettes her.');
  const [used, there] = await Promise.all([github.texts().then(t => usedIn(image as string, t, config)), github.contents(folder)]);
  if (used.length) return no(409, `Ikke slettet: ${name} er i bruk: ${[...new Set(used)].join(', ')}.`);
  if (!there.has(name)) return no(404, `${name} er alt slettet.`);
  await github.remove(file);
  return { status: 200, body: {} };
}
