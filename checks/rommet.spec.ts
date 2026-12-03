// Klipperommet's room (README, "Klipperommet"): /klipperommet/, the course page in a frame with a panel made from the editing tool's
// form. On the test copy that has the switch on (playwright.config.ts). The promises checked here:
// - a page loaded and handed back with no changes is its content file byte for byte, and one change changes only that line;
// - the panel is the form: every field, in the form's words and order, with its choices, and what the form would refuse is said;
// - a change swaps only the part it is in: every other part stays the very same element, and a film playing in one plays on;
// - nothing is drawn while she types, and never more than one drawing at a time.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { form, choices, type Config, type Field, type Path } from '../src/lib/regler';

const ROOM = 'http://localhost:4398/klipperommet/';
const FILES = { kurset: 'src/data/kurs.json', 'mellom-kursene': 'src/data/mellom-kursene.json' };
const config: Config = parse(readFileSync('.pages.yml', 'utf8'));

test.use({ viewport: { width: 1280, height: 800 } });

// The room, open on a page, the page drawn
async function open(page: Page, side: keyof typeof FILES = 'kurset') {
  await page.goto(ROOM);
  await settled(page);
  if (side !== 'kurset') {
    await page.locator('#side label', { hasText: 'Mellom kursene' }).click();
    await settled(page);
  }
}
const settled = (page: Page) => expect(page.locator('#siden')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 });
const frame = async (page: Page) => (await page.locator('#siden').elementHandle())!.contentFrame().then(f => f!);
// A part's fields, opened by its mark on the page
const part = async (page: Page, n: number) => {
  await page.frameLocator('#siden').locator(`.km-merke[data-n="${n}"]`).click();
  await expect(page.locator('#panel-title')).toContainText(`${n} ·`);
};
const field = (page: Page, path: Path) => page.locator(`#panel [data-path="${path.join('.')}"]`);

test('a page loaded and handed back unchanged is its content file, byte for byte; a change changes only its own line', async ({ page }) => {
  const sent: Buffer[] = [];
  page.on('request', r => { if (r.method() === 'POST' && r.url().startsWith(ROOM)) sent.push(r.postDataBuffer()!); });
  await open(page);
  expect(sent.at(-1)!.equals(readFileSync(FILES.kurset)), 'Kurset, as loaded').toBe(true);
  await open(page, 'mellom-kursene');
  const file = readFileSync(FILES['mellom-kursene']);
  expect(sent.at(-1)!.equals(file), 'Mellom kursene, as loaded').toBe(true);

  await part(page, 1);
  const title = field(page, ['sections', 0, 'title']), was = await title.inputValue();
  await title.fill('Lær å lage film');
  await settled(page);
  const [before, after] = [file, sent.at(-1)!].map(b => b.toString('utf8').split('\n'));
  expect(after.length).toBe(before.length);
  expect(after.filter((line, i) => line !== before[i])).toEqual(['      "title": "Lær å lage film",']);
  await title.fill(was);
  await settled(page);
  expect(sent.at(-1)!.equals(file), 'changed back').toBe(true);
});

test('a change swaps only its own part: the other parts stay the very same elements', async ({ page }) => {
  await open(page);
  const f = await frame(page);
  const tag = () => f.evaluate(() => { let i = 0; for (const el of document.querySelectorAll<HTMLElement & { kept?: number }>('main > *, .course > *')) el.kept = ++i; });
  const kept = () => f.evaluate(() => [...document.querySelectorAll<HTMLElement & { kept?: number }>('main > *, .course > *')].map(el => [el.kept ?? 0, el.querySelector(':scope > .km-merke')?.getAttribute('data-n') ?? '']));
  await tag();
  const before = await kept();
  await part(page, 4);
  await field(page, ['sections', 3, 'title']).fill('Bli med\npå kurs');
  await settled(page);
  const after = await kept();
  expect(after.length).toBe(before.length);
  // Only the fourth part is a new element (its mark: 4); everything else is what it was
  expect(after.filter(([was]) => !was)).toEqual([[0, '4']]);
  expect(after.filter(([was]) => was).map(([was]) => was)).toEqual(before.filter(([, n]) => n !== '4').map(([was]) => was));
  await expect(page.frameLocator('#siden').locator('.course > .s').nth(3).locator('h2')).toHaveText('Bli med på kurs');

  // The whole page's colour changes in place: no part is swapped for it
  await tag();
  await page.locator('#hele').click();
  await page.locator('#panel .chip', { hasText: 'Isblå' }).click();
  await settled(page);
  expect((await kept()).every(([was]) => was)).toBe(true);
  expect(await f.evaluate(() => document.querySelector<HTMLElement>('.course')!.style.getPropertyValue('--accent'))).toBe('#8CCBFF');
});

test('a film playing in one part plays on while another changes', async ({ page }) => {
  await open(page, 'mellom-kursene');
  const f = await frame(page);
  const film = () => f.evaluate(() => {
    const v = document.querySelector<HTMLVideoElement & { kept?: boolean }>('part-door-video video')!;
    return { kept: !!v.kept, playing: !v.paused, at: v.currentTime };
  });
  await f.evaluate(async () => {
    const v = document.querySelector<HTMLVideoElement & { kept?: boolean }>('part-door-video video')!;
    v.kept = true;
    v.muted = true;
    await v.play();
  });
  await expect.poll(async () => (await film()).at).toBeGreaterThan(.5);
  const then = await film();
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film\nsammen med andre');
  await settled(page);
  await expect(page.frameLocator('#siden').locator('.course > .s').first().locator('h2')).toContainText('sammen med andre');
  const now = await film();
  expect(now.kept, 'the same film element').toBe(true);
  expect(now.playing, 'still playing').toBe(true);
  expect(now.at, 'not started again').toBeGreaterThan(then.at);
});

test('nothing is drawn while she types, and never more than one drawing at a time', async ({ page }) => {
  await open(page);
  await part(page, 1);
  const title = field(page, ['sections', 0, 'title']);
  await title.fill('');
  await settled(page);
  let asked = 0, atOnce = 0, most = 0;
  await page.route(`${ROOM}kurset/`, async route => {
    asked++; most = Math.max(most, ++atOnce);
    await new Promise(r => setTimeout(r, 1500));   // a slow answer
    await route.continue();
    atOnce--;
  });
  await title.pressSequentially('Hei på deg', { delay: 60 });   // quicker than the pause between keys
  await expect.poll(() => asked).toBe(1);
  await title.pressSequentially(' og deg', { delay: 60 });       // while the first is on its way
  await page.waitForTimeout(800);
  expect(asked, 'the second waits for the first').toBe(1);
  await settled(page);
  expect(asked, 'then the newest, once').toBe(2);
  expect(most).toBe(1);
  await expect(page.frameLocator('#siden').locator('.course > .s').first().locator('h2')).toHaveText('Hei på deg og deg');
});

// What the panel should show for a field, as the form has it; and what it does show, read off the panel
type Seen = { path: string; type: string; label: string; help: string; choices?: string[] };
function expected(f: Field, path: Path, value: unknown): Seen[] {
  const here = { path: path.join('.'), label: f.label ?? '', help: f.description ?? '' };
  if (f.list) return [{ ...here, type: 'group' }, ...(Array.isArray(value) ? value : []).flatMap((v, i) => expected({ ...f, list: false }, [...path, i], v))];
  if (f.type === 'object') {
    const inside = f.fields!.flatMap(x => expected(x, [...path, x.name!], (value as Record<string, unknown> | undefined)?.[x.name!]));
    return typeof path.at(-1) === 'number' ? inside : [{ ...here, type: 'group' }, ...inside];   // a list's item has no name of its own
  }
  const type = ({ select: 'radio', boolean: 'checkbox', image: 'photo', text: 'textarea' } as Record<string, string>)[f.type!] ?? f.type!;
  return [{ ...here, type: type === 'string' ? 'text' : type, ...(f.type === 'select' ? { choices: choices(f).map(c => `${c.value}: ${c.label}`) } : {}) }];
}
const shown = (page: Page) => page.locator('#panel').evaluate(panel => {
  const text = (el?: Element | null) => el?.textContent?.trim() ?? '';
  const help = (path: string) => text(document.getElementById(`f-${path.replaceAll('.', '-')}-h`));
  const seen: Seen[] = [];
  for (const el of panel.querySelectorAll<HTMLInputElement>('[data-path], [data-photo], fieldset.grp')) {
    const path = el.dataset.path ?? el.dataset.photo ?? el.dataset.at!;
    if (el.matches('fieldset')) seen.push({ path, type: 'group', label: text(el.querySelector(':scope > legend')), help: help(path) });
    else if (el.dataset.photo) seen.push({ path, type: 'photo', label: text(el.parentElement!.querySelector('.lbl')), help: help(path) });
    else if (el.type === 'radio') {
      if (seen.at(-1)?.path === path) continue;
      const set = el.closest('fieldset')!;
      seen.push({ path, type: 'radio', label: text(set.querySelector(':scope > legend')), help: help(path),
        choices: [...set.querySelectorAll('input')].map(i => `${i.value}: ${text(i.parentElement)}`) });
    } else seen.push({ path, type: el.localName === 'textarea' ? 'textarea' : el.type,
      label: text(el.type === 'checkbox' ? el.closest('label') : panel.querySelector(`label[for="${el.id}"]`)), help: help(path) });
  }
  return seen;
});

test('the panel is the form: every field, in its words and order, with its choices; and what the form refuses is said', async ({ page }) => {
  test.setTimeout(90_000);
  // A course page with one part of every kind (the first of each in the catalogue), given to the room as if it were the saved file
  const kurs = form(config, 'kurs'), file = JSON.parse(readFileSync(FILES.kurset, 'utf8'));
  const every = (JSON.parse(readFileSync('src/data/katalog.json', 'utf8')).sections as { _block: string }[])
    .filter((p, i, all) => all.findIndex(q => q._block === p._block) === i);
  const parts = kurs.fields!.find(f => f.name === 'sections')!.blocks!;
  expect(every.map(p => p._block).sort()).toEqual(parts.map(b => b.name).sort());
  const draft = { ...file, sections: every };
  await page.route(ROOM, async route => {
    const html = await (await route.fetch()).text();
    await route.fulfill({ contentType: 'text/html', body: html.replace(/(<script type="application\/json" id="sidene">)(.*?)(<\/script>)/s, (_, a, data, b) => {
      const d = JSON.parse(data);
      d.sides[0].text = JSON.stringify(draft, null, 2) + '\n';
      return a + JSON.stringify(d).replaceAll('<', '\\u003c') + b;
    }) });
  });
  await open(page);

  // Each part's fields: the form's, but "Vis på siden" (module E4)
  const marks = await page.frameLocator('#siden').locator('.km-merke').evaluateAll(tabs => tabs.map(t => Number((t as HTMLElement).dataset.n)));
  expect(marks).toEqual(every.map((_, i) => i + 1));
  for (const [i, p] of every.entries()) {
    await part(page, i + 1);
    const block = parts.find(b => b.name === p._block)!;
    const want = block.fields!.filter(f => f.name !== 'show').flatMap(f => expected(f, ['sections', i, f.name!], (p as Record<string, unknown>)[f.name!]));
    expect(await shown(page), `part ${i + 1}, ${block.label}`).toEqual(want);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 'the room itself never scrolls').toBe(0);
  }
  // The whole page's: the course's facts, its top, its look
  await page.locator('#hele').click();
  expect(await shown(page), 'Hele siden').toEqual(kurs.fields!.filter(f => f.name !== 'sections').flatMap(f => expected(f, [f.name!], file[f.name!])));

  // What the form would refuse, said at the field as she types, by the form's own rules: a name too long, an empty required field,
  // a number out of bounds; and as many items in a list as the form allows, and no fewer
  const name = field(page, ['course', 'name']), message = (path: Path) => page.locator(`#panel [data-msg="${path.join('.')}"]`);
  await name.fill('Et navn som er for langt');
  await expect(message(['course', 'name'])).toHaveText('Høyst 22 tegn (nå 24).');
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await name.fill('');
  await expect(message(['course', 'name'])).toHaveText('Må fylles ut.');
  await name.fill('Vinterkurs 2027');
  await expect(message(['course', 'name'])).toHaveText('');
  await expect(name).not.toHaveAttribute('aria-invalid');
  await field(page, ['course', 'seats']).fill('500');
  await expect(message(['course', 'seats'])).toHaveText('Fra 1 til 200.');
  const add = page.locator('#panel [data-add="top.poster.credits"]');
  for (let n = file.top.poster.credits.length; n < 8; n++) await add.click();
  await expect(add).toBeDisabled();   // Rollelista: at most 8
  await part(page, every.findIndex(p => p._block === 'faq') + 1);
  const faq = every.findIndex(p => p._block === 'faq'), questions = (every[faq] as { items: unknown[] }).items.length;
  for (let n = questions; n > 1; n--) {
    await page.locator(`#panel details[data-at="sections.${faq}.items.0"] > summary`).click();   // folded, as in the form
    await page.locator(`#panel [data-remove="sections.${faq}.items.0"]`).click();
  }
  await expect(page.locator(`#panel [data-remove="sections.${faq}.items.0"]`)).toBeDisabled();   // Spørsmålene: at least 1
});
