// A save the checks stopped is set aside (README, "When a save is stopped"): GitHub puts the texts and photos back to the version the
// site shows, in a commit of its own (.github/angre.ts), so the next save goes out as normal. That commit names the saves it set aside,
// and by that they are known afterwards: marked "Ikke publisert" among the earlier versions (versjoner.ts), and never taken for
// published (github.ts, checked()). This file is the commit's words, written and read. Tested, with the undoing itself, in angre.test.ts.
// Read by the room's script too (through versjoner.ts), so it imports nothing.

// Texts and photos: what a save from Klipperommet or the editing tool changes, and all that is ever put back. The same two folders as in
// .github/workflows/sjekk.yml ("Hva er endret").
export const CONTENT = /^src\/(data|assets)\//;

export interface Commit { sha: string; subject: string; name: string }
const FIRST = /^Undo \d+ stopped saves? \(via the checks\)$/;

// published: the commit the site shows; saves: the commits since, newest first
export function undoMessage(published: string, saves: Commit[]) {
  return [
    `Undo ${saves.length} stopped save${saves.length === 1 ? '' : 's'} (via the checks)`, '',
    `De automatiske sjekkene stoppet ${saves.length === 1 ? 'lagringen' : 'lagringene'} under, så tekster og bilder er satt tilbake til det nettsiden viser (${published.slice(0, 7)}). Neste lagring går ut som vanlig. Gjort av GitHub selv (.github/workflows/sjekk.yml).`, '',
    'Satt til side, ikke borte:',
    ...saves.map(s => `- ${s.sha} ${s.subject} (${s.name})`),
  ].join('\n');
}

// The commits a commit set aside, by its message; none if it isn't such a commit
export function setAside(message: string): string[] {
  const [first, ...rest] = message.split('\n');
  return FIRST.test(first) ? rest.flatMap(line => line.match(/^- ([0-9a-f]{40}) /)?.[1] ?? []) : [];
}
