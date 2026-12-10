// Weight: how much a phone has to download, and how big the film files may be. The limits are the numbers just below.
// When a check fails, make the page or the file lighter before raising a limit.
import { test, expect } from '@playwright/test';
import { globSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pages, dist } from './pages';

const KB = 1000, MB = 1000 * KB;
const limits = {
  firstScreen: 300 * KB,   // a page on a phone before any scrolling, as sent over the network; films are not counted, none may be fetched yet
  saved: 600 * KB,         // the same, when only texts and photos changed (a save from the editing tool or Klipperommet): see below
  anyFile: 25 * MB,        // Cloudflare refuses bigger files
};
// Film files in public/video/, by the end of their names. Set 2026-11-17 a little above the files made then (README, "Adding a film"):
// the earlier limits (0.6 / 1 / 2.5 / 7 MB) kept the films visibly blocky. The whole films are held by anyFile, just below 25 MB.
const films = {
  '_loop_mobil.mp4': 2.5 * MB,   // the silent loop behind a film's text, screens held upright (today 0.4–2.1 MB)
  '_loop.mp4': 5 * MB,           // the same, wide screens (today 0.9–4.3 MB)
  '_loop_liten.mp4': 1.5 * MB,   // the same, small, for Film fra oss on phones (made 2026-12-02: 0.1–1.0 MB)
  'intro_mobil.mp4': 5 * MB,     // the top film, screens held upright (today 4.6 MB)
  'intro_720.mp4': 5 * MB,       // the top film, phones held sideways and small windows (today 4.6 MB)
  'intro_1080.mp4': 15 * MB,     // the top film, wide screens (today 12.7 MB)
};

// A save of texts or photos that makes a page heavier than firstScreen is published all the same, up to `saved`, and the notice says
// so to post@ (README, "The notice"): one big photo shouldn't hold back an editor's work, and everyone's after it. Code keeps to
// firstScreen. GitHub says which it is (KUN_INNHOLD, .github/workflows/sjekk.yml); on the Mac it counts as code.
const most = process.env.KUN_INNHOLD === 'true' ? limits.saved : limits.firstScreen;

// A phone the size of a Samsung Galaxy S23
test.use({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

for (const path of pages) {
  test(`${path} is light on a phone before scrolling`, async ({ page, baseURL }) => {
    const requests: import('@playwright/test').Request[] = [];
    page.on('requestfinished', request => requests.push(request));
    await page.goto(path, { waitUntil: 'networkidle' });
    const fetched = await Promise.all(requests.map(async request => ({
      url: request.url(), film: /^video\//.test((await request.response())?.headers()['content-type'] ?? ''), bytes: (await request.sizes()).responseBodySize,
    })));

    // Two rules of the house, checked while we are counting anyway
    expect(fetched.filter(f => !f.url.startsWith(baseURL!)).map(f => f.url), 'fetched from other servers than our own').toEqual([]);
    expect(fetched.filter(f => f.film).map(f => f.url), 'films fetched before the visitor has scrolled').toEqual([]);

    const total = fetched.reduce((sum, f) => sum + f.bytes, 0);
    console.log(`${path} ${Math.round(total / KB)} KB of ${limits.firstScreen / KB}`);
    // Read by .github/varsel.ts from the results file
    if (total > limits.firstScreen) test.info().annotations.push({ type: 'tung', description: path });
    expect(total, `too heavy. Biggest files: ${fetched.sort((a, b) => b.bytes - a.bytes).slice(0, 5).map(f => `${f.url.split('/').pop()} ${Math.round(f.bytes / KB)} KB`).join(', ')}`)
      .toBeLessThanOrEqual(most);
  });
}

test('no file is too big', () => {
  const size = (file: string) => statSync(join(dist, file)).size;
  const all = globSync('**/*', { cwd: dist, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(dist.length + 1));
  const tooBig = all.flatMap(file => {
    const limit = Math.min(limits.anyFile, ...Object.entries(films).filter(([end]) => file.endsWith(end)).map(([, max]) => max));
    return size(file) > limit ? `${file}: ${(size(file) / MB).toFixed(2)} MB, limit ${limit / MB} MB` : [];
  });
  expect(tooBig).toEqual([]);
  expect(all.length, 'the check found the files at all').toBeGreaterThan(100);
});
