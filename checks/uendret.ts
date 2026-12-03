// Is the public site unchanged? Builds another version of the site in a folder of its own (main, unless another is named), builds
// this one, and compares every file the two put online, byte for byte: every page's HTML, and every photo, script, style and film.
// For a change that should leave what visitors get as it was (Klipperommet's engine was proven this way: DECISIONS.md, 2026-12-03).
//   node checks/uendret.ts            compare with main
//   node checks/uendret.ts <version>  compare with any commit, branch or tag
// Prints each file that is new, gone or changed, and the first line that differs; ends with "Uendret." only if nothing does.
// Both are built from scratch with their own tools (npm ci), so it takes a few minutes. Run it on one day: Kalender and Hjem's
// tickets are worked out from the day of the build.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const other = process.argv[2] ?? 'main';
const run = (cwd: string, command: string, ...args: string[]) => execFileSync(command, args, { cwd, stdio: ['ignore', 'ignore', 'inherit'] });
// The files Cloudflare serves: dist/client/ since the site has server code drawn by Astro (Klipperommet), dist/ before
const online = (root: string) => existsSync(join(root, 'dist/client')) ? join(root, 'dist/client') : join(root, 'dist');
const files = (dir: string) => new Set(readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(dir.length + 1)));

const folder = mkdtempSync(join(tmpdir(), 'uendret-'));
try {
  console.log(`Building ${other} …`);
  run('.', 'git', 'worktree', 'add', '--detach', folder, other);
  run(folder, 'npm', 'ci', '--no-audit', '--no-fund');
  run(folder, 'npx', 'astro', 'build');
  console.log('Building this version …');
  run('.', 'npx', 'astro', 'build');

  const [before, after] = [online(folder), online('.')];
  const [was, is] = [files(before), files(after)];
  const report = [
    ...[...is].filter(f => !was.has(f)).map(f => `new:     ${f}`),
    ...[...was].filter(f => !is.has(f)).map(f => `gone:    ${f}`),
    ...[...is].filter(f => was.has(f)).flatMap(f => {
      const [a, b] = [readFileSync(join(before, f)), readFileSync(join(after, f))];
      if (a.equals(b)) return [];
      // A text file: the first line that differs, cut short
      const [x, y] = [a, b].map(bytes => bytes.toString('utf8').split('\n'));
      const n = x.findIndex((line, i) => line !== y[i]);
      return /\.(html|css|js|xml|txt|json|svg)$|^_headers$/.test(f) ? `changed: ${f}, line ${n + 1}:\n  was ${x[n]?.slice(0, 200)}\n  is  ${y[n]?.slice(0, 200)}` : `changed: ${f}`;
    }),
  ];
  console.log(report.length ? `${report.join('\n')}\n\n${report.length} difference(s) from ${other}, of ${is.size} files.` : `Uendret. All ${is.size} files are the same as in ${other}.`);
  process.exitCode = report.length ? 1 : 0;
} finally {
  try { run('.', 'git', 'worktree', 'remove', '--force', folder); } catch { run('.', 'git', 'worktree', 'prune'); }
  rmSync(folder, { recursive: true, force: true });
}
