// Run by .github/workflows/sjekk.yml (the job "angre") when a run on main has failed: sets a stopped save aside, so it doesn't stop
// everyone's next one (README, "When a save is stopped"). The texts and photos go back to the version the site shows, as a commit of
// its own on main; nothing is taken out of the history. Says what it did to the next step, the notice (satt), and which saves it set
// aside (lagringer: their commits, newest first, for the notice to tell which held the fault):
//   ja        set aside
//   nei       left as it is: the checks didn't stop it (the upload failed, or the run itself), code has changed too since the site was
//             last updated, so the save may not be what's wrong, or it isn't known what the site shows
//   overtatt  main has moved on: a newer run has both, and decides
// Only Node and git, no packages: this job may write to the repository.
// On the Mac, in a copy of the repository: STOPPET=failure PUBLISERT=<commit> node .github/angre.ts (it pushes to that copy's origin)
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { CONTENT, setAside, undoMessage } from '../src/lib/angre.ts';
import { SITE } from '../src/lib/varsel.ts';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const works = (...args: string[]) => { try { git(...args); return true; } catch { return false; } };
const lines = (text: string) => text.split(/[\n\0]/).filter(Boolean);

// The commit the site shows: the upload leaves its name there (sjekk.yml, "Publiser"). '' if the site doesn't say.
async function shown() {
  if (process.env.PUBLISERT !== undefined) return process.env.PUBLISERT;
  const answer = await fetch(new URL('/publisert.txt', SITE), { cache: 'no-store' }).catch(() => null);
  return answer?.ok ? (await answer.text()).trim() : '';
}

let aside: string[] = [];
async function undo(): Promise<['ja' | 'nei' | 'overtatt', string]> {
  const stopped = git('rev-parse', 'HEAD'), onMain = () => { git('fetch', '--quiet', 'origin', 'main'); return git('rev-parse', 'FETCH_HEAD'); };
  if (onMain() !== stopped) return ['overtatt', 'main has moved on: the newer run decides.'];
  if (process.env.STOPPET !== 'failure') return ['nei', 'The checks did not stop this: the upload failed, or the run itself did. The save stands, and goes out with the next one.'];
  const published = await shown();
  if (!/^[0-9a-f]{40}$/.test(published) || !works('merge-base', '--is-ancestor', published, stopped)) return ['nei', 'Not known which version the site shows.'];
  const changed = lines(git('diff', '--name-only', '--no-renames', '-z', published, stopped)), code = changed.filter(f => !CONTENT.test(f));
  if (!changed.length) return ['nei', 'Nothing has changed since the version the site shows.'];
  if (code.length) return ['nei', `Code has changed too since the version the site shows: ${code.slice(0, 5).join(', ')}${code.length > 5 ? ' …' : ''}.`];

  // The saves since then, without those set aside before, and the commits that did it
  const since = lines(git('rev-list', `${published}..${stopped}`)), before = new Map(since.map(sha => [sha, setAside(git('log', '-1', '--format=%B', sha))]));
  const gone = new Set([...before.values()].flat());
  const saves = since.filter(sha => !before.get(sha)!.length && !gone.has(sha)).map(sha => {
    const [subject, name] = git('log', '-1', '--format=%s%n%an', sha).split('\n');
    return { sha, subject, name };
  });
  // Only texts and photos differ, so everything as it was then is those put back, and nothing else
  const made = git('commit-tree', `${published}^{tree}`, '-p', stopped, '-m', undoMessage(published, saves));
  // Never forced: GitHub refuses it if anything was saved since
  if (!works('push', '--quiet', 'origin', `${made}:refs/heads/main`)) {
    if (onMain() !== stopped) return ['overtatt', 'main moved on meanwhile: the newer run decides.'];
    throw new Error('The undoing could not be pushed to main, so the stopped save still stands in the way of the next.');
  }
  aside = saves.map(s => s.sha);
  return ['ja', `Set aside: ${saves.map(s => `${s.sha.slice(0, 7)} ${s.subject}`).join('; ')}. The texts and photos are as in ${published.slice(0, 7)}, which the site shows.`];
}

const [satt, why] = await undo();
console.log(why);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `satt=${satt}\n${satt === 'ja' ? `lagringer=${aside.join(' ')}\n` : ''}`);
