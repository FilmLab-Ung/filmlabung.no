// Lagre in Klipperommet (README, "Klipperommet"): what a save from the room must pass before it goes to GitHub. The server's side of
// it (src/pages/klipperommet/lagre.ts; the room checks the same before it sends). The browser is never trusted on its own: the
// draft is checked here again by the form's rules (regler.ts), and a page that /kurs/ shows must be one that can be shown, as the
// build would stop it otherwise. What is saved is the draft laid out as the editing tool lays out its files, whatever was sent.
// The answers carry Norwegian words for the room to show. Tested in lagring.test.ts.
import { breaks, form, type Config } from './regler.ts';
import { readCourse, readBetween } from './kurs.ts';
import type { StoredCourse, StoredBetween } from './kurs.ts';

// The pages Klipperommet saves: by the room's name for each, its content file, its form in .pages.yml, and what "Kurssiden: hva
// vises" says when /kurs/ shows it
export const SIDES = {
  kurset: { file: 'src/data/kurs.json', form: 'kurs', shown: 'course', problems: (d: object) => readCourse(d as StoredCourse, true).problems },
  'mellom-kursene': { file: 'src/data/mellom-kursene.json', form: 'mellom-kursene', shown: 'between', problems: (d: object) => readBetween(d as StoredBetween, true).problems },
} as const;
const MOST = 200_000;   // characters: the biggest content file the room saves is some 3,000

// What GitHub does (github.ts), handed in, so the tests can stand in for it
export interface Saver {
  save(file: string, text: string, base: string): Promise<{ version: string; commit: string } | 'utdatert'>;
  read(file: string): Promise<{ text: string; version: string }>;
}
export interface Answer { status: number; body: { melding?: string; [k: string]: unknown } }
const no = (status: number, melding: string): Answer => ({ status, body: { melding } });

// sent: what the room sent, read as JSON: the page, the draft (the content file's text) and the version it replaces.
// show: what /kurs/ shows now ("Kurssiden: hva vises").
export async function lagre(sent: unknown, config: Config, show: string, github: Saver): Promise<Answer> {
  const { side, text, base } = (sent ?? {}) as Record<string, unknown>;
  const page = typeof side === 'string' && Object.hasOwn(SIDES, side) ? SIDES[side as keyof typeof SIDES] : null;
  if (!page) return no(404, 'Klipperommet lagrer bare kurssidene.');
  if (typeof text !== 'string' || text.length > MOST || typeof base !== 'string' || !/^[0-9a-f]{40}$/.test(base)) return no(400, 'Lagringen kom ikke fram slik den skulle. Prøv igjen.');
  let draft: unknown;
  try { draft = JSON.parse(text); } catch { draft = null; }
  if (typeof draft !== 'object' || draft === null || Array.isArray(draft)) return no(400, 'Lagringen kom ikke fram slik den skulle. Prøv igjen.');

  const broken = breaks(draft, form(config, page.form));
  if (broken.length) return { status: 422, body: { melding: `Ikke lagret: ${broken.length === 1 ? 'ett felt' : `${broken.length} felt`} må rettes først.`, feil: broken.map(({ path, no }) => ({ path, no })) } };
  const problems = show === page.shown ? page.problems(draft) : [];
  if (problems.length) return no(422, `Ikke lagret: siden vises på filmlabung.no/kurs/, og slik den er nå, kan den ikke vises: ${problems.map(([, no]) => no).join('; ')}.`);

  const saved = await github.save(page.file, `${JSON.stringify(draft, null, 2)}\n`, base);
  if (saved !== 'utdatert') return { status: 200, body: saved };
  // Saved elsewhere since the draft began: nothing is overwritten, and the room is handed the page as saved now
  return { status: 409, body: { melding: 'Ikke lagret: siden er lagret et annet sted etter at du begynte.', ...await github.read(page.file) } };
}
