// Klipperommet's room (README, "Klipperommet"): /klipperommet/, the course page in a frame with a panel made from the editing tool's
// form. On the test copy that has the switch on (playwright.config.ts). The promises checked here:
// - a page loaded and handed back with no changes is its content file byte for byte, and one change changes only that line;
// - the panel is the form: every field, in the form's words and order, with its choices, and what the form would refuse is said;
// - a change swaps only the part it is in: every other part stays the very same element, and a film playing in one plays on;
// - nothing is drawn while she types, and never more than one drawing at a time;
// - the parts (module E4): added, hidden, moved, removed, a template tried and taken, with Angre and Gjør om, the draft kept in the
//   browser and the warning when the page was saved elsewhere since; and the file is the file again once nothing is left changed;
// - one part at a time: a change draws only the parts it reaches, and the page put together from the parts kept is the page drawn
//   whole, runs on its own in a new frame, and is asked for again if Cloudflare turns it away;
// - Lagre (module E5): the draft goes with the version it began from; saved, it is forgotten, and the status line follows the checks;
//   what the form refuses is said and nothing sent; saved elsewhere since, she chooses at the warning. GitHub is played by the checks
//   here (this copy saves nothing); the server's side is in src/lib/lagring.test.ts and github.test.ts.
// - photos (module E6): picked from the site's own, in small copies, and drawn; the focus point tapped on the photo, the numbers, the
//   crops and the page following; an upload made anew here (a JPG, at most 2400 pixels, upright, nothing else from the phone), waiting
//   until the site has it, and said when it is ready or stopped. GitHub's side is played here too; the server's is in
//   src/lib/opplasting.test.ts and github.test.ts.
import { test, expect, type Page, type Request } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { parse } from 'yaml';
import { form, choices, type Config, type Field, type Path } from '../src/lib/regler';
import sharp from 'sharp';
import { dist } from './pages';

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
// The room's page told something else, as the server would tell it on filmlabung.no: that it saves, that /kurs/ shows the course, or
// that the course page's file was saved another way (its text, and its version: git's id for it)
type Data = { saving: boolean; sides: { text: string; version: string; shown: boolean }[] };
const given = (page: Page, change: (d: Data) => void) => page.route(ROOM, async route => {
  const html = await (await route.fetch()).text();
  await route.fulfill({ contentType: 'text/html', body: html.replace(/(<script type="application\/json" id="sidene">)(.*?)(<\/script>)/s, (_, a, data, b) => {
    const d = JSON.parse(data);
    change(d);
    return a + JSON.stringify(d).replaceAll('<', '\\u003c') + b;
  }) });
});
const saved = (page: Page, text: string) => given(page, d => Object.assign(d.sides[0], { text, version: blob(text) }));
// A drawing asked for: a POST to /klipperommet/<page>/ (Lagre's address has no slash at the end)
const drawing = (r: Request) => r.method() === 'POST' && r.url().startsWith(ROOM) && r.url().endsWith('/');
const blob = (text: string) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0`).update(text).digest('hex');

test('a page loaded and handed back unchanged is its content file, byte for byte; a change changes only its own line', async ({ page }) => {
  const sent: Buffer[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postDataBuffer()!); });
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
    else if (el.dataset.photo) seen.push({ path, type: 'photo', label: text(el.closest('.fld')!.querySelector('.lbl')), help: help(path) });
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
  await saved(page, JSON.stringify({ ...file, sections: every }, null, 2) + '\n');
  await open(page);

  // Each part's fields: the form's
  const marks = await page.frameLocator('#siden').locator('.km-merke').evaluateAll(tabs => tabs.map(t => Number((t as HTMLElement).dataset.n)));
  expect(marks).toEqual(every.map((_, i) => i + 1));
  for (const [i, p] of every.entries()) {
    await part(page, i + 1);
    const block = parts.find(b => b.name === p._block)!;
    const want = block.fields!.flatMap(f => expected(f, ['sections', i, f.name!], (p as Record<string, unknown>)[f.name!]));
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

// Module E4, the parts in the room: added from the gallery, hidden and shown, moved (dragged, or with the keyboard), removed, a
// template tried and taken; Angre and Gjør om through all of it; the draft kept in the browser, and the warning when the page was
// saved elsewhere since. Through all of it the file handed back is the content file, byte for byte, once nothing is left changed.
const KURS = readFileSync(FILES.kurset, 'utf8');
type Part = { _block: string; show?: string; look?: string; title?: string };
const parts = (text: string) => JSON.parse(text).sections as Part[];
// Every draft the room hands back for drawing, as text
const posted = (page: Page) => {
  const sent: string[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postData()!); });
  return sent;
};
const press = async (page: Page, name: string) => { await page.locator(name).click(); await settled(page); };
const marks = (page: Page) => page.frameLocator('#siden').locator('.km-merke').evaluateAll(tabs => tabs.map(t => (t as HTMLElement).dataset.n));
const blocks = form(config, 'kurs').fields!.find(f => f.name === 'sections')!.blocks!;

test('a part is added from the gallery, in its look, at the end; Angre gives back the file as it was, and Gjør om the part', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await page.locator('#delene').click();
  await page.locator('#panel [data-view="add"]').click();
  // The gallery is the form's: every kind in its words, each with its looks
  expect(await page.locator('#panel .kind h3').allTextContents()).toEqual(blocks.map(b => b.label));
  expect(await page.locator('#panel [data-ny]').evaluateAll(bs => bs.map(b => `${(b as HTMLElement).dataset.ny}: ${b.firstChild!.textContent}`))).toEqual(blocks.flatMap(b => {
    const look = b.fields!.find(f => f.name === 'look');
    return look ? choices(look).map(c => `${b.name} ${c.value}: ${c.label}`) : [`${b.name} : Legg til`];
  }));
  await page.locator('#panel [data-ny="title spray"]').click();
  await settled(page);
  const n = parts(KURS).length + 1, added = parts(sent.at(-1)!).at(-1)!;
  expect(parts(sent.at(-1)!).length).toBe(n);
  expect(Object.keys(added)[0]).toBe('_block');
  expect(added).toMatchObject({ _block: 'title', show: 'Vises', look: 'spray' });
  await expect(page.locator('#panel-title')).toHaveText(`${n} · Tittelkort`);
  expect(await marks(page)).toEqual(Array.from({ length: n }, (_, i) => String(i + 1)));

  await press(page, '#angre');
  expect(sent.at(-1), 'added, then Angre: the file as it was').toBe(KURS);
  await expect(page.locator('#panel-title')).toHaveText('Legg til en del');
  await press(page, '#gjor-om');
  expect(parts(sent.at(-1)!).at(-1)).toEqual(added);
  await expect(page.locator('#panel-title')).toHaveText(`${n} · Tittelkort`);
});

test('a part hidden is a striped band in its place, found again by its mark, and shown again', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await part(page, 2);
  await page.locator('#panel .chip', { hasText: 'Skjult' }).click();
  await settled(page);
  expect(parts(sent.at(-1)!)[1].show).toBe('Skjult');
  const lines = KURS.split('\n'), now = sent.at(-1)!.split('\n');
  expect(now.filter((line, i) => line !== lines[i])).toEqual(['      "show": "Skjult",']);
  const frame = page.frameLocator('#siden');
  await expect(frame.locator('.course > .s')).toHaveCount(parts(KURS).length - 1);
  await expect(frame.locator('.km-skjult[data-n="2"] .km-merke')).toHaveText('2 Fakta Skjult Endre');
  expect(await marks(page), 'the band where the part was').toEqual(['1', '2', '3', '4']);
  await page.locator('#delene').click();
  await expect(page.locator('#panel .row[data-n="2"] .off')).toHaveText('Skjult');

  await frame.locator('.km-skjult .km-merke').click();
  await expect(page.locator('#panel-title')).toHaveText('2 · Fakta');
  await page.locator('#panel .chip', { hasText: 'Vises' }).click();
  await settled(page);
  expect(sent.at(-1), 'shown again: the file as it was').toBe(KURS);
  await expect(frame.locator('.km-skjult')).toHaveCount(0);
  await expect(frame.locator('.course > .s')).toHaveCount(parts(KURS).length);
});

test('a part is moved with the keyboard, in the list and in its panel; only the part moved is drawn anew', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  const f = await frame(page);
  await f.evaluate(() => { for (const el of document.querySelectorAll<HTMLElement & { kept?: boolean }>('.course > .s')) el.kept = true; });
  await page.locator('#delene').click();
  await page.locator('#panel [data-move="1 1"]').focus();
  await page.keyboard.press('Enter');
  await settled(page);
  const was = parts(KURS);
  expect(parts(sent.at(-1)!)).toEqual([was[1], was[0], was[2], was[3]]);
  await expect(page.locator('#panel .row .k')).toHaveText(['Fakta', 'Tekst', 'Spørsmål og svar', 'Oppfordring']);
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', 'Flytt 2 · Tekst ned');   // the keyboard stays with the part
  expect(await f.evaluate(() => [...document.querySelectorAll<HTMLElement & { kept?: boolean }>('.course > .s')]
    .map(el => `${el.querySelector(':scope > .km-merke')!.getAttribute('data-n')}${el.kept ? '' : ' new'}`))).toEqual(['1', '2 new', '3', '4']);

  await page.frameLocator('#siden').locator('.km-merke[data-n="2"]').click();
  await page.locator('#panel [data-move="2 -1"]').focus();
  await page.keyboard.press('Enter');
  await settled(page);
  expect(sent.at(-1), 'moved down and back up: the file as it was').toBe(KURS);
  await expect(page.locator('#panel-title')).toHaveText('1 · Tekst');   // the panel goes with its part
  await expect(page.locator('#panel [data-move="1 -1"]')).toBeDisabled();
  await expect(page.locator(':focus')).toHaveAttribute('data-move', '1 1');
});

test.describe(() => {
  test.use({ hasTouch: true });
  test('a part is dragged in the list with a mouse, a finger and a pen; nothing is drawn while she drags', async ({ page }) => {
    const sent = posted(page);
    await open(page);
    await page.locator('#delene').click();
    const kinds = () => page.locator('#panel .row .k').allTextContents();
    const at = async (n: number, where = .5) => {
      const grip = (await page.locator(`#panel .row[data-n="${n}"] .grip`).boundingBox())!, row = (await page.locator(`#panel .row[data-n="${n}"]`).boundingBox())!;
      return { x: grip.x + grip.width / 2, y: row.y + row.height * where };
    };
    const cdp = await page.context().newCDPSession(page);
    const was = sent.length, f = await frame(page);
    await f.evaluate(() => { for (const el of document.querySelectorAll<HTMLElement & { kept?: boolean }>('.course > .s')) el.kept = true; });

    // A mouse: the fourth to the top, held still a while before letting go. Only the part moved is drawn anew, not the three it passed.
    let from = await at(4), to = await at(1, .1);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 12 });
    await expect.poll(kinds).toEqual(['Oppfordring', 'Tekst', 'Fakta', 'Spørsmål og svar']);
    await page.waitForTimeout(800);
    expect(sent.length, 'nothing drawn while she drags').toBe(was);
    await page.mouse.up();
    await settled(page);
    expect(parts(sent.at(-1)!).map(p => p._block)).toEqual(['cta', 'text', 'facts', 'faq']);
    expect(await f.evaluate(() => [...document.querySelectorAll<HTMLElement & { kept?: boolean }>('.course > .s')].map(el => !!el.kept))).toEqual([false, true, true, true]);

    // A finger: the first below the second
    from = await at(1);
    to = await at(2, .9);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x, y: from.y + (to.y - from.y) * i / 8 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await settled(page);
    expect(parts(sent.at(-1)!).map(p => p._block)).toEqual(['text', 'cta', 'facts', 'faq']);

    // A pen: the second to the bottom
    from = await at(2);
    to = await at(4, .9);
    const pen = (type: string, y: number, buttons = 1) => cdp.send('Input.dispatchMouseEvent', { type, x: from.x, y, button: 'left', buttons, clickCount: 1, pointerType: 'pen' });
    await pen('mouseMoved', from.y, 0);
    await pen('mousePressed', from.y);
    for (let i = 1; i <= 8; i++) await pen('mouseMoved', from.y + (to.y - from.y) * i / 8);
    await pen('mouseReleased', to.y, 0);
    await settled(page);
    expect(parts(sent.at(-1)!).map(p => p._block)).toEqual(['text', 'facts', 'faq', 'cta']);
    expect(sent.at(-1), 'and back where it was: the file as it was').toBe(KURS);
  });
});

test('a part is removed without a question, and Angre brings it back', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await part(page, 3);
  await page.locator('#panel [data-fjern]').click();
  await settled(page);
  expect(parts(sent.at(-1)!).map(p => p._block)).toEqual(['text', 'facts', 'cta']);
  await expect(page.locator('#panel')).toBeHidden();
  await expect(page.locator('#melding')).toHaveText('Fjernet 3 · Spørsmål og svar. Angre henter den tilbake.');
  await expect(page.locator('#angre')).toBeFocused();
  await page.keyboard.press('Enter');
  await settled(page);
  expect(sent.at(-1), 'removed, then Angre: the file as it was').toBe(KURS);
  await expect(page.locator('#panel-title')).toHaveText('3 · Spørsmål og svar');
});

test('a template is tried on the page before anything is replaced, then taken; Angre brings back the parts before', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  const short = JSON.parse(readFileSync('src/data/maler/kort.json', 'utf8'));
  await page.locator('#delene').click();
  await page.locator('#panel [data-view="maler"]').click();
  await expect(page.locator('#panel [data-mal] .k')).toHaveText(['Ferieuke', 'Kort og enkelt']);   // the templates for this form

  // Tried: the page shows the template's parts with her own top and facts, with no marks to press; the draft is as it was
  await page.locator('#panel [data-mal="kort"]').click();
  await settled(page);
  expect(sent.at(-1)).toBe(JSON.stringify({ ...JSON.parse(KURS), sections: short.sections }, null, 2) + '\n');
  await expect(page.frameLocator('#siden').locator('.km-merke')).toHaveCount(0);
  await expect(page.locator('#angre')).toHaveAttribute('aria-disabled', 'true');
  await press(page, '#panel .panel-h [data-view="maler"]');   // Tilbake
  expect(sent.at(-1), 'tried and given up: the file as it was').toBe(KURS);
  await expect(page.frameLocator('#siden').locator('.km-merke')).toHaveCount(parts(KURS).length);

  // Taken: the parts are the template's, and the page in the frame is not drawn again for it
  await page.locator('#panel [data-mal="kort"]').click();
  await settled(page);
  const drawings = sent.length;
  await page.locator('#panel [data-bruk]').click();
  await expect(page.locator('#panel .row .k')).toHaveText(short.sections.map((p: Part) => blocks.find(b => b.name === p._block)!.label));
  await expect(page.frameLocator('#siden').locator('.km-merke').first()).toBeVisible();
  await settled(page);
  expect(sent.length).toBe(drawings);
  await press(page, '#angre');
  expect(sent.at(-1), 'taken, then Angre: the file as it was').toBe(KURS);
});

test("Angre and Gjør om: her typing in a field is one step; in a field Cmd+Z is the field's own, elsewhere it is Angre", async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await part(page, 1);
  const title = field(page, ['sections', 0, 'title']), undo = page.locator('#angre'), redo = page.locator('#gjor-om');
  await page.locator('#panel .chip', { hasText: 'Stor ingress' }).click();
  await title.click();
  await title.press('ControlOrMeta+a');
  await title.pressSequentially('Hei på deg', { delay: 20 });
  await settled(page);
  expect(parts(sent.at(-1)!)[0]).toMatchObject({ look: 'intro', title: 'Hei på deg' });

  await press(page, '#angre');
  expect(parts(sent.at(-1)!)[0], 'all her typing in the field, at once').toMatchObject({ look: 'intro', title: parts(KURS)[0].title });
  await expect(title).toHaveValue(parts(KURS)[0].title!);
  await press(page, '#angre');
  expect(sent.at(-1)).toBe(KURS);
  await expect(undo).toHaveAttribute('aria-disabled', 'true');
  await press(page, '#gjor-om');
  await press(page, '#gjor-om');
  expect(parts(sent.at(-1)!)[0]).toMatchObject({ look: 'intro', title: 'Hei på deg' });
  await expect(redo).toHaveAttribute('aria-disabled', 'true');

  // In the field, its own undo: the room's Angre doesn't run (it would make Gjør om usable), and the draft follows the field
  await title.click();
  await title.press('End');
  await title.pressSequentially(' igjen', { delay: 20 });
  await settled(page);
  await title.press('ControlOrMeta+z');
  await expect(title).not.toHaveValue('Hei på deg igjen');
  await settled(page);
  await expect(redo).toHaveAttribute('aria-disabled', 'true');
  expect(parts(sent.at(-1)!)[0].title).toBe(await title.inputValue());
  // Outside a field, Angre
  await page.locator('#panel input[type="radio"][value="intro"]').focus();
  await page.keyboard.press('ControlOrMeta+z');
  await settled(page);
  await expect(page.locator('#melding')).toContainText('Angret:');
  await expect(redo).toHaveAttribute('aria-disabled', 'false');
});

test('the draft is kept in the browser: a reload brings it back; changed back, nothing is kept', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await part(page, 1);
  const title = field(page, ['sections', 0, 'title']), was = await title.inputValue();
  await title.fill('Lær å lage film');
  await settled(page);
  const draft = sent.at(-1)!;
  await page.reload();
  await settled(page);
  expect(sent.at(-1), 'after a reload: her draft').toBe(draft);
  await expect(page.locator('#melding')).toHaveText('Utkastet ditt fra denne nettleseren er hentet fram igjen.');
  await expect(page.locator('#varsel')).toBeHidden();
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill(was);
  await settled(page);
  expect(sent.at(-1)).toBe(KURS);
  expect(await page.evaluate(() => Object.keys(localStorage)), 'nothing left to keep').toEqual([]);
});

test('a draft from before the page was saved elsewhere is said so; she keeps it, or starts from the page as saved', async ({ page }) => {
  // The version the room gives a page is git's own id for its file, the one GitHub gives for it too
  const data = await page.request.get(ROOM).then(r => r.text());
  expect(JSON.parse(data.match(/id="sidene">(.*?)<\/script>/s)![1]).sides[0].version).toBe(execFileSync('git', ['hash-object', FILES.kurset], { encoding: 'utf8' }).trim());
  const sent = posted(page);
  await open(page);
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  const draft = sent.at(-1)!;
  // Saved elsewhere meanwhile: another name for the course
  const elsewhere = KURS.replace('"name": "Vinterkurs 2027"', '"name": "Sommerkurs 2027"');
  await saved(page, elsewhere);
  await page.reload();
  await settled(page);
  await expect(page.locator('#varsel')).toBeVisible();
  await expect(page.locator('#varsel p')).toContainText('Lagrer du det, blir endringene som ble lagret der, borte.');
  expect(sent.at(-1), 'her draft is what the page shows').toBe(draft);
  // Kept: her draft now replaces the page as saved there, so it is not said again
  await page.locator('#varsel button', { hasText: 'Behold utkastet' }).click();
  await expect(page.locator('#varsel')).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('klipperommet:kurset')!).base)).toBe(blob(elsewhere));
  await page.reload();
  await settled(page);
  await expect(page.locator('#varsel')).toBeHidden();
  expect(sent.at(-1)).toBe(draft);
  // Saved elsewhere once more: she starts from the page as saved, and Angre brings her draft back
  await page.unrouteAll();
  const again = KURS.replace('"name": "Vinterkurs 2027"', '"name": "Høstkurs 2027"');
  await saved(page, again);
  await page.reload();
  await settled(page);
  await page.locator('#varsel [data-nytt]').click();
  await settled(page);
  expect(sent.at(-1), 'the page as saved now').toBe(again);
  await press(page, '#angre');
  expect(sent.at(-1), 'and Angre: her draft').toBe(draft);
});

test('without the browser keeping anything, the room works all the same', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const sent = posted(page);
  await open(page);
  await expect(page.locator('#utkast'), 'and the line by Lagre says so').toHaveText('Utkastet huskes bare til fanen lukkes');
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  expect(parts(sent.at(-1)!)[0].title).toBe('Lær å lage film');
  await press(page, '#angre');
  expect(sent.at(-1)).toBe(KURS);
  expect(errors).toEqual([]);
});

// Lagre (module E5). This copy saves nothing, so GitHub's side is played here: Lagre's answers, and the checks' after it.
const SAVED = { version: 'c'.repeat(40), commit: 'd'.repeat(40) };
// Lagre, answered in turn by these answers; what was sent is kept
async function saving(page: Page, ...answers: { status?: number; json: object }[]) {
  const sent: { side: string; text: string; base: string }[] = [];
  await page.route(`${ROOM}lagre`, route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill(answers.shift() ?? { json: SAVED });
  });
  return sent;
}
// The checks after a save, saying these in turn, one each time the room asks (the last one from then on); how often it asked
async function checks(page: Page, ...said: string[]) {
  const asked = { times: 0 };
  await page.route(url => url.pathname === '/klipperommet/sjekk', route => {
    asked.times++;
    return route.fulfill({ json: { sjekk: said.length > 1 ? said.shift() : said[0] } });
  });
  return asked;
}
const status = (page: Page) => page.locator('#lagring');
// Time moved on ten seconds at a time (the room asks the checks every ten), as often as it takes, until the status line says this
const after = (page: Page, words: string) => expect.poll(async () => {
  await page.clock.fastForward(10_000);
  return status(page).textContent();
}, { intervals: [100] }).toBe(words);

test('Lagre: nothing to save until something changes; the copy on the Mac says it saves nothing', async ({ page }) => {
  await open(page);
  const lagre = page.locator('#lagre');
  await expect(lagre).toHaveText('Lagre');
  await expect(lagre).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#hvor')).toHaveText('En prøve på denne maskinen: herfra lagres ingenting');
  await expect(page.locator('#utkast')).toHaveText('Utkastet huskes på denne maskinen');
  await lagre.click({ force: true });   // pressed all the same, it says why nothing happens
  await expect(page.locator('#melding')).toHaveText('Ingenting nytt å lagre.');
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  await expect(lagre).toHaveAttribute('aria-disabled', 'false');
  await lagre.click();
  await expect(status(page)).toHaveText('Dette er en prøve på denne maskinen: herfra lagres ingenting.');
  await expect(status(page)).toHaveClass(/bad/);
  expect(await page.evaluate(() => Object.keys(localStorage)), 'her draft is still kept').toEqual(['klipperommet:kurset']);
});

test('Publiser sends the draft with the version it began from, once she has seen the whole page and approved it; saved, it is forgotten, and the status line follows the checks until it is live', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; d.sides[0].shown = true; });
  const saves = await saving(page), drafts = posted(page);
  const asked = await checks(page, 'venter', 'sjekkes', 'ferdig');
  await open(page);
  await expect(page.locator('#lagre')).toHaveText('Publiser');
  await expect(page.locator('#hvor')).toHaveText('Kurset vises for alle på filmlabung.no/kurs/');
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  // Publiser shows the whole page first; going back, by the button or Esc, sends nothing
  const overview = page.locator('#ov');
  for (const back of [() => overview.getByRole('button', { name: 'Noe er ikke riktig? Gå tilbake' }).click(), () => page.keyboard.press('Escape')]) {
    await page.locator('#lagre').click();
    await expect(overview.locator('#ov-tittel')).toHaveText('Se over siden før den publiseres');
    await expect(overview.locator('iframe')).toHaveCount(1);
    await back();
    await expect(overview).toBeHidden();
  }
  expect(saves, 'nothing sent before she approves').toEqual([]);
  await page.locator('#lagre').click();
  await overview.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await expect(overview).toBeHidden();
  await expect(status(page)).toHaveText('Kurset er lagret. De automatiske sjekkene går nå; det tar et par minutter …');
  expect(saves).toEqual([{ side: 'kurset', text: drafts.at(-1), base: blob(KURS) }]);
  await expect(page.locator('#lagre')).toHaveAttribute('aria-disabled', 'true');
  expect(await page.evaluate(() => Object.keys(localStorage)), 'nothing left to keep').toEqual([]);
  // The checks, asked every ten seconds: waiting, running, then live
  await after(page, 'Publisert ✓ Kurset er ute på filmlabung.no/kurs/.');
  expect(asked.times).toBe(3);
  await expect(status(page)).toHaveClass(/ok/);
  // The next save replaces the version this one made
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film sammen');
  await settled(page);
  await page.locator('#lagre').click();
  await page.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1].base).toBe(SAVED.version);
});

test('a page /kurs/ does not show is saved for later; a save the checks stop, or a newer one takes over, is said', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; });
  await saving(page);
  await checks(page, 'stoppet');
  await open(page);
  await expect(page.locator('#lagre')).toHaveText('Lagre');
  await expect(page.locator('#hvor')).toHaveText('Kurset vises ikke for alle ennå');
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await after(page, 'Stoppet: endringen i Kurset ble ikke lagt ut, og siden er som før. Se e-posten til post@filmlabung.no.');
  for (const [said, words] of [['ferdig', 'Lagret ✓ Kurset er sjekket, og ligger på forhåndsvisningen: filmlabung.no/kurs/forhandsvisning/kurset/'],
    ['erstattet', 'En nyere lagring kom rett etter. Den sjekkes nå, med denne.']]) {
    await page.unrouteAll({ behavior: 'wait' });
    await saving(page);
    await checks(page, said);
    await field(page, ['sections', 0, 'title']).fill(`Lær å lage film: ${said}`);
    await settled(page);
    await page.locator('#lagre').click();
    await expect(status(page)).toContainText('er lagret');
    await after(page, words);
  }
});

test('what the form would refuse is said where it is when Lagre is pressed, and nothing is sent', async ({ page }) => {
  await given(page, d => { d.saving = true; });
  const saves = await saving(page);
  await open(page);
  await page.locator('#hele').click();
  await field(page, ['course', 'name']).fill('Et navn som er for langt');
  await settled(page);
  await page.locator('#lagre').click();
  await expect(status(page)).toHaveText(/^Ikke lagret: ett felt må rettes først\. Hele siden: «.+» Høyst 22 tegn \(nå 24\)\.$/);
  expect(saves).toEqual([]);
  // And what the server refuses besides (a page /kurs/ shows that can't be shown) is said in its words
  await page.unrouteAll({ behavior: 'wait' });
  await saving(page, { status: 422, json: { melding: 'Ikke lagret: siden vises på filmlabung.no/kurs/, og slik den er nå, kan den ikke vises: siste dag er før første dag.' } });
  await field(page, ['course', 'name']).fill('Vinterkurs');
  await settled(page);
  await page.locator('#lagre').click();
  await expect(status(page)).toHaveText('Ikke lagret: siden vises på filmlabung.no/kurs/, og slik den er nå, kan den ikke vises: siste dag er før første dag.');
});

test('saved elsewhere since: Lagre is refused, the warning comes with the page as saved now, and kept, her draft replaces it', async ({ page }) => {
  const elsewhere = KURS.replace('"name": "Vinterkurs 2027"', '"name": "Sommerkurs 2027"');
  await given(page, d => { d.saving = true; });
  const saves = await saving(page, { status: 409, json: { melding: 'Ikke lagret: siden er lagret et annet sted etter at du begynte.', text: elsewhere, version: blob(elsewhere) } });
  const drafts = posted(page);
  await open(page);
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  const draft = drafts.at(-1)!;
  await page.locator('#lagre').click();
  await expect(page.locator('#varsel')).toBeVisible();
  await expect(status(page)).toHaveText('Ikke lagret: siden er lagret et annet sted etter at du begynte. Velg i den gule boksen.');
  expect(drafts.at(-1), 'her draft is still what the page shows').toBe(draft);
  await page.locator('#varsel button', { hasText: 'Behold utkastet' }).click();
  await page.locator('#lagre').click();
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1]).toEqual({ side: 'kurset', text: draft, base: blob(elsewhere) });
  // Or she starts from the page as saved there, which is then what Lagre has nothing new against
  await page.unrouteAll({ behavior: 'wait' });
  await given(page, d => { d.saving = true; });
  await saving(page, { status: 409, json: { melding: 'Ikke lagret: siden er lagret et annet sted etter at du begynte.', text: elsewhere, version: blob(elsewhere) } });
  await page.reload();
  await settled(page);
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await page.locator('#varsel [data-nytt]').click();
  await settled(page);
  expect(drafts.at(-1)).toBe(elsewhere);
  await expect(page.locator('#lagre')).toHaveAttribute('aria-disabled', 'true');
});

// One part at a time (draw.ts): the room says which parts it has, by their fingerprints; the server leaves those out, and the room
// puts them back from the page drawn before. What the room is handed must be the page drawn whole, and run as it.
// The next drawing the room asks for, as an action brings it about: the fingerprints it said it has, and the answer's parts, each
// either drawn or left out (its fingerprint)
async function next(page: Page, act: () => Promise<unknown>) {
  const [answer] = await Promise.all([page.waitForResponse(r => drawing(r.request())), act()]);
  const html = await answer.text();
  return {
    had: (await answer.request().headerValue('Klipperommet-Har'))?.split(' ') ?? [],
    prints: answer.headers()['klipperommet-avtrykk'].split(' '),
    parts: [...html.matchAll(/<template data-behold="(\w+)"|<(?:section|div) class="s[ "]/g)].map(m => m[1] ?? 'drawn'),
  };
}
// A choice in the panel, by its words
const chip = (page: Page, words: string) => page.locator('#panel .chip', { hasText: new RegExp(`^${words}$`) }).click();
// Another page in the room, without loading the room again
const side = async (page: Page, name: string) => {
  await page.locator('#side label', { hasText: name }).click();
  await settled(page);
};

test('a change draws only the parts it reaches: the room says which it has, and the server leaves those out', async ({ page }) => {
  const first = await next(page, () => page.goto(ROOM));
  expect(first.had, 'the first drawing of a page is whole').toEqual([]);
  expect(first.parts).toEqual(['drawn', 'drawn', 'drawn', 'drawn']);
  await settled(page);

  await part(page, 2);
  const typed = await next(page, () => field(page, ['sections', 1, 'title']).fill('Dette får du'));
  expect(typed.had).toEqual(first.prints);
  expect(typed.prints.filter((p, i) => p !== first.prints[i]), 'one part changed').toHaveLength(1);
  expect(typed.parts).toEqual([first.prints[0], 'drawn', first.prints[2], first.prints[3]]);
  await expect(page.frameLocator('#siden').locator('.course > .s').nth(1).locator('h2')).toHaveText('Dette får du');
  await settled(page);

  // The course's name is the whole page's: some parts show it, so every part is drawn again
  await page.locator('#hele').click();
  const named = await next(page, () => field(page, ['course', 'name']).fill('Sommerkurs'));
  expect(named.had).toEqual(typed.prints);
  expect(named.parts).toEqual(['drawn', 'drawn', 'drawn', 'drawn']);
});

// The page in a frame, or a page drawn whole as the room shows it, without what the room adds of its own: the scripts (taken out of
// the drawings in the check below), the marks and their stylesheet, the hidden parts' bands, and the strip
const asDrawn = (doc: Document) => {
  const copy = doc.cloneNode(true) as Document;
  copy.querySelectorAll('script, .km-merke, .km-skjult, .course > .strip').forEach(el => el.remove());
  copy.querySelectorAll('.km-valgt').forEach(el => el.classList.remove('km-valgt'));
  return { title: copy.title, head: [...copy.head.querySelectorAll('link, style')].map(el => el.outerHTML),
    main: [...copy.querySelectorAll('main > :not(.course), .course > *')].map(el => el.outerHTML) };   // element by element, as swap.ts
};

test('put together part by part, the page in the frame is the page drawn whole, whatever the change', async ({ page }) => {
  test.setTimeout(120_000);
  // With every script doing nothing, the page in the frame stays exactly as drawn (the parts' scripts change their parts as they run).
  // Not taken out: a page written into a frame with no script at all is loaded before the room listens for it, which a page never is.
  await page.route(url => url.href.startsWith(ROOM) && url.pathname !== '/klipperommet/', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    const answer = await route.fetch();
    await route.fulfill({ response: answer, body: (await answer.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '<script type="module">;</script>') });
  });
  const sent = posted(page);
  await open(page);
  const same = async (what: string) => {
    await settled(page);
    const f = await frame(page);
    const html = await (await page.request.post(`${ROOM}kurset/`, { headers: { 'Content-Type': 'application/json' }, data: sent.at(-1)! })).text();
    const whole = await (await page.evaluateHandle(html => new DOMParser().parseFromString(html, 'text/html'), html)).evaluate(asDrawn);
    const framed = await (await f.evaluateHandle(() => document)).evaluate(asDrawn);
    expect(framed.main, what).toEqual(whole.main);
    expect(framed.title, what).toBe(whole.title);
    expect(whole.head.filter(el => !framed.head.includes(el)), `${what}: the head has all it needs`).toEqual([]);
  };
  const add = async (kind: string) => {
    await page.locator('#delene').click();
    await page.locator('#panel [data-view="add"]').click();
    await page.locator(`#panel [data-ny="${kind}"]`).click();
  };
  // Up one place each, from the list ("Delene" opens it, and closes it when pressed again)
  const up = async (...ns: number[]) => {
    await page.locator('#delene').click();
    for (const n of ns) await page.locator(`#panel [data-move="${n} -1"]`).click();
  };

  await same('opened');
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await same('a headline typed');
  await add('spray spray');
  await same('a Spraytekst added at the end');
  await up(5, 4, 3);
  await same('the Spraytekst moved up to lie between parts 1 and 2');
  await part(page, 1);
  await chip(page, 'Hvit');
  await same('the background over the Spraytekst made white');
  await add('programme call');
  await same('a Dagsplan added (its number is in its id)');
  await up(6);
  await same('the Dagsplan moved up');
  await expect(page.frameLocator('#siden').locator('.course > .s [id^="dagsplan-5"]').first()).toBeAttached();
  await part(page, 3);
  await chip(page, 'Skjult');
  await same('a part hidden');
  await page.locator('#hele').click();
  await chip(page, 'Isblå');
  await field(page, ['course', 'name']).fill('Sommerkurs');
  await same("the page's colour and the course's name");
  await part(page, 1);
  await page.locator('#panel [data-fjern]').click();
  await same('the first part removed');
  await press(page, '#angre');
  await same('Angre');
  await page.locator('#delene').click();
  await page.locator('#panel [data-view="maler"]').click();
  await page.locator('#panel [data-mal="ferieuke"]').click();
  await same('a template tried');
  await press(page, '#panel .panel-h [data-view="maler"]');
  await same('the template given up');
});

test('a page put together from parts kept also runs on its own, in a new frame: every script there, once', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await open(page);
  // Part 1 hidden: the parts after it are kept, and the scripts that came with part 1 (Section's, Tekst's) are not in the answer
  await part(page, 1);
  await chip(page, 'Skjult');
  await settled(page);
  // Away and back: a new frame, with the page put together from the parts kept, written into it whole
  await side(page, 'Mellom kursene');
  const back = await next(page, () => page.locator('#side label', { hasText: 'Kurset' }).click());
  expect(back.parts, 'every part kept').toEqual(back.prints);
  await settled(page);
  const f = await frame(page);
  expect(await f.evaluate(() => [...document.querySelectorAll('*')].filter(el => el.localName.includes('-') && !customElements.get(el.localName)).map(el => el.localName)),
    'every part started').toEqual([]);
  expect(await f.evaluate(() => {
    const code = [...document.scripts].map(s => s.getAttribute('src') ?? s.textContent);
    return code.filter((c, i) => code.indexOf(c) !== i).length;
  }), 'no script twice').toBe(0);
  expect(errors).toEqual([]);
});

test('a drawing Cloudflare turns away (over its time) is asked for again', async ({ page }) => {
  await open(page);
  let asked = 0, refuse = 1;
  await page.route(`${ROOM}kurset/`, route => {
    asked++;
    return refuse-- > 0 ? route.fulfill({ status: 503 }) : route.continue();
  });
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  expect(asked, 'turned away once, then drawn').toBe(2);
  await expect(page.frameLocator('#siden').locator('.course > .s').first().locator('h2')).toHaveText('Lær å lage film');
  await expect(page.locator('#status')).toHaveText('');

  // Turned away each time: asked for twice more, then said
  asked = 0;
  refuse = 9;
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film sammen');
  await expect(page.locator('#status')).toHaveText('Siden kunne ikke oppdateres. Endre noe for å prøve igjen.', { timeout: 10_000 });
  expect(asked).toBe(3);
});

// Photos (module E6). The list is the built site's (bilder.json); an upload, and the site's update after it, are played here.
const PHOTOS: { image: string; src: string; srcset: string }[] = JSON.parse(readFileSync(`${dist}/klipperommet/bilder.json`, 'utf8'));
const dialog = (page: Page) => page.locator('#bilder');
const pickFor = async (page: Page, path: string) => {
  await page.locator(`#panel [data-velg="${path}"]`).click();
  await expect(dialog(page)).toBeVisible();
};

test("a photo is picked from the site's own, in small copies, and drawn; Angre puts back the one before", async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await page.locator('#hele').click();
  await expect(page.locator('#panel [data-uten="top.image"]'), 'a photo the form requires can only be swapped').toHaveCount(0);
  await pickFor(page, 'top.image');
  await expect(page.locator('#bilder-til')).toHaveText('Hele siden: «Bilde eller flyer»');
  // Every photo but the logos, the field's own folder first; the one chosen marked, and given the keyboard; only small copies shown
  const own = (image: string) => image.startsWith('/src/assets/kursside/');
  expect(PHOTOS.map(p => p.image)).toContain('/src/assets/kurs/3_opptak_0432.jpg');
  expect(PHOTOS.some(p => p.image.startsWith('/src/assets/stotte/'))).toBe(false);
  expect(await dialog(page).locator('[data-bilde]').evaluateAll(bs => bs.map(b => (b as HTMLElement).dataset.bilde)))
    .toEqual([...PHOTOS.filter(p => own(p.image)), ...PHOTOS.filter(p => !own(p.image))].map(p => p.image));
  const current = dialog(page).locator('[aria-current="true"]');
  await expect(current).toHaveAttribute('data-bilde', '/src/assets/kursside/jente_kamera.jpg');
  await expect(current).toContainText('Valgt');
  await expect(current).toBeFocused();
  expect(await dialog(page).locator('[data-bilde] img').evaluateAll(imgs => imgs.map(i => [i.getAttribute('src'), i.getAttribute('srcset')])),
    'the small copies only, 240 pixels wide').toEqual([...PHOTOS.filter(p => own(p.image)), ...PHOTOS.filter(p => !own(p.image))].map(p => [p.src, null]));
  expect(PHOTOS.every(p => /^\/_astro\/\S+\.webp 240w, \/_astro\/\S+\.webp \d+w$/.test(p.srcset)), 'each with a bigger copy for the focus point').toBe(true);
  // Closed without a pick: nothing changes, and the keyboard is back on the button
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(page.locator('#panel')).toBeVisible();
  await expect(page.locator('#panel [data-velg="top.image"]')).toBeFocused();

  await pickFor(page, 'top.image');
  await dialog(page).locator('[data-bilde="/src/assets/kurs/3_opptak_0432.jpg"]').click();
  await expect(dialog(page)).toBeHidden();
  await settled(page);
  const [before, after] = [KURS, sent.at(-1)!].map(t => t.split('\n'));
  expect(after.filter((line, i) => line !== before[i])).toEqual(['    "image": "/src/assets/kurs/3_opptak_0432.jpg",']);
  await expect(page.frameLocator('#siden').locator('.course img[src*="3_opptak_0432"]').first()).toBeAttached();
  await expect(page.locator('#panel [data-photo="top.image"]')).toHaveText('3_opptak_0432.jpg');
  await expect(page.locator('#panel [data-velg="top.image"]'), 'its description is written: back on the button').toBeFocused();
  await press(page, '#angre');
  expect(sent.at(-1)).toBe(KURS);
  await expect(page.locator('#melding')).toHaveText('Angret: Hele siden: «Bilde eller flyer» 3_opptak_0432.jpg.');
});

test('a photo with no description yet: the keyboard goes to it, and the form asks for it; one the form may leave empty can be removed', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await page.locator('#delene').click();
  await page.locator('#panel [data-view="add"]').click();
  await page.locator('#panel [data-ny="photos big"]').click();
  await settled(page);
  const n = parts(KURS).length;
  await page.locator(`#panel [data-add="sections.${n}.photos"]`).click();
  await pickFor(page, `sections.${n}.photos.0.image`);
  await expect(page.locator('#bilder-til')).toHaveText(`${n + 1} · Bilder: «Bilde»`);
  await dialog(page).locator('[data-bilde="/src/assets/kurs/2_manus_0536.jpg"]').click();
  const alt = field(page, ['sections', n, 'photos', 0, 'alt']);
  await expect(alt).toBeFocused();
  await expect(page.locator(`#panel [data-msg="sections.${n}.photos.0.alt"]`)).toHaveText('Må fylles ut.');
  await expect(page.locator(`#panel details[data-at="sections.${n}.photos.0"]`)).toHaveAttribute('open', '');
  await alt.fill('To deltakere leser manus.');
  await settled(page);
  expect(parts(sent.at(-1)!)[n]).toMatchObject({ photos: [{ image: '/src/assets/kurs/2_manus_0536.jpg', alt: 'To deltakere leser manus.' }] });
  // A photo behind the part (Foto bak) may stand empty: it can be removed, and is stored empty, as the form stores it
  await chip(page, 'Foto bak');
  await pickFor(page, `sections.${n}.view.bgImage`);
  await dialog(page).locator('[data-bilde="/src/assets/studio_action.jpg"]').click();
  await settled(page);
  expect(parts(sent.at(-1)!)[n]).toMatchObject({ view: { bgImage: '/src/assets/studio_action.jpg' } });
  await page.locator(`#panel [data-uten="sections.${n}.view.bgImage"]`).click();
  await settled(page);
  expect(parts(sent.at(-1)!)[n]).toMatchObject({ view: { bgImage: '' } });
  await expect(page.locator(`#panel [data-photo="sections.${n}.view.bgImage"]`)).toHaveText('Ingen valgt');
  await expect(page.locator(`#panel [data-velg="sections.${n}.view.bgImage"]`)).toBeFocused();
});

test('the focus point is tapped on the photo: the numbers, the crops and the page follow, and typed numbers move it', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await page.locator('#hele').click();
  const flate = page.locator('#panel .flate'), sikte = page.locator('#panel [data-sikte="top.focus"]');
  await expect(sikte).toHaveAttribute('style', '--x:52;--y:35');
  const box = (await flate.boundingBox())!, at = { x: Math.round(box.width / 4), y: Math.round(box.height * .75) };
  const want = { x: Math.round(at.x / box.width * 100), y: Math.round(at.y / box.height * 100) };
  await flate.click({ position: at });
  await settled(page);
  await expect(field(page, ['top', 'focus', 'x'])).toHaveValue(String(want.x));
  await expect(field(page, ['top', 'focus', 'y'])).toHaveValue(String(want.y));
  expect(JSON.parse(sent.at(-1)!).top.focus).toEqual(want);
  await expect(sikte).toHaveAttribute('style', `--x:${want.x};--y:${want.y}`);
  for (const crop of ['.mobil img', '.pc img']) await expect(sikte.locator(crop)).toHaveCSS('object-position', `${want.x}% ${want.y}%`);
  await expect(page.frameLocator('#siden').locator(`.course img[style*="object-position: ${want.x}% ${want.y}%"]`).first()).toBeAttached();
  await field(page, ['top', 'focus', 'x']).fill('60');
  await expect(sikte).toHaveAttribute('style', `--x:60;--y:${want.y}`);
  await page.locator('#angre').click();
  await page.locator('#angre').click();
  await settled(page);
  expect(sent.at(-1)).toBe(KURS);
  await expect(sikte).toHaveAttribute('style', '--x:52;--y:35');
});

// A photo as a phone hands it over: 4000 × 3000, taken held on its side (turned by its EXIF), with where it was taken
const fromPhone = () => sharp({ create: { width: 4000, height: 3000, channels: 3, background: '#7f8c8d' } })
  .withMetadata({ orientation: 6 }).withExifMerge({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '58/1 27/1 40/1', GPSLongitudeRef: 'E', GPSLongitude: '8/1 46/1 20/1' } })
  .jpeg().toBuffer();
const NEW = '/src/assets/kursside/premiere-pa-kulturkammeret.jpg';
// The site, played: its list of photos (with the new one once updated is set), and the upload's answer
async function site(page: Page, answer: { status?: number; json: object } = { json: { image: NEW, commit: 'd'.repeat(40) } }) {
  const played = { updated: false, uploads: [] as { mappe: string; navn: string; innhold: string }[] };
  await page.route(`${ROOM}bilder.json`, route => route.fulfill({ json: played.updated ? [...PHOTOS, { ...PHOTOS[0], image: NEW }] : PHOTOS }));
  await page.route(`${ROOM}last-opp`, route => {
    played.uploads.push(route.request().postDataJSON());
    return route.fulfill(answer);
  });
  return played;
}

test('an upload is made anew (a JPG, at most 2400 pixels, upright, nothing else from the phone), waits until the site has it, and is then offered', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; });
  const played = await site(page), asked = await checks(page, 'sjekkes');
  await open(page);
  await page.locator('#hele').click();
  await pickFor(page, 'top.image');
  await expect(page.locator('#opp-hjelp')).toHaveText('Fra telefonen eller maskinen. Bildet lagres med en gang, og kan brukes på siden om et par minutter, når nettsiden er oppdatert.');
  const photo = await fromPhone();
  const phone = await sharp(photo).metadata();
  expect([phone.orientation, !!phone.exif], "the phone's photo: on its side, and saying where it was taken").toEqual([6, true]);
  await page.locator('#opp-fil').setInputFiles({ name: 'Premiere på Kulturkammeret.jpg', mimeType: 'image/jpeg', buffer: photo });
  await expect(page.locator('#opp-status')).toHaveText('Lastet opp ✓ premiere-pa-kulturkammeret.jpg er lagret, og kan brukes om et par minutter, når nettsiden er oppdatert. Du kan jobbe videre imens.');
  expect(played.uploads.map(u => [u.mappe, u.navn])).toEqual([['src/assets/kursside', 'Premiere på Kulturkammeret.jpg']]);
  const made = await sharp(Buffer.from(played.uploads[0].innhold, 'base64')).metadata();
  expect([made.format, made.width, made.height, made.exif, made.orientation]).toEqual(['jpeg', 1800, 2400, undefined, undefined]);
  // Waiting at the top of its folder, not to be picked yet
  const waiting = dialog(page).locator(`[data-bilde="${NEW}"]`);
  await expect(dialog(page).locator('[data-bilde]').first()).toHaveAttribute('data-bilde', NEW);
  await expect(waiting).toBeDisabled();
  await expect(waiting).toContainText('Klar om et par minutter');
  await page.clock.fastForward(10_000);
  await expect.poll(() => asked.times).toBe(1);
  await expect(waiting).toBeDisabled();
  // The site updated: ready, said, and offered
  played.updated = true;
  // (two seconds at a time, so the note over the page, shown for six, is still there to be read)
  await expect.poll(async () => { await page.clock.fastForward(2_000); return page.locator('#opp-status').textContent(); }, { intervals: [100] })
    .toBe('premiere-pa-kulturkammeret.jpg er klart ✓');
  await expect(page.locator('#melding')).toHaveText('Bildet premiere-pa-kulturkammeret.jpg er klart. Velg det med «Velg et bilde».');
  await expect(waiting).toBeEnabled();
  await expect(waiting).not.toContainText('Klar om et par minutter');
});

test('an upload the checks stop, one the server refuses, and a file that is no photo are said; the copy on the Mac uploads nothing', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; });
  await site(page);
  await checks(page, 'stoppet');
  await open(page);
  await page.locator('#hele').click();
  await pickFor(page, 'top.image');
  await page.locator('#opp-fil').setInputFiles({ name: 'premiere.jpg', mimeType: 'image/jpeg', buffer: await fromPhone() });
  await expect(page.locator('#opp-status')).toContainText('Lastet opp ✓');
  await page.clock.fastForward(10_000);
  await expect(page.locator('#opp-status')).toHaveText('Stoppet: premiere-pa-kulturkammeret.jpg kom ikke ut på nettsiden. Se e-posten til post@filmlabung.no.');
  await expect(dialog(page).locator(`[data-bilde="${NEW}"]`)).toHaveCount(0);
  await page.locator('#opp-fil').setInputFiles({ name: 'notat.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('ikke et bilde') });
  await expect(page.locator('#opp-status')).toHaveText('Bildet kunne ikke leses. Velg et bilde i JPG, PNG eller WebP.');
  await page.unrouteAll({ behavior: 'wait' });
  await site(page, { status: 403, json: { melding: 'Du er ikke logget inn lenger. Last inn siden på nytt; utkastet ditt er husket.' } });
  await page.locator('#opp-fil').setInputFiles({ name: 'premiere.jpg', mimeType: 'image/jpeg', buffer: await fromPhone() });
  await expect(page.locator('#opp-status')).toHaveText('Du er ikke logget inn lenger. Last inn siden på nytt; utkastet ditt er husket.');

  const mac = await page.context().newPage();
  await open(mac);
  await mac.locator('#hele').click();
  await pickFor(mac, 'top.image');
  await expect(mac.locator('#opp-fil')).toBeDisabled();
  await expect(mac.locator('#opp-hjelp')).toHaveText('En prøve på denne maskinen: herfra lastes ingenting opp.');
});

// Module E7a: the overview (also the last look before Publiser, above), the marks hidden, Angre and Gjør om showing where they changed
// something, and "Se eksempler ↗" to each kind's examples on the catalogue page, folded there kind by kind.
const overviewPage = (page: Page) => page.locator('#ov iframe').contentFrame();
test('the overview: the whole page as a phone shows it, as visitors will see it, with a line where each screen ends; nothing in it to press, and nothing changed', async ({ page }) => {
  // Fakta as tall as the screen: in the overview a phone's screen (700 px) less the header, as the poster at the top
  const course = JSON.parse(KURS);
  course.sections[1].view.height = 'full';
  const text = `${JSON.stringify(course, null, 2)}\n`;
  await saved(page, text);
  const sent = posted(page);
  await open(page);
  await page.locator('#oversikt').click();
  await expect(page.locator('#ov-tittel')).toHaveText('Oversikt');
  const view = overviewPage(page);
  await expect(view.locator('.course')).toHaveCount(1);
  const heights = await view.locator('.course').evaluate(course => ({
    screen: getComputedStyle(document.documentElement).getPropertyValue('--skjerm'),
    bar: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')),
    facts: course.querySelector<HTMLElement>('.s[data-kind="facts"]')!.offsetHeight,
  }));
  expect(heights.screen).toBe('700px');
  expect(Math.abs(heights.facts - (700 - heights.bar)), 'a part as tall as the screen is a phone\'s screen').toBeLessThan(2);
  // Not the hidden page's strip or list, no marks, and only the parts visitors will see: Tekst and Spørsmål og svar have placeholders
  await expect(view.locator('.strip, .notes, .km-merke, .km-skjult, .s .mark')).toHaveCount(0);
  await expect(view.locator('.course > .s')).toHaveCount(2);
  await expect(page.locator('#ov-om')).toHaveText('Hele siden slik en telefon viser den. 2 deler er ikke med, fordi de ikke er ferdige ennå. Den stiplede linja viser hvor hver skjerm slutter.');
  await expect(page.locator('#ov .skjerm').first()).toHaveText('Første skjerm');
  expect(await page.locator('#ov-flate').getAttribute('inert'), 'nothing on it can be pressed').not.toBeNull();
  await expect(page.locator('#ov-valg')).toBeHidden();
  await page.locator('#ov').getByRole('button', { name: 'Lukk' }).click();
  await expect(page.locator('#ov')).toBeHidden();
  expect(sent.at(-1), 'the draft is as it was').toBe(text);
});

test('"Skjul merkene" hides the marks and the bands of the parts not on the page, as pages are opened, until pressed again', async ({ page }) => {
  const course = JSON.parse(KURS);
  course.sections[1].show = 'Skjult';
  await saved(page, `${JSON.stringify(course, null, 2)}\n`);
  await open(page);
  const frame = page.frameLocator('#siden'), button = page.locator('#merkene');
  await expect(frame.locator('.km-skjult')).toBeVisible();
  await button.click();
  await expect(button).toHaveAccessibleName('Vis merkene');
  await expect(frame.locator('.km-merke').first()).toBeHidden();
  await expect(frame.locator('.km-skjult')).toBeHidden();
  await side(page, 'Mellom kursene');
  await expect(page.frameLocator('#siden').locator('.km-merke').first()).toBeHidden();
  await button.click();
  await expect(button).toHaveAccessibleName('Skjul merkene');
  await expect(page.frameLocator('#siden').locator('.km-merke').first()).toBeVisible();
});

test('Angre and Gjør om show the field they changed: the panel goes to it, opens the item it is in, and lights it up; the whole page\'s, at the top', async ({ page }) => {
  await open(page);
  const faq = parts(KURS).findIndex(p => p._block === 'faq') + 1;
  await part(page, faq);
  const item = page.locator('#panel details.item').nth(1), answer = field(page, ['sections', faq - 1, 'items', 1, 'answer']);
  await item.locator('summary').click();
  await answer.fill('Nei, alt utstyret lånes ut.');
  await item.locator('summary').click();
  await page.locator('#hele').click();
  await press(page, '#angre');
  await expect(page.locator('#panel-title')).toContainText(`${faq} ·`);
  await expect(page.locator('#panel details.item').nth(1)).toHaveAttribute('open', '');
  const lit = page.locator('#panel .fld:has([data-path="' + ['sections', faq - 1, 'items', 1, 'answer'].join('.') + '"])');
  await expect(lit).toHaveClass(/km-blink/);
  await expect(lit).toBeInViewport();
  await expect(page.locator('#angre'), 'the keyboard stays on Angre').toBeFocused();
  await press(page, '#gjor-om');
  await expect(lit).toHaveClass(/km-blink/);
  // The whole page's: its panel, the field lit, and the page in the frame at its top, where those fields show
  await page.locator('#hele').click();
  await field(page, ['course', 'name']).fill('Vinterkurs');
  await part(page, faq);
  const f = await frame(page);
  await expect.poll(() => f.evaluate(() => scrollY)).toBeGreaterThan(0);
  await press(page, '#angre');
  await expect(page.locator('#panel-title')).toHaveText('Hele siden');
  await expect(page.locator('#panel .fld:has([data-path="course.name"])')).toHaveClass(/km-blink/);
  expect(await f.evaluate(() => scrollY)).toBe(0);
});

test('"Se eksempler ↗" leads to each kind\'s examples on the catalogue page, in a new tab; there each kind is folded, the one linked to opened', async ({ page }) => {
  await open(page);
  const link = (b: Field) => `/kurs/forhandsvisning/alle-delene/#del-${b.name}`;
  await part(page, 1);
  const first = blocks.find(b => b.name === parts(KURS)[0]._block)!;
  await expect(page.locator('#panel .panel-h .eks')).toHaveAttribute('href', link(first));
  await expect(page.locator('#panel .panel-h .eks')).toHaveAttribute('target', '_blank');
  await page.locator('#delene').click();
  await page.locator('#panel [data-view="add"]').click();
  expect(await page.locator('#panel .kind .eks').evaluateAll(links => links.map(a => a.getAttribute('href'))), 'one for each kind, in the gallery').toEqual(blocks.map(link));
  // Every kind has its place on the catalogue page, each in a fold (Spraytekst with the parts it lies across)
  const catalogue = readFileSync(`${dist}/kurs/forhandsvisning/alle-delene/index.html`, 'utf8');
  for (const b of blocks) expect(catalogue, b.name).toMatch(new RegExp(`<details[^>]* id="del-${b.name}"|<span class="also[^"]*" id="del-${b.name}"`));
  await page.goto('http://localhost:4398/kurs/forhandsvisning/alle-delene/#del-spray');
  const folds = page.locator('details.fold');
  await expect(folds.and(page.locator('[open]'))).toHaveCount(1);
  await expect(page.locator('details.fold[open] #del-spray')).toHaveCount(1);
  await page.getByRole('button', { name: 'Åpne alle' }).click();
  await expect(folds.and(page.locator(':not([open])'))).toHaveCount(0);
  await page.getByRole('button', { name: 'Lukk alle' }).click();
  await expect(folds.and(page.locator('[open]'))).toHaveCount(0);
});

test('a click on a part opens its fields, marks shown or hidden, the page staying where it is; on the top, the whole page\'s at "Toppen"; a part\'s own buttons do their own thing', async ({ page }) => {
  await open(page);
  const f = await frame(page), inFrame = page.frameLocator('#siden');
  const at = () => f.evaluate(() => scrollY);
  const faq = parts(KURS).findIndex(p => p._block === 'faq') + 1, cta = parts(KURS).findIndex(p => p._block === 'cta') + 1;
  // A part's headline, clicked: its fields, as its mark would open them, and the page not moved
  const headline = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) h2`);
  await headline.scrollIntoViewIfNeeded();
  const before = await at();
  await headline.click();
  await expect(page.locator('#panel-title')).toContainText(`${faq} ·`);
  await expect(inFrame.locator(`.course > .s.km-valgt:has(> .km-merke[data-n="${faq}"])`)).toHaveCount(1);
  expect(await at()).toBe(before);
  // A question in it, clicked: it opens on the page, and the panel stays as it was
  const question = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) summary`).first();
  await question.click();
  await expect(inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) details`).first()).toHaveAttribute('open', '');
  await expect(page.locator('#panel-title')).toContainText(`${faq} ·`);
  // A link in another part, the sign-up button: nowhere to go in the room; its words come from the sign-up, so the whole page's
  // fields open at «Påmelding» (module E8a)
  await inFrame.locator(`.course > .s:has(> .km-merke[data-n="${cta}"]) a[href]`).first().click();
  await expect(page.locator('#panel-title')).toHaveText('Hele siden');
  await expect(field(page, ['course', 'signup']).first()).toBeVisible();
  expect(await f.evaluate(() => location.href), 'the page in the frame is still the room\'s').toBe(page.url());
  await inFrame.locator(`.course > .s:has(> .km-merke[data-n="${cta}"])`).click({ position: { x: 5, y: 5 } });
  await expect(page.locator('#panel-title')).toContainText(`${cta} ·`);
  // The top: the whole page's fields, at "Toppen", lit
  await inFrame.locator('.course > :is(.poster, .sign, .top)').click({ position: { x: 30, y: 200 } });
  await expect(page.locator('#panel-title')).toHaveText('Hele siden');
  await expect(page.locator('#panel .grp[data-at="top"]')).toHaveClass(/km-blink/);
  await expect(page.locator('#panel .grp[data-at="top"]')).toBeInViewport();
  // With the marks hidden all the same, the open part still marked
  await page.locator('#merkene').click();
  await headline.click();
  await expect(page.locator('#panel-title')).toContainText(`${faq} ·`);
  await expect(inFrame.locator('.km-valgt')).toBeVisible();
});

// Module E8a: each word on the page from a field says which in the room's drawing (src/lib/deler.ts, felt; checks/felt.spec.ts holds
// every kind in every look to it), and a click on it opens the panel there
test('a word clicked opens the panel at the field it comes from, its part\'s or the whole page\'s, the page where it was; on a computer the cursor goes into it', async ({ page }) => {
  await open(page);
  const f = await frame(page), inFrame = page.frameLocator('#siden'), at = () => f.evaluate(() => scrollY);
  const faq = parts(KURS).findIndex(p => p._block === 'faq') + 1, facts = parts(KURS).findIndex(p => p._block === 'facts') + 1;
  // A word, as the drawing says its field: in a part, its place there; of the whole page, its place from the top after a slash
  const word = (path: Path) => path[0] === 'sections'
    ? inFrame.locator(`.course > .s:has(> .km-merke[data-n="${Number(path[1]) + 1}"]) [data-felt="${path.slice(2).join('.')}"]`)
    : inFrame.locator(`[data-felt="/${path.join('.')}"]`);
  // The field has the keyboard, the cursor at the end of what is in it, and is lit
  const landed = async (path: Path) => {
    await expect(field(page, path)).toBeFocused();
    expect(await field(page, path).evaluate(el => (el as HTMLInputElement).selectionStart === (el as HTMLInputElement).value.length)).toBe(true);
    await expect(page.locator(`#panel .fld:has([data-path="${path.join('.')}"])`)).toHaveClass(/km-blink/);
  };
  // A question: its part's fields, its item opened; on the page the question opens too, as it does, and the page stays where it is
  const question = ['sections', faq - 1, 'items', 1, 'question'];
  await word(question).scrollIntoViewIfNeeded();
  const before = await at();
  await word(question).click();
  await expect(page.locator('#panel-title')).toContainText(`${faq} ·`);
  await expect(page.locator('#panel details.item').nth(1)).toHaveAttribute('open', '');
  await landed(question);
  await expect(inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) details:has([data-felt="items.1.question"])`)).toHaveAttribute('open', '');
  expect(await at()).toBe(before);
  // What she types there is on the page after the pause, as from any field
  await page.keyboard.type(' Ja?');
  await expect(word(question)).toContainText('Ja?');
  // The part's headline, while it is open: the panel stays, at the field
  await word(['sections', faq - 1, 'title']).click();
  await landed(['sections', faq - 1, 'title']);
  // A fact on the top and in Fakta: typed in the course form, so the whole page's fields open
  await inFrame.locator('.course > .poster [data-felt="/course.price"]').click();
  await expect(page.locator('#panel-title')).toHaveText('Hele siden');
  await landed(['course', 'price']);
  await inFrame.locator(`.course > .s:has(> .km-merke[data-n="${facts}"]) [data-felt="/course.age"]`).click();
  await landed(['course', 'age']);
  // The course's name, on the top
  await word(['course', 'name']).first().click();
  await landed(['course', 'name']);
});

test('on a computer, words pointed at show the field a click opens them at: a dashed line round them and a tag naming it; nothing on a template tried', async ({ page }) => {
  await open(page);
  const inFrame = page.frameLocator('#siden'), tag = inFrame.locator('body > .km-navn');
  const faq = parts(KURS).findIndex(p => p._block === 'faq') + 1;
  const question = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) [data-felt="items.0.question"]`);
  const part = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"])`);
  await question.hover();
  await expect(tag).toHaveText('Spørsmål');
  await expect(question).toHaveCSS('outline-style', 'dashed');
  await expect(part, 'the part\'s own line too').toHaveCSS('outline-style', 'solid');
  await inFrame.locator('.course > .poster [data-felt="/course.price"]').hover();
  await expect(tag).toHaveText('Hele siden · Pris');
  // With the marks hidden all the same, as a click opens the field then too
  await page.locator('#merkene').click();
  await question.hover();
  await expect(tag).toHaveText('Spørsmål');
  await page.locator('#merkene').click();
  // Out of the page: no tag
  await page.locator('#hele').hover();
  await expect(tag).toHaveCount(0);
  // A template tried: a click there opens nothing, so nothing lights up
  await page.locator('#delene').click();
  await page.locator('#panel [data-view="maler"]').click();
  await page.locator('#panel [data-mal="kort"]').click();
  await settled(page);
  const tried = inFrame.locator('.course > .s:has([data-felt])').first(), word = tried.locator('[data-felt]').first();
  await word.hover();
  await expect(word).toHaveCSS('outline-style', 'none');
  await expect(tried).toHaveCSS('outline-style', 'none');
  await expect(tag).toHaveCount(0);
});

test.describe(() => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('on a phone, a word tapped shows its field, lit, and the keyboard stays down so the page can still be seen; no tag', async ({ page }) => {
    await open(page);
    const faq = parts(KURS).findIndex(p => p._block === 'faq') + 1, question = ['sections', faq - 1, 'items', 0, 'question'];
    await page.frameLocator('#siden').locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) [data-felt="items.0.question"]`).tap();
    await expect(page.locator('#panel-title')).toContainText(`${faq} ·`);
    await expect(page.locator(`#panel .fld:has([data-path="${question.join('.')}"])`)).toHaveClass(/km-blink/);
    await expect(field(page, question)).not.toBeFocused();
    await expect(page.frameLocator('#siden').locator('body > .km-navn'), 'no tag: a finger has no pointing').toHaveCount(0);
  });
});
