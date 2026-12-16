// Run by .github/workflows/sjekk.yml after a run on main, for a change saved in the editing tool or Klipperommet: works out why the
// save was stopped, or whether it made a page heavy, and hands that to the site's server code (worker/index.ts, /varsel), which
// e-mails post@ and whoever looks after the code. README, "The notice". Two ways:
//   node .github/varsel.ts            sends the notice, if there is anything to say
//   node .github/varsel.ts rapport    only works it out, and hands it on (rapport) to the job that sets the save aside (angre), which
//                                     then sends it, as RAPPORT, saying whether it was (SATT: "ja" if it was), and with it the saves
//                                     it set aside (LAGRINGER: their commits), to tell which held the fault when there were more
// Without the key (VARSEL_NOKKEL) it prints what it would send: a way to try it on the Mac. No packages: "angre" installs none.
import { readFileSync, existsSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { reportFrom, together, noticeFor, SITE, type Report, type Aside } from '../src/lib/varsel.ts';

const env = process.env;
const read = (file: string) => existsSync(file) ? readFileSync(file, 'utf8') : '';
// The forms in the editing tool by their content file: "src/data/om-oss.json" → "Om oss"
const forms = () => Object.fromEntries([...read('.pages.yml').matchAll(/^ {2}- name: \S+\n {4}label: "?(.+?)"?\n(?: {4}.*\n)*? {4}path: (\S+)/gm)].map(m => [m[2], m[1]]));

function workedOut(): Report | null {
  // The checks, from Playwright's results (test-results/sjekk.json; there are none if the build itself failed)
  type Spec = { title: string; ok: boolean; file: string; tests: { annotations: { type: string; description?: string }[] }[] };
  type Suite = { specs?: Spec[]; suites?: Suite[] };
  const specs = (suites: Suite[] = []): Spec[] => suites.flatMap(s => [...(s.specs ?? []), ...specs(s.suites)]);
  const checks = specs(JSON.parse(read('test-results/sjekk.json') || '{}').suites);

  return reportFrom({
    message: env.LAGRING ?? '', author: env.LAGRET_AV ?? '', time: env.LAGRET ?? '', url: env.KJORING ?? '',
    upload: env.OPPLASTING ?? '',
    log: read('sjekk.log'),
    failed: checks.filter(c => !c.ok).map(({ file, title }) => ({ file, title })),
    heavy: checks.flatMap(c => c.tests.flatMap(t => t.annotations)).filter(a => a.type === 'tung').map(a => a.description ?? ''),
    forms: forms(),
  });
}

// In "angre": the saves it set aside, when more than one, each with the lines it put in the content files. Read from git, which there
// has every commit back to the one the site shows. If they can't be read, the notice goes as it would for one save.
function setAside(): Aside[] {
  const shas = (env.LAGRINGER ?? '').split(' ').filter(Boolean);
  if (shas.length < 2) return [];
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  try {
    return shas.map(sha => {
      const [message, author, time] = git('log', '-1', '--format=%s%n%an%n%aI', sha).split('\n');
      const added = git('show', '--format=', '--no-color', sha, '--', 'src/data').split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++')).join('\n');
      return { message, author, time, added };
    });
  } catch (error) {
    console.log(`The saves set aside could not be read: ${(error as Error).message}`);
    return [];
  }
}

// In "angre", RAPPORT is what the run worked out; empty if it stopped before it could, and then it is worked out here from the save alone
const found: Report | null = env.RAPPORT ? JSON.parse(env.RAPPORT) : workedOut();
const report = found && together({ ...found, aside: env.SATT === 'ja' }, setAside(), forms());

if (process.argv[2] === 'rapport') {
  console.log(report ?? 'Not a save from the editing tool or Klipperommet.');
  if (report && env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `rapport=${JSON.stringify(report)}\n`);
} else if (!report) {
  console.log('No notice: not a save from the editing tool (GitHub e-mails whoever pushed), or published with nothing to say.');
} else if (!env.VARSEL_NOKKEL) {
  console.log('No key: this is what would be sent.\n', report, '\n\n' + noticeFor(report).text);
} else {
  const answer = await fetch(new URL('/varsel', SITE), {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.VARSEL_NOKKEL}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  });
  console.log(answer.ok ? `Notice sent (${report.kind}).` : `The notice could not be sent (HTTP ${answer.status}).`);
  if (!answer.ok) process.exitCode = 1;
}
