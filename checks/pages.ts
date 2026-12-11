// What the checks share: the list of pages, found in the built site (dist/client/), so a new page is checked without being added anywhere;
// and the practice pages the checks of Klipperommet's room work on.
import { globSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import type { Route } from '@playwright/test';

// The files Cloudflare serves as they are: every page and photo. Beside it, dist/server/ holds the server code (worker/index.ts, with
// what Astro needs to draw Klipperommet's pages on request).
export const dist = 'dist/client';

// Every built page as its address: "index.html" → "/", "om-oss/index.html" → "/om-oss/".
// The "not found" page is what any unknown address shows, so it is checked at one.
export const pages = globSync('**/*.html', { cwd: dist }).map(file => file === '404.html' ? '/finnes-ikke/' : '/' + file.replace(/index\.html$/, '')).sort();

// Does this address lead to a file in the built site? A folder's address must end in "/", as the site's own links do.
export const isBuilt = (path: string) => statSync(join(dist, decodeURIComponent(path).replace(/\/$/, '/index.html')), { throwIfNoEntry: false })?.isFile() ?? false;

if (!pages.length) throw new Error(`No pages in ${dist}/. Build the site first: npm run build`);

// The practice pages (2026-12-05): the course page, the page between courses, Om oss, the supporters, the calendar, the contact details and Hjem as the checks use them, kept apart from the live
// content files (src/data/kurs.json, mellom-kursene.json, om-oss.json, stotte.json, aktiviteter.json, site.json, hjem.json). Those change with every real edit, from the room and the forms, as do the
// switch for /kurs/ (kurssiden.json) and a draft saved (src/data/utkast/). Checks that change, count, move or name parts work on these,
// so no real edit ever stops a save. The live files are checked for what they are: that they keep to their forms
// (src/lib/regler.test.ts, which holds these to the form too), and as the pages built from them (links, accessibility, weight, and each
// drawing matching its hidden page, checks/klipperommet.spec.ts).
export const PRACTICE = { kurset: 'checks/ovingssider/kurs.json', 'mellom-kursene': 'checks/ovingssider/mellom-kursene.json', 'om-oss': 'checks/ovingssider/om-oss.json',
  stotte: 'checks/ovingssider/stotte.json', kalender: 'checks/ovingssider/aktiviteter.json', kontakt: 'checks/ovingssider/site.json', forsiden: 'checks/ovingssider/hjem.json' } as const;

// Git's own id for a file's text: the version the room gives a page, as GitHub does
export const blob = (text: string) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0`).update(text).digest('hex');

// The room (/klipperommet/) as the checks open it: handed the practice pages, as the copy on the Mac hands the files it was built from,
// each with no draft of its own, neither course page shown on /kurs/ (the others are always shown), the course page first; then whatever a check changes on top
// (checks/rommet.spec.ts, given). The server's own hand-over of the live files: checked once there, by git's id for the file.
export async function practised<T>(route: Route, change: (d: T) => void = () => {}) {
  const html = await (await route.fetch()).text();
  await route.fulfill({ contentType: 'text/html', body: html
    .replace(/(<select id="side"[^>]*>)(.*?)(<\/select>)/s, (_, a, options, b) => a + options.replace(/ selected(="[^"]*")?/g, '').replace('value="kurset"', 'value="kurset" selected') + b)
    .replace(/(<script type="application\/json" id="sidene">)(.*?)(<\/script>)/s, (_, a, data, b) => {
      const d = JSON.parse(data);
      d.start = 'kurset';
      for (const s of d.sides) {
        const text = readFileSync(PRACTICE[s.side as keyof typeof PRACTICE], 'utf8');
        Object.assign(s, { text, version: blob(text), shown: s.address !== '/kurs/', utkast: null });
      }
      change(d);
      return a + JSON.stringify(d).replaceAll('<', '\\u003c') + b;
    }) });
}
