// Tidligere versjoner, Klipperommet's earlier versions (module E11; README, "Earlier versions"): every save of a page, who saved it,
// when and where, and what changed in it; one can be looked at in the room and made her draft again, which Lagre then saves as a new
// version (git's history is never rewritten). The server's side: a page's saves as GitHub hands them (github.ts, history()), made into
// the room's list (versions(), for src/pages/klipperommet/versjoner.ts). The room's side: what changed in a version, in her words
// (changes(), for src/components/klipperommet/versions.ts). Tested in versjoner.test.ts. Read by the room's script too, so it imports
// no code but the few lines of angre.ts: lagring.ts would bring the site's content files with it (kurs.ts), which must never reach a
// browser.
import { setAside } from './angre.ts';
import type { Saved } from './github.ts';
import type { Draft } from './lagring.ts';

export const MANY = 20;   // versions in one list; "Vis eldre versjoner" fetches the next
// A version as the room lists it: its commit; when (tid) and by whom (av) it was saved; what was done (sa: "Lagret", "Lagret som
// utkast", "Publisert", or "Endret" in the code) and where (hvor: "Klipperommet", "skjemaet", or '' for the code); whether it is a
// save of the page's draft of its own (utkast); whether the checks stopped it and it was set aside (stoppet; README, "When a save is
// stopped"); and the page as it was then, laid out as its content file (tekst; null: it can't be read, and can't be looked at)
export interface Version { commit: string; tid: string; av: string; sa: string; hvor: string; utkast: boolean; stoppet: boolean; tekst: string | null }
// The room's list: the versions, newest first; the page as the version before the last of them held it (forrige; null: the last is
// the first), for what changed in that one; and where the next list starts (eldre; null: there is none older)
export interface Versions { versjoner: Version[]; forrige: string | null; eldre: string | null }

// What was done, and where, by the commit's message. The room signs its saves "Lagret av Bilge i Klipperommet." (lagring.ts and
// github.ts); the editing tool names its own "(via Pages CMS)"; anything else was changed in the code.
function how(message: string) {
  const room = /^(Lagret som utkast|Lagret|Publisert) av .+ i Klipperommet\.$/m.exec(message);
  if (room) return { sa: room[1], hvor: 'Klipperommet' };
  return /\(via Pages CMS\)$/.test(message.split('\n')[0]) ? { sa: 'Lagret', hvor: 'skjemaet' } : { sa: 'Endret', hvor: '' };
}
// A draft's file read as its page, laid out as a content file, as the room starts from it (lagring.ts, opened); null if it can't be
function page(text: string) {
  try { return `${JSON.stringify((JSON.parse(text) as Draft).page, null, 2)}\n`; } catch { return null; }
}

// found: the page's saves, at most MANY + 1 (the one more, for what changed in the last), and its draft's, newest first. The draft's
// count only back to the save that took a draft away (published, or given up): those before belong to a draft that is gone, and
// what it put on the page is among the page's own saves. Merged in by time, each list in its own order.
// A save the checks stopped was set aside by a commit of GitHub's own, above it in the list (angre.ts): that commit isn't listed, as
// it changed nothing anyone did, and the saves it names are said to be stopped. A list never ends between the two, or the next one
// couldn't tell; and a stopped save that took the draft away didn't.
export function versions(found: { page: (Saved & { cursor: string })[]; draft: Saved[] }): Versions {
  const stopped = new Set([...found.page, ...found.draft].flatMap(s => setAside(s.message))), undoing = (s: Saved) => setAside(s.message).length > 0;
  const version = (s: Saved, utkast: boolean, tekst = s.text): Version =>
    ({ commit: s.commit, tid: s.time, av: s.name, ...how(s.message), utkast, stoppet: stopped.has(s.commit), tekst });
  const more = found.page.length > MANY;
  let end = Math.min(MANY, found.page.length);
  if (more) while (end && stopped.has(found.page[end].commit)) end--;
  end ||= MANY;   // a whole list of stopped saves: ended anywhere, or it would never move on
  const pages = found.page.slice(0, end).filter(s => !undoing(s)).map(s => version(s, false)), drafts: Version[] = [];
  for (const s of found.draft) {
    if (undoing(s) || s.text === null && stopped.has(s.commit)) continue;
    if (s.text === null) break;
    drafts.push(version(s, true, page(s.text)));
  }
  const versjoner: Version[] = [];
  while (pages.length || drafts.length) versjoner.push((!drafts.length || pages.length && pages[0].tid >= drafts[0].tid ? pages : drafts).shift()!);
  return { versjoner, forrige: more ? found.page[end].text : null, eldre: more ? found.page[end - 1].cursor : null };
}

// What changed in a version from the one before it, in her words: "Endret Hele siden («Toppen av siden») og 2 · Fakta. La til 5 ·
// Sitat. Fjernet Spørsmål." A part is known by what it holds: one the same in both, wherever it stands, is unchanged (moved, if the
// order changed); one not the same is changed if the one before has a part of its kind left over (the nearest), otherwise added; a
// part left over in the one before was removed. Numbered by its place in this version, as its mark on the page; one removed, by its
// kind. The order of the fields inside doesn't count: the editing tool writes a part's kind (_block) last, the room first. kind: a
// part's name by the form ("Fakta"); label: a field of the whole page's, by the form (none: not in the form now).
type Stored = { sections?: unknown[]; [field: string]: unknown };
export function changes(before: Stored | null, after: Stored, kind: (part: unknown) => string, label: (field: string) => string | undefined) {
  if (!before) return 'Første versjon.';
  const now = after.sections ?? [];
  const own = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(k => k !== 'sections' && json(before[k]) !== json(after[k]));
  const left = (before.sections ?? []).map((part, i) => ({ part, i, json: json(part), kind: kind(part) }));
  const pairs: [number, number][] = [], changed: number[] = [], added: number[] = [];
  const take = (i: number, fits: (o: typeof left[number]) => boolean) => {
    const o = left.filter(fits).sort((a, b) => Math.abs(a.i - i) - Math.abs(b.i - i))[0];
    if (o) {
      left.splice(left.indexOf(o), 1);
      pairs.push([i, o.i]);
    }
    return !!o;
  };
  const unmatched = now.flatMap((part, i) => take(i, o => o.json === json(part)) ? [] : [i]);
  for (const i of unmatched) (take(i, o => o.kind === kind(now[i])) ? changed : added).push(i);
  const moved = pairs.sort((a, b) => a[0] - b[0]).some(([, o], j) => j && o < pairs[j - 1][1]);
  const named = (i: number) => `${i + 1} · ${kind(now[i])}`, labels = own.map(label).filter(Boolean);
  const whole = own.length ? [`Hele siden${labels.length ? ` (${labels.map(l => `«${l}»`).join(', ')})` : ''}`] : [];
  const said = [
    (whole.length || changed.length) && `Endret ${list([...whole, ...changed.sort((a, b) => a - b).map(named)])}`,
    added.length && `La til ${list(added.map(named))}`,
    left.length && `Fjernet ${list(left.map(o => o.kind))}`,
    moved && 'Flyttet delene',
  ].filter(Boolean);
  return said.length ? `${said.join('. ')}.` : 'Ingen endring i innholdet.';
}
// A value written out with each object's fields in the order of their names, so the same content is the same words
const json = (x: unknown): string => Array.isArray(x) ? `[${x.map(json).join(',')}]`
  : x && typeof x === 'object' ? `{${Object.keys(x).sort().map(k => `${JSON.stringify(k)}:${json((x as Record<string, unknown>)[k])}`).join(',')}}` : JSON.stringify(x);
// "a, b og c"; past three, "a, b, c og 4 til"
const list = (xs: string[]) => xs.length > 3 ? `${xs.slice(0, 3).join(', ')} og ${xs.length - 3} til` : xs.length > 1 ? `${xs.slice(0, -1).join(', ')} og ${xs.at(-1)}` : xs[0];
