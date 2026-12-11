// Lagre and Publiser in Klipperommet (README, "Klipperommet"): what a save from the room must pass before it goes to GitHub. The
// server's side of it (src/pages/klipperommet/lagre.ts; the room checks the same before it sends). The browser is never trusted on its
// own: the draft is checked here again by the form's rules (regler.ts), and a page that visitors see must be one that can be shown, as
// the build would stop it otherwise. What is saved is the draft laid out as the editing tool lays out its files, whatever was sent.
// Where a save goes (module E10): to the page itself ('siden'), which on a page visitors see is to publish it; or to the page's draft of
// its own ('utkast'), a file beside it that only its hidden page shows, kept until it is published (the room saves there while visitors
// see the page). A save to the page takes the draft away in the same commit. The answers carry Norwegian words for the room to show.
// Tested in lagring.test.ts.
import { form, refused, unfilled, type Config } from './regler.ts';
import { readCourse, readBetween } from './kurs.ts';
import type { StoredCourse, StoredBetween } from './kurs.ts';
import type { Change } from './github.ts';
import { hasOnlyHere } from './bildenavn.ts';

// The pages Klipperommet saves: by the room's name for each, its content file, its draft's file, its form in .pages.yml, and when
// visitors see it: a course page when "Kurssiden: hva vises" says so, any other always
export const SIDES = {
  kurset: { file: 'src/data/kurs.json', draft: 'src/data/utkast/kurs.json', form: 'kurs', shown: 'course',
    problems: (d: object) => readCourse(d as StoredCourse, true).problems },
  'mellom-kursene': { file: 'src/data/mellom-kursene.json', draft: 'src/data/utkast/mellom-kursene.json', form: 'mellom-kursene', shown: 'between',
    problems: (d: object) => readBetween(d as StoredBetween, true).problems },
  kalender: { file: 'src/data/aktiviteter.json', draft: 'src/data/utkast/aktiviteter.json', form: 'aktiviteter', shown: 'always', problems: () => [] },
  kontakt: { file: 'src/data/site.json', draft: 'src/data/utkast/site.json', form: 'site', shown: 'always', problems: () => [] },
  stotte: { file: 'src/data/stotte.json', draft: 'src/data/utkast/stotte.json', form: 'stotte', shown: 'always', problems: () => [] },
  forsiden: { file: 'src/data/hjem.json', draft: 'src/data/utkast/hjem.json', form: 'hjem', shown: 'always', problems: () => [] },
  'om-oss': { file: 'src/data/om-oss.json', draft: 'src/data/utkast/om-oss.json', form: 'om-oss', shown: 'always', problems: () => [] },
} as const;
export type SideName = keyof typeof SIDES;
export const isShown = (side: SideName, show: string) => SIDES[side].shown === 'always' || SIDES[side].shown === show;
const MOST = 200_000;   // characters: the biggest content file the room saves is some 3,000
const VERSION = /^[0-9a-f]{40}$/;

// A draft of its own, as its file holds it: the version of the page it began from (so a change made to the page since, in the form,
// is never published over unseen), who saved it and when, and the page itself, as its content file would hold it
export interface Draft { base: string; by: string; saved: string; page: object }
// The draft as the room is handed it: the page laid out as a content file, as the room starts from it; and its file's version
export function opened(file: { text: string; version: string }) {
  const { base, by, saved, page } = JSON.parse(file.text) as Draft;
  return { text: `${JSON.stringify(page, null, 2)}\n`, version: file.version, base, by, saved };
}

// What GitHub does (github.ts), handed in, so the tests can stand in for it
export interface Saver {
  commit(changes: Change[], said: string): Promise<{ commit: string; versions: Record<string, string> } | 'utdatert'>;
  read(file: string): Promise<{ text: string; version: string } | null>;
}
// Versions of the page and of its draft file ('' : no draft)
export interface Known { side: string[]; utkast: string[] }
const list = (v: unknown) => v === undefined ? [] : Array.isArray(v) && v.length <= 50 && v.every(x => x === '' || typeof x === 'string' && VERSION.test(x)) ? v as string[] : null;
export interface Answer { status: number; body: { melding?: string; [k: string]: unknown } }
const no = (status: number, melding: string): Answer => ({ status, body: { melding } });

// sent: what the room sent, read as JSON: the page, the draft (the content file's text), the version of the page it began from, the
// version of the page's draft file it began from ('' : none), and where it goes ('siden' or 'utkast'; a room from before E10 sends
// neither, and saves the page). eller: the other versions of the two her draft comes after, if any: a save of hers that the checks
// stop is set aside (angre.ts), so main may be at the one before it again, or not yet. Whichever of them is there now is the one
// replaced: she has seen them all, so nothing is saved over unseen. show: what /kurs/ shows now ("Kurssiden: hva vises"). who: the
// editor's name, and the time now.
export async function lagre(sent: unknown, config: Config, show: string, github: Saver, who: { name: string; at: string }): Promise<Answer> {
  const { side, text, base: from, utkast: fromDraft = '', til = 'siden', eller } = (sent ?? {}) as Record<string, unknown>;
  const page = typeof side === 'string' && Object.hasOwn(SIDES, side) ? SIDES[side as SideName] : null;
  if (!page) return no(404, 'Klipperommet lagrer ikke denne siden.');
  const others = { side: list((eller as Known | undefined)?.side), utkast: list((eller as Known | undefined)?.utkast) };
  if (typeof text !== 'string' || text.length > MOST || typeof from !== 'string' || !VERSION.test(from) || !others.side || !others.utkast
    || typeof fromDraft !== 'string' || (fromDraft && !VERSION.test(fromDraft)) || (til !== 'siden' && til !== 'utkast')) {
    return no(400, 'Lagringen kom ikke fram slik den skulle. Prøv igjen.');
  }
  if (hasOnlyHere(text)) return no(400, 'Lagringen kom ikke fram slik den skulle. Prøv igjen.');   // a photo as the room draws it, never saved
  let draft: unknown;
  try { draft = JSON.parse(text); } catch { draft = null; }
  if (typeof draft !== 'object' || draft === null || Array.isArray(draft)) return no(400, 'Lagringen kom ikke fram slik den skulle. Prøv igjen.');

  // A draft of a page without parts (Om oss) may be saved before it is finished, a new person's portrait still to come: what isn't
  // filled in is asked for at Publiser. Its hidden page shows the draft as it is
  const broken = refused(draft, form(config, page.form)).filter(b => til === 'siden' || page.shown !== 'always' || !unfilled(b));
  if (broken.length) return { status: 422, body: { melding: `Ikke lagret: ${broken.length === 1 ? 'ett felt' : `${broken.length} felt`} må rettes først.`, feil: broken.map(({ path, no }) => ({ path, no })) } };
  const shown = isShown(side as SideName, show), problems = til === 'siden' && shown ? page.problems(draft) : [];
  if (problems.length) return no(422, `Ikke lagret: siden vises på filmlabung.no/kurs/, og slik den er nå, kan den ikke vises: ${problems.map(([, no]) => no).join('; ')}.`);

  let base = from, utkast = fromDraft;
  if (others.side.length || others.utkast.length) {
    const [itself, drafted] = await Promise.all([github.read(page.file), github.read(page.draft)]);
    if (itself && others.side.includes(itself.version)) base = itself.version;
    if (others.utkast.includes(drafted?.version ?? '')) utkast = drafted?.version ?? '';
  }
  // To the draft: the page is only held to the version the draft began from. To the page: the draft goes, if there is one.
  const saved = til === 'utkast'
    ? await github.commit([{ file: page.file, version: base },
      { file: page.draft, version: utkast, text: `${JSON.stringify({ base, by: who.name, saved: who.at, page: draft } satisfies Draft, null, 2)}\n` }], 'Lagret som utkast')
    : await github.commit([{ file: page.file, version: base, text: `${JSON.stringify(draft, null, 2)}\n` }, { file: page.draft, version: utkast, text: null }],
      shown ? 'Publisert' : 'Lagret');
  if (saved !== 'utdatert') {
    return { status: 200, body: til === 'utkast' ? { commit: saved.commit, version: saved.versions[page.draft], base, by: who.name, saved: who.at }
      : { commit: saved.commit, version: saved.versions[page.file] } };
  }
  // Saved elsewhere since the draft began (the page, or its draft): nothing is overwritten, and the room is handed both as saved now
  const [now, kept] = await Promise.all([github.read(page.file), github.read(page.draft)]);
  if (!now) throw new Error(`${page.file} is not on main`);
  return { status: 409, body: { melding: 'Ikke lagret: siden er lagret et annet sted etter at du begynte.', ...now, utkast: kept && opened(kept) } };
}
