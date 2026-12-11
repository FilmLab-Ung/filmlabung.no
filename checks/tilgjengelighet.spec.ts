// Accessibility: every page is scanned with axe (the standard test tool) against WCAG 2.2 level AA, the level Norwegian law
// asks of public websites, at phone and desktop size, and on phones once more with the menu open.
// Also Klipperommet, the editor, on the test copy that has it switched on.
// A scan finds roughly a third of all barriers (missing labels, weak contrast, wrong structure). It does not replace
// trying the site with a keyboard and a screen reader.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { pages, PRACTICE, practised } from './pages';

const sizes = { phone: { width: 360, height: 780 }, desktop: { width: 1280, height: 800 } };
const scan = async (page: import('@playwright/test').Page) => {
  // The course page's parts are drawn only when a visitor scrolls near them (content-visibility in Section.astro, so their fonts wait).
  // The scan doesn't scroll, and on a part not drawn yet it reads black text on black: it would report every part below the screen
  // as weak contrast. So every part is drawn first, as a visitor sees it on reaching it, and the scan waits two frames for that.
  // Also in a frame: Klipperommet shows the page in one. The catalogue page's folds are opened (Fold.astro), as an editor opens them.
  for (const frame of page.frames()) await frame.evaluate(() => {
    for (const fold of document.querySelectorAll<HTMLDetailsElement>('details.fold')) fold.open = true;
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
// 90 s, not Playwright's 30: a page is scanned up to three times, and the catalogue page holds some 3,000 elements (28.9 s alone on a
// slowed Mac, 2026-12-06). A scan that stops on time alone would stop a save on GitHub the same way. A real problem still fails at once.
const LONG = 90_000;
for (const path of pages) for (const [name, size] of Object.entries(sizes)) {
  test(`${path} on a ${name}`, async ({ page }) => {
    test.setTimeout(LONG);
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

// Klipperommet (README, "Klipperommet"): its own tool layer, the marks it puts on the page in its frame, and its panel, open on a part,
// on the whole page, on the list of parts, the gallery and a template tried; the warning about a draft from before the page was
// last saved; the page with its marks hidden, the guide and the welcome (module E7b), and the overview; its earlier versions, listed
// and one looked at (their list played, as in checks/rommet.spec.ts). On the test copy as on the Mac, "local" (playwright.config.ts). With "less motion", so nothing on the page waits
// half-shown; the page itself is scanned above, as its hidden page. The room is handed the practice pages (checks/pages.ts), as in
// checks/rommet.spec.ts, so a real edit to the course page never changes what is scanned here.
const course = JSON.parse(readFileSync(PRACTICE.kurset, 'utf8'));
course.sections[1].show = 'Skjult';
for (const [name, size] of Object.entries(sizes)) {
  test(`Klipperommet on a ${name}`, async ({ page }) => {
    test.setTimeout(LONG);   // seventeen scans (27 s alone on a slowed Mac, 2026-12-07)
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // A draft kept in the browser from an older version of the page, with a part hidden: the warning, and the hidden part's band
    await page.addInitScript(text => localStorage.setItem('klipperommet:kurset', JSON.stringify({ base: 'eldre', text })), JSON.stringify(course, null, 2) + '\n');
    await page.route('http://localhost:4398/klipperommet/', route => practised(route));
    const text = readFileSync(PRACTICE.kurset, 'utf8'), saved = (n: number, tid: string, more = {}) => ({ commit: String(n).repeat(40), tid, av: 'Bilge',
      sa: 'Lagret', hvor: 'Klipperommet', utkast: false, tekst: text, ...more });
    await page.route(url => url.pathname === '/klipperommet/versjoner', route => route.fulfill({ json: { versjoner: [saved(2, '2027-01-09T13:03:00Z',
      { sa: 'Lagret som utkast', utkast: true }), saved(1, '2026-12-05T17:16:00Z')], forrige: text, eldre: 'c1' } }));
    await page.goto('http://localhost:4398/klipperommet/');
    const settled = () => expect(page.locator('#siden')).toHaveAttribute('aria-busy', 'false');
    await settled();
    await expect(page.locator('#varsel')).toBeVisible();
    await expect(page.frameLocator('#siden').locator('.km-skjult')).toHaveCount(1);
    expect(await scan(page)).toEqual([]);
    await page.locator('#lagre').click();   // this copy saves nothing, and says so under the bar
    await expect(page.locator('#lagring')).not.toBeEmpty();
    expect(await scan(page), 'a save refused').toEqual([]);
    await page.frameLocator('#siden').locator('.km-merke').first().click();
    await expect(page.locator('#panel')).toBeVisible();
    expect(await scan(page), "a part's fields open").toEqual([]);
    await page.locator('#hele').click();
    await expect(page.locator('#panel-title')).toHaveText('Hele siden');
    expect(await scan(page), 'the whole page\'s fields open').toEqual([]);
    await page.locator('#delene').click();
    await expect(page.locator('#panel-title')).toHaveText('Delene på siden');
    expect(await scan(page), 'the list of parts open').toEqual([]);
    await page.locator('#panel [data-view="add"]').click();
    expect(await scan(page), 'the gallery open').toEqual([]);
    await page.locator('#panel [data-view="parts"]').click();
    await page.locator('#panel [data-view="maler"]').click();
    await page.locator('#panel [data-mal]').first().click();
    await settled();
    expect(await scan(page), 'a template tried').toEqual([]);
    await page.locator('#versjoner').click();
    await expect(page.locator('#panel .ver')).toHaveCount(2);
    expect(await scan(page), 'the earlier versions listed').toEqual([]);
    await page.locator('#panel .ver').first().click();
    await settled();
    expect(await scan(page), 'an earlier version looked at').toEqual([]);
    await page.locator('#merkene').click();
    expect(await scan(page), 'the marks hidden').toEqual([]);
    await page.locator('#hjelp').click();
    await expect(page.locator('#panel-title')).toHaveText('Slik bruker du Klipperommet');
    expect(await scan(page), 'the guide open').toEqual([]);
    await page.locator('#panel [data-velkommen]').click();
    await expect(page.locator('#velkommen')).toBeVisible();
    expect(await scan(page), 'the welcome open').toEqual([]);
    await page.keyboard.press('Escape');
    await page.locator('#ikke-ute').evaluate((el: HTMLDialogElement) => el.showModal());
    expect(await scan(page), 'the message that a save was stopped').toEqual([]);
    await page.keyboard.press('Escape');
    await page.locator('#oversikt').click();
    await expect(page.locator('#ov iframe')).toHaveCount(1);
    expect(await scan(page), 'the overview open').toEqual([]);
    await page.keyboard.press('Escape');
    // Om oss, its lists and a person open, the face in the portrait to place (src/components/klipperommet/photos.ts)
    await page.locator('#side').selectOption('om-oss');
    await settled();
    await page.locator('#hele').click();
    await page.locator('#panel details[data-at="team.0"] > summary > .t').click();
    await page.locator('#panel .tall > summary').first().click();
    expect(await scan(page), 'a person on Om oss open').toEqual([]);
    // Kalender, an event open
    await page.locator('#side').selectOption('kalender');
    await settled();
    await page.locator('#hele').click();
    await page.locator('#panel details[data-at="events.1"] > summary > .t').click();
    expect(await scan(page), 'an event open').toEqual([]);
    // Forsiden, a film open
    await page.locator('#side').selectOption('forsiden');
    await settled();
    await page.locator('#hele').click();
    await page.locator('#panel details[data-at="films.1"] > summary > .t').click();
    expect(await scan(page), 'a film open').toEqual([]);
    // Kontakt, the social media open
    await page.locator('#side').selectOption('kontakt');
    await settled();
    await page.locator('#hele').click();
    await page.locator('#panel details[data-at="social.0"] > summary > .t').click();
    expect(await scan(page), 'the contact details open').toEqual([]);
    // The supporters' logos, one open, and the logos to pick from
    await page.locator('#side').selectOption('stotte');
    await settled();
    await page.locator('#hele').click();
    await page.locator('#panel details[data-at="supporters.1"] > summary > .t').click();
    expect(await scan(page), 'a supporter open').toEqual([]);
    await page.locator('#panel [data-velg="supporters.1.logo"]').click();
    await expect(page.locator('#bilder')).toBeVisible();
    expect(await scan(page), 'the logos to pick from').toEqual([]);
    await page.keyboard.press('Escape');
  });
}
