// Accessibility: every page is scanned with axe (the standard test tool) against WCAG 2.2 level AA, the level Norwegian law
// asks of public websites, at phone and desktop size, and on phones once more with the menu open.
// A scan finds roughly a third of all barriers (missing labels, weak contrast, wrong structure). It does not replace
// trying the site with a keyboard and a screen reader.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pages } from './pages';

const sizes = { phone: { width: 360, height: 780 }, desktop: { width: 1280, height: 800 } };
const scan = async (page: import('@playwright/test').Page) => {
  // The course page's parts are drawn only when a visitor scrolls near them (content-visibility in Section.astro, so their fonts wait).
  // The scan doesn't scroll, and on a part not drawn yet it reads black text on black: it would report every part below the screen
  // as weak contrast. So every part is drawn first, as a visitor sees it on reaching it, and the scan waits two frames for that.
  await page.evaluate(() => {
    for (const part of document.querySelectorAll<HTMLElement>('.s')) part.style.contentVisibility = 'visible';
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  // One line per problem: what is wrong, and where
  return violations.flatMap(v => v.nodes.map(n => `${v.id}: ${v.help} → ${n.target.join(' ')}`)).filter(line => !accepted.test(line));
};
// Accepted, with the reason: the logo is written "FilmLabUng" without a space but named "FilmLab Ung, til forsiden" for screen readers.
// The scan compares letter by letter and calls that a mismatch; a person reads the logo as the two words the name starts with.
const accepted = /^label-content-name-mismatch: .*\.logo\[/;
for (const path of pages) for (const [name, size] of Object.entries(sizes)) {
  test(`${path} on a ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto(path);
    expect(await scan(page)).toEqual([]);
    if (name === 'phone') {
      await page.getByRole('button', { name: 'Meny' }).click();
      await page.locator('#meny').evaluate(menu => Promise.all(menu.getAnimations().map(a => a.finished)));   // let it fade in first: half-shown text reads as weak contrast
      expect(await scan(page), 'with the menu open').toEqual([]);
    }
    // The course page's parts wait, invisible, until they are scrolled to (src/components/course/parts/Section.astro), and the scan
    // doesn't scroll, so it would pass over them. With "less motion" nothing waits: a page with parts is scanned once more that way.
    if (await page.locator('[data-in]').count()) {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.reload();
      expect(await scan(page), 'every part in its final state (as with less motion)').toEqual([]);
    }
  });
}
