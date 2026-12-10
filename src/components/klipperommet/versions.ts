// Klipperommet's "Tidligere versjoner" (module E11; README, "Earlier versions"): a page's saves in the panel, newest first, each with
// when, by whom and where, and what changed in it; and one looked at, with "Gå tilbake til denne". The room (room.ts) shows a version
// on the page in the frame, as it shows a template tried, and makes it her draft again, one step for Angre, for Lagre to save as a
// new version. The saves come from the server (src/pages/klipperommet/versjoner.ts), which reads them from GitHub; what changed in
// each is worked out here (src/lib/versjoner.ts, changes).
import { changes, type Version, type Versions } from '../../lib/versjoner';
import { esc } from './panel';

// A page's list as the room holds it: the versions so far, each with what changed in it (hva; '' if that can't be told), where the
// next list starts, and the page as the version before the last held it
export type Listed = Omit<Versions, 'versjoner'> & { list: (Version & { hva: string })[] };

// A list from the server: the newest, or the one after `after`; or what to tell her
export async function fetchVersions(side: string, after?: string): Promise<Versions | { melding: string }> {
  const more = after ? `&etter=${encodeURIComponent(after)}` : '';
  // Not followed anywhere: logged out, Access would send it to its login page
  const answer = await fetch(`/klipperommet/versjoner?side=${side}${more}`, { redirect: 'error' }).catch(() => null);
  const body = await answer?.json().catch(() => null);
  if (answer?.ok && Array.isArray(body?.versjoner)) return body;
  return { melding: body?.melding ?? 'De tidligere versjonene kom ikke. Er du logget ut? Last inn siden på nytt; utkastet ditt er husket.' };
}

// The versions with what changed in each: from the one under it in the list (for a save of the page itself, the page's own under it,
// as a draft's saves lie among them), and for the last, from forrige. One the checks stopped was set aside, so the save over it isn't
// measured from it. kind and label: names by the form (changes()).
export function listed(list: Version[], { forrige, eldre }: Omit<Versions, 'versjoner'>, kind: (part: unknown) => string, label: (field: string) => string | undefined): Listed {
  const read = (text: string | null) => { try { return text === null ? undefined : JSON.parse(text); } catch { return undefined; } };
  return { forrige, eldre, list: list.map((v, i) => {
    const under = list.slice(i + 1).find(o => (v.utkast || !o.utkast) && (v.stoppet || !o.stoppet));
    const was = under ? read(under.tekst) : forrige === null ? null : read(forrige), now = read(v.tekst);
    return { ...v, hva: was === undefined || now === undefined ? '' : changes(was, now, kind, label) };
  }) };
}

// What was done, as a stamp: "Publisert" in orange, "Lagret", a draft's save "Utkast", and "Endret i koden"; or "Ikke publisert", for one
// the checks stopped
const stamp = (v: Version) => v.stoppet ? ['stoppet', 'Ikke publisert'] : v.utkast ? ['utkast', 'Utkast'] : v.sa === 'Publisert' ? ['publisert', 'Publisert'] : v.hvor ? ['lagret', 'Lagret'] : ['kode', 'Endret i koden'];
// Who and where: "Bilge · Klipperommet", "christopherdepauw · skjemaet"; in the code, the name
const who = (v: Version) => `${v.av || 'ukjent'}${v.hvor ? ` · ${v.hvor}` : ''}`;
// What changed, a line for each kind of change: "Endret 1 · Tekst." "La til 4 · Sitat."
const lines = (hva: string) => hva.split(/(?<=\.) (?=(?:La til|Fjernet|Flyttet) )/).map(l => `<span>${esc(l)}</span>`).join(' ');
// A save, laid out for the list and for the one looked at: its time, the stamp and a mark, what changed, who and where
const save = (v: Listed['list'][number], clock: (iso: string) => string, mark = '') => `<span class="kl">${esc(clock(v.tid))}</span>
  <span class="gjort"><span class="stamp ${stamp(v)[0]}">${stamp(v)[1]}</span>${mark ? ` <span class="off">${mark}</span>` : ''}</span>
  <span class="hva">${v.tekst === null ? 'Kan ikke vises.' : lines(v.hva)}</span> <span class="hvem">${esc(who(v))}</span>`;
// The playhead, as the course page's Klippetidslinje has it
const playhead = (words = '') => `<div class="spill" aria-hidden="true">${words && `<span>${words}</span>`}</div>`;

// The list, under each day, now at the top. day and clock: a time's day ("lørdag 5. desember") and time of day ("18.16"). now: the
// words on the newest save of the page itself ("Lagret nå", or "Vises nå" while /kurs/ shows it). One that can't be read can't be
// looked at.
export function versionList(l: Listed, day: (iso: string) => string, clock: (iso: string) => string, now: string) {
  if (!l.list.length) return '<p>Ingen lagringer funnet.</p>';
  const newest = l.list.findIndex(v => !v.utkast && !v.stoppet), days: [string, string[]][] = [];
  l.list.forEach((v, i) => {
    const item = `<li><button type="button" class="ver" data-versjon="${i}"${v.tekst === null ? ' disabled' : ''}>${save(v, clock, i === newest ? now : '')}</button></li>`;
    if (days.at(-1)?.[0] === day(v.tid)) days.at(-1)![1].push(item);
    else days.push([day(v.tid), [item]]);
  });
  return `<div class="vlog">${days.map(([d, items], i) => `<h3 class="dag">${esc(d)}</h3>${i ? '' : playhead('Nå')}<ol class="vers">${items.join('')}</ol>`).join('')}</div>${
    l.eldre ? '<button type="button" class="tbtn" data-eldre>Vis eldre versjoner</button>' : ''}`;
}

// One looked at, the playhead on it, and the choice. same: it is the page as she has it now, so there is nothing to go back to.
export const versionView = (v: Listed['list'][number], clock: (iso: string) => string, same: boolean) => `<div class="vlog">${playhead()}<div class="ver">${save(v, clock)}</div></div>
  <p class="help">Siden vises slik den var da. Ingenting er endret: trykk «Gå tilbake til denne» for å fortsette fra denne versjonen. Angre henter det du har nå, tilbake.</p>
  <div class="acts">${same ? '<p>Dette er siden slik du har den nå.</p>' : '<button type="button" class="save" data-tilbake>Gå tilbake til denne</button>'}</div>`;
