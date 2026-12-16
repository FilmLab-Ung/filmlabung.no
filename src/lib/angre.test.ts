// Run with: npm test
// A stopped save set aside (angre.ts, .github/angre.ts), with git itself: a small repository stands in for GitHub, and the script runs
// in a copy of it fetched as the job "angre" fetches it (.github/workflows/sjekk.yml: the history, without the older files).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setAside, undoMessage } from './angre.ts';
import { reportFrom } from './varsel.ts';

const SCRIPT = resolve('.github/angre.ts'), NOTICE = resolve('.github/varsel.ts');
// Nobody's own git settings: neither the machine's nor the person's
const env = { PATH: process.env.PATH, HOME: tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_TERMINAL_PROMPT: '0',
  GIT_AUTHOR_NAME: 'Bilge', GIT_AUTHOR_EMAIL: 'b@example.com', GIT_COMMITTER_NAME: 'Bilge', GIT_COMMITTER_EMAIL: 'b@example.com' };
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const KURS = 'src/data/kurs.json', PHOTO = 'src/assets/kursside/blåbær "1".jpg', CODE = 'src/pages/index.astro';
// GitHub, with a site on it, and someone's copy to save from. save(): a commit on main, as the room and the editing tool make them
function github() {
  const dir = mkdtempSync(join(tmpdir(), 'angre-')), hub = join(dir, 'hub.git'), desk = join(dir, 'desk');
  git(dir, 'init', '--quiet', '--bare', '--initial-branch=main', hub);
  git(hub, 'config', 'uploadpack.allowFilter', 'true');
  git(hub, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  git(dir, 'clone', '--quiet', hub, desk);
  const save = (message: string, files: Record<string, string | null>) => {
    git(desk, 'pull', '--quiet', '--rebase', 'origin', 'main');
    for (const [file, text] of Object.entries(files)) {
      const path = join(desk, file);
      mkdirSync(dirname(path), { recursive: true });
      if (text === null) rmSync(path); else writeFileSync(path, text);
    }
    git(desk, 'add', '--all');
    git(desk, 'commit', '--quiet', '-m', message);
    git(desk, 'push', '--quiet', 'origin', 'HEAD:main');
    return git(desk, 'rev-parse', 'HEAD');
  };
  for (const [file, text] of [[KURS, '{"name":"Vinterkurs"}\n'], [CODE, 'code 1\n']]) {
    mkdirSync(dirname(join(desk, file)), { recursive: true });
    writeFileSync(join(desk, file), text);
  }
  git(desk, 'add', '--all');
  git(desk, 'commit', '--quiet', '-m', 'The site');
  git(desk, 'push', '--quiet', 'origin', 'HEAD:main');
  // The job, at the commit whose run failed; by: what the site shows; stopped: how the checks went
  let jobs = 0;
  const job = (at: string, by: string | undefined, stopped = 'failure') => {
    const work = join(dir, `job-${++jobs}`), out = join(dir, `out-${jobs}`);
    git(dir, 'clone', '--quiet', '--filter=blob:none', '--no-checkout', `file://${hub}`, work);
    git(work, 'checkout', '--quiet', '--detach', at);
    return { work, run: (path = env.PATH) => {
      const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT], { cwd: work, encoding: 'utf8', env: { ...env, PATH: path, STOPPET: stopped, PUBLISERT: by ?? '', GITHUB_OUTPUT: out } });
      return { status, said: stdout + stderr, satt: status ? null : readFileSync(out, 'utf8').trim() };
    } };
  };
  return { dir, hub, save, job, undo: (at: string, by?: string, stopped?: string) => job(at, by, stopped).run(), main: () => git(hub, 'rev-parse', 'main'),
    tree: (commit: string) => git(hub, 'rev-parse', `${commit}^{tree}`), message: (commit: string) => git(hub, 'log', '-1', '--format=%B', commit),
    files: (commit: string) => git(hub, 'ls-tree', '-r', '--name-only', '-z', commit).split('\0').filter(Boolean) };
}
type GitHub = ReturnType<typeof github>;
const on = (name: string, check: (gh: GitHub) => void) => test(name, () => { const gh = github(); try { check(gh); } finally { rmSync(gh.dir, { recursive: true, force: true }); } });

on('a stopped save is set aside: main is as the site shows it, the save still in the history, and the next one goes on top', gh => {
  const site = gh.main(), stopped = gh.save(`Update ${KURS} (via Klipperommet)\n\nLagret av Bilge i Klipperommet.`, { [KURS]: 'broken' });
  const { satt, status, said } = gh.undo(stopped, site);
  assert.deepEqual([status, satt], [0, `satt=ja\nlagringer=${stopped}`], said);
  const undone = gh.main();
  assert.equal(git(gh.hub, 'rev-parse', `${undone}^`), stopped, 'a commit on top: nothing taken out of the history');
  assert.equal(gh.tree(undone), gh.tree(site));
  assert.deepEqual(setAside(gh.message(undone)), [stopped]);
  const next = gh.save(`Update ${KURS} (via Klipperommet)`, { [KURS]: '{"name":"Sommerkurs"}\n' });
  assert.equal(git(gh.hub, 'diff', '--name-only', site, next), KURS, 'the next save holds only its own change');
});

on('two saves close together, a photo among them, one that does not fit: both set aside, both named', gh => {
  const site = gh.main(), photo = gh.save('Create a photo (via Klipperommet)', { [PHOTO]: 'a photo' }), stopped = gh.save('Update it (via Pages CMS)', { [KURS]: 'broken' });
  assert.equal(gh.undo(stopped, site).satt, `satt=ja\nlagringer=${stopped} ${photo}`);
  assert.deepEqual(setAside(gh.message(gh.main())), [stopped, photo]);
  assert.deepEqual(gh.files(gh.main()), [KURS, CODE], 'the photo gone with them');
});

on('a second one stopped after the first was set aside names only itself', gh => {
  const site = gh.main(), first = gh.save('Update 1 (via Klipperommet)', { [KURS]: 'broken 1' });
  gh.undo(first, site);
  const undone = gh.main(), second = gh.save('Update 2 (via Klipperommet)', { [KURS]: 'broken 2' });
  assert.equal(gh.undo(second, site).satt, `satt=ja\nlagringer=${second}`);
  assert.deepEqual(setAside(gh.message(gh.main())), [second]);
  assert.equal(gh.tree(gh.main()), gh.tree(site));
  assert.equal(git(gh.hub, 'rev-parse', 'main~2'), undone);
});

on('left as it is: the checks passed (the upload failed), code has changed too, nothing has, or it is not known what the site shows', gh => {
  const site = gh.main(), saved = gh.save('Update it (via Klipperommet)', { [KURS]: 'broken' });
  assert.deepEqual(gh.undo(saved, site, 'success').satt, 'satt=nei');
  assert.deepEqual(gh.undo(saved, site, 'skipped').satt, 'satt=nei', 'stopped before the checks: the machine, not the save');
  for (const unknown of ['', 'main', '<!doctype html>', 'f'.repeat(40)]) assert.equal(gh.undo(saved, unknown).satt, 'satt=nei', unknown);
  assert.equal(gh.undo(saved, saved).satt, 'satt=nei');
  assert.equal(gh.main(), saved, 'nothing pushed');
  gh.save('Code', { [CODE]: 'code 2\n' });
  const after = gh.save('Update it again (via Klipperommet)', { [KURS]: 'broken 2' }), { satt, said } = gh.undo(after, site);
  assert.equal(satt, 'satt=nei');
  assert.ok(said.includes(CODE), said);
  assert.equal(gh.main(), after);
  // A commit the site shows that main doesn't hold (uploaded from somewhere else)
  const other = git(gh.hub, 'commit-tree', `${site}^{tree}`, '-m', 'elsewhere');
  git(gh.hub, 'update-ref', 'refs/heads/annet', other);
  assert.equal(gh.undo(after, other).satt, 'satt=nei');
});

// The notice then names the save that put in a picture that isn't there (varsel.ts, together()), from what each save added: read in
// the same copy, whose older files git fetches as they are asked for (Christopher's test, 2026-12-16)
on('two saves set aside together: the notice reads which one put in the missing picture', gh => {
  const OM = 'src/data/om-oss.json', site = gh.main();
  const bad = gh.save(`Update ${OM} (via Pages CMS)`, { [OM]: '{\n  "photo": "/src/assets/team/finnes-ikke.jpg"\n}\n' });
  const good = gh.save(`Update ${KURS} (via Klipperommet)`, { [KURS]: '{"name":"Sommerkurs"}\n' }), job = gh.job(good, site);
  assert.equal(job.run().satt, `satt=ja\nlagringer=${good} ${bad}`);
  const report = reportFrom({ message: `Update ${KURS} (via Klipperommet)`, author: 'Bilge', time: '2026-12-16T10:09:00+01:00', url: 'https://github.com/x',
    upload: 'skipped', log: 'No picture at "/src/assets/team/finnes-ikke.jpg"', failed: [], heavy: [], forms: {} });
  const { stdout, stderr } = spawnSync(process.execPath, [NOTICE], { cwd: job.work, encoding: 'utf8',
    env: { ...env, RAPPORT: JSON.stringify(report), SATT: 'ja', LAGRINGER: `${good} ${bad}` } });
  assert.match(stdout, /\nEn endring som ble lagret i «Om oss», er ikke publisert/, stdout + stderr);
  assert.match(stdout, /\nSatt til side sammen med den, fordi de ble sjekket samtidig: «Kurset», lagret .+ av Bilge\./);
});

on('main has moved on, before or while it works: the newer run decides', gh => {
  const site = gh.main(), stopped = gh.save('Update 1 (via Klipperommet)', { [KURS]: 'broken' }), late = gh.job(stopped, site);
  const newer = gh.save('Update 2 (via Klipperommet)', { [KURS]: 'mended' });
  assert.equal(late.run().satt, 'satt=overtatt');
  assert.equal(gh.main(), newer);
  // Saved in the moment between its look at main and its push: by a git of our own, which does that as the undoing is made
  const real = execFileSync('which', ['git'], { encoding: 'utf8' }).trim(), bin = join(gh.dir, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'git'), `#!/bin/sh\nif [ "$1" = commit-tree ]; then '${real}' -C '${gh.hub}' update-ref refs/heads/main "$('${real}' -C '${gh.hub}' commit-tree '${newer}^{tree}' -p ${newer} -m meanwhile)"; fi\nexec '${real}' "$@"\n`, { mode: 0o755 });
  assert.equal(gh.job(newer, site).run(`${bin}:${env.PATH}`).satt, 'satt=overtatt');
  assert.equal(gh.message(gh.main()), 'meanwhile', 'never forced');
});

on('refused by GitHub for any other reason: it fails, and says the save still stands in the way', gh => {
  const site = gh.main(), stopped = gh.save('Update 1 (via Klipperommet)', { [KURS]: 'broken' });
  writeFileSync(join(gh.hub, 'hooks/pre-receive'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  const { status, said } = gh.undo(stopped, site);
  assert.equal(status, 1);
  assert.match(said, /still stands in the way/);
});

test('only its own commit says what it set aside', () => {
  const save = { sha: 'a'.repeat(40), subject: `Update ${KURS} (via Klipperommet)`, name: 'Bilge' };
  const message = undoMessage('b'.repeat(40), [save]);
  assert.equal(message.split('\n')[0], 'Undo 1 stopped save (via the checks)');
  assert.deepEqual(setAside(message), [save.sha]);
  assert.deepEqual(setAside(undoMessage('b'.repeat(40), [save, { ...save, sha: 'c'.repeat(40) }])), [save.sha, 'c'.repeat(40)]);
  for (const other of [save.subject, `Update ${KURS} (via Klipperommet)\n\n- ${save.sha} (Bilge)`, '']) assert.deepEqual(setAside(other), []);
});
