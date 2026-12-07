// The frame around every page (Base.astro, Header.astro): the fade when changing page, and the row of our pages elsewhere at the
// bottom of the phone menu.
import { test, expect, type Page } from '@playwright/test';

// How the last page change went, as the new page saw it: "faded", "none" (no fade asked for) or why it was cancelled
const watchFade = (page: Page) => page.addInitScript(() => addEventListener('pagereveal', e => {
  const fade = (e as Event & { viewTransition?: ViewTransition | null }).viewTransition, w = window as Window & { fade?: string };
  w.fade = fade ? 'starting' : 'none';
  fade?.ready.then(() => { w.fade = 'faded'; }, (err: Error) => { w.fade = err.message; });
}));
const fade = (page: Page) => page.evaluate(() => (window as Window & { fade?: string }).fade);

// Changing page fades, also to a page whose script measures the page as soon as it runs (Hjem's films, Kalender). Chrome cancels the
// fade if the new page's look is worked out once without the fade's switch, which such a script does when the stylesheet has not
// arrived yet; so the switch is in each page's head (Base.astro, 2026-12-07). Here every stylesheet comes a little late, as on a
// slow network, which made those pages just appear every time.
test('changing page fades, also to a page whose script measures it at once', async ({ page }) => {
  await watchFade(page);
  await page.route(/\.css$/, async route => { await new Promise(done => setTimeout(done, 300)); await route.continue(); });
  await page.goto('/om-oss/');
  for (const [to, link] of [['/kalender/', page.locator('#meny a[href="/kalender/"]')], ['/', page.locator('header.bar .logo')],
    ['/om-oss/', page.locator('#meny a[href="/om-oss/"]')]] as const) {
    await link.click();
    await expect(page).toHaveURL(to);
    await expect.poll(() => fade(page), `arriving at ${to}`).toBe('faded');
  }
});

// The phone menu ends with the same links as the footer's row of rings, at the bottom of the panel; the desktop header has none
test("the phone menu ends with the footer's links to our pages elsewhere", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/');
  const hrefs = (where: string) => page.locator(`${where} .social a`).evaluateAll(links => links.map(a => a.getAttribute('href')));
  await page.getByRole('button', { name: 'Meny' }).click();
  expect(await hrefs('#meny')).toEqual(await hrefs('footer'));
  if (await page.locator('#meny .social a').count()) {
    const [row, panel] = await Promise.all(['#meny .social', '#meny'].map(s => page.locator(s).evaluate(el => el.getBoundingClientRect().bottom)));
    expect(panel - row, 'room under the row').toBeLessThan(60);
    await expect(page.locator('#meny .social a').first()).toBeVisible();
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('#meny .social')).toBeHidden();
});
