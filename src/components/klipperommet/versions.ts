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
// as a draft's saves lie among them), and for the last, from forrige. kind and label: names by the form (changes()).
export function listed(list: Version[], { forrige, eldre }: Omit<Versions, 'versjoner'>, kind: (part: unknown) => string, label: (field: string) => string | undefined): Listed {
  const read = (text: string | null) => { try { return text === null ? undefined : JSON.parse(text); } catch { return undefined; } };
  return { forrige, eldre, list: list.map((v, i) => {
    const under = list.slice(i + 1).find(o => v.utkast || !o.utkast);
    const was = under ? read(under.tekst) : forrige === null ? null : read(forrige), now = read(v.tekst);
    return { ...v, hva: was === undefined || now === undefined ? '' : changes(was, now, kind, label) };
  }) };
}

// "Lagret av Bilge i Klipperommet", "Lagret av … i skjemaet", "Endret av Christopher DePauw" (in the code)
const who = (v: Version) => `${v.sa} av ${v.av || 'ukjent'}${v.hvor ? ` i ${v.hvor}` : ''}`;

// The list. now: the words on the newest save of the page itself ("Lagret nå", or "Vises nå" while /kurs/ shows it); a save of its
// draft says "Utkast". One that can't be read can't be looked at.
export function versionList(l: Listed, when: (iso: string) => string, now: string) {
  if (!l.list.length) return '<p>Ingen lagringer funnet.</p>';
  const newest = l.list.findIndex(v => !v.utkast);
  return `<ol class="vers">${l.list.map((v, i) => {
    const mark = v.utkast ? 'Utkast' : i === newest ? now : '';
    return `<li><button type="button" class="ver" data-versjon="${i}"${v.tekst === null ? ' disabled' : ''}>
      <span class="tid">${esc(when(v.tid))}${mark ? ` <span class="off">${mark}</span>` : ''}</span>
      <span class="hvem">${esc(who(v))}</span><span class="hva">${esc(v.tekst === null ? 'Kan ikke vises.' : v.hva)}</span></button></li>`;
  }).join('')}</ol>${l.eldre ? '<button type="button" class="tbtn" data-eldre>Vis eldre versjoner</button>' : ''}`;
}

// One looked at: who saved it and what changed, and the choice. same: it is the page as she has it now, so there is nothing to go back to.
export const versionView = (v: Listed['list'][number], same: boolean) => `<p class="hvem">${esc(who(v))}</p>${v.hva ? `<p>${esc(v.hva)}</p>` : ''}
  <p class="help">Siden vises slik den var da. Ingenting er endret: trykk «Gå tilbake til denne» for å fortsette fra denne versjonen. Angre henter det du har nå, tilbake.</p>
  <div class="acts">${same ? '<p>Dette er siden slik du har den nå.</p>' : '<button type="button" class="tbtn" data-tilbake>Gå tilbake til denne</button>'}</div>`;
