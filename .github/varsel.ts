// Run by .github/workflows/sjekk.yml when a run on main fails. If the change was a save in the editing tool, it works out
// why the save was stopped and hands that to the site's server code (worker/index.ts, /varsel), which e-mails post@.
// README, "The notice". Without the key (VARSEL_NOKKEL) it only prints what it would send: a way to try it on the Mac.
import { readFileSync, existsSync } from 'node:fs';
import config from '../astro.config.mjs';
import { reportFrom, noticeFor } from '../src/lib/varsel.ts';

const read = (file: string) => existsSync(file) ? readFileSync(file, 'utf8') : '';

// The checks that failed, from Playwright's results (test-results/sjekk.json; there are none if the build itself failed)
type Suite = { specs?: { title: string; ok: boolean; file: string }[]; suites?: Suite[] };
const failed = (suites: Suite[] = []): { file: string; title: string }[] =>
  suites.flatMap(s => [...(s.specs ?? []).filter(spec => !spec.ok).map(({ file, title }) => ({ file, title })), ...failed(s.suites)]);

// The forms in the editing tool by their content file: "src/data/om-oss.json" → "Om oss"
const forms = Object.fromEntries([...read('.pages.yml').matchAll(/^ {2}- name: \S+\n {4}label: "?(.+?)"?\n(?: {4}.*\n)*? {4}path: (\S+)/gm)].map(m => [m[2], m[1]]));

const env = process.env;
const report = reportFrom({
  message: env.LAGRING ?? '', author: env.LAGRET_AV ?? '', time: env.LAGRET ?? '', url: env.KJORING ?? '',
  uploadFailed: env.OPPLASTING_FEILET === 'true',
  log: read('sjekk.log'),
  failed: failed(JSON.parse(read('test-results/sjekk.json') || '{}').suites),
  forms,
});

if (!report) {
  console.log('Not a save from the editing tool, so no notice (GitHub e-mails whoever pushed).');
} else if (!env.VARSEL_NOKKEL) {
  console.log('No key: this is what would be sent.\n', report, '\n\n' + noticeFor(report).text);
} else {
  const answer = await fetch(new URL('/varsel', config.site), {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.VARSEL_NOKKEL}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  });
  console.log(answer.ok ? `Notice sent to post@ (${report.kind}).` : `The notice could not be sent (HTTP ${answer.status}).`);
  if (!answer.ok) process.exitCode = 1;
}
