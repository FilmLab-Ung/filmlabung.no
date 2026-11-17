// Links: every link, picture, film and file a page points to on our own site exists in the built site,
// and a link to a spot on a page ("/#kurs") finds that spot. Links to other sites (Instagram, the map …) are
// not followed: they fail for reasons that are not ours, and would make this check cry wolf.
// Nor are the whole films (/film/…): they are kept in R2 storage, not in the built site (worker.ts). README, "Adding a film".
import { test, expect } from '@playwright/test';
import site from '../astro.config.mjs';
import { pages, isBuilt } from './pages';

test('every link on our own site leads somewhere', async ({ page, baseURL }) => {
  const ours = [new URL(baseURL!).origin, new URL(site.site!).origin];   // the test server, and the address written into share cards
  const links = new Map<string, string>();   // where a link leads → the first page it was found on

  for (const from of pages) {
    await page.goto(from);
    // Everything in the page that holds an address, read after the page's scripts have run (Kalender draws its rows in the browser)
    const found = await page.evaluate(() => [...document.querySelectorAll('[href], [src], [srcset], [poster], meta[property="og:image"]')]
      .flatMap(el => [el.getAttribute('href'), el.getAttribute('src'), el.getAttribute('poster'), el.getAttribute('content'),
        ...(el.getAttribute('srcset') ?? '').split(',').map(part => part.trim().split(/\s+/)[0])])
      .filter(Boolean) as string[]);
    for (const address of found) {
      const to = new URL(address, page.url());
      if (ours.includes(to.origin) && !to.pathname.startsWith('/film/') && !links.has(to.pathname + to.hash)) links.set(to.pathname + to.hash, from);
    }
  }

  const broken: string[] = [];
  for (const [to, from] of links) {
    const [path, spot] = to.split('#');
    if (path !== from && !isBuilt(path)) broken.push(`on ${from}: ${path} is not in the built site`);
    else if (spot) {
      // Follow the link as a visitor's browser would: some spots only exist once the page's script has run (a day in a later month of Kalender)
      await page.goto('about:blank'); await page.goto(to);
      if (!await page.locator(`[id="${decodeURIComponent(spot)}"]`).count()) broken.push(`on ${from}: ${path} has no spot called #${spot}`);
    }
  }
  expect(broken, 'broken links').toEqual([]);
  expect(links.size, 'the check found the links at all').toBeGreaterThan(50);
});
