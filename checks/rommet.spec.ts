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
// - a draft of its own (module E10): while /kurs/ shows the page, Lagre keeps her work in the page's draft on GitHub and Publiser puts
//   it live, the draft going with it; the draft is where her work starts on any machine; one begun before the page was saved in the
//   form is said so.
// - the earlier versions (module E11): every save listed under its day, with what changed; one looked at on the page without changing anything, and
//   made her draft again with Angre to take it back; older ones fetched; the draft's saves among them while /kurs/ shows the page.
// - a save the checks stop: the message, once, at once or the next time she opens the room; her work her draft again, and saved once more
//   without a warning, whether GitHub has set the stopped one aside yet or not.
// - photos (module E6): picked from the site's own, in small copies, and drawn; the focus point tapped on the photo, the numbers, the
//   crops and the page following; a new photo made anew here (a JPG, at most 2400 pixels, upright, nothing else from the phone), on the
//   page at once, kept in this browser, and sent only with a save that uses it; one nothing uses deleted. GitHub's side is played here too; the server's is in
//   src/lib/opplasting.test.ts, bildenavn.test.ts and github.test.ts.
import { test, expect, type Page, type Request } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parse } from 'yaml';
import { form, choices, type Config, type Field, type Path } from '../src/lib/regler';
import sharp from 'sharp';
import { dist, PRACTICE, blob, practised } from './pages';
import { unquote } from '../src/lib/sitat';

const ROOM = 'http://localhost:4398/klipperommet/';
// The pages the room is handed here: practice pages of their own, never the live content files, which change with every real edit
// (checks/pages.ts, PRACTICE). Every page these checks open gets them; given() below changes them further.
const FILES = PRACTICE;
test.beforeEach(({ context }) => context.route(ROOM, route => practised(route)));
const config: Config = parse(readFileSync('.pages.yml', 'utf8'));

test.use({ viewport: { width: 1280, height: 800 } });

// The room, open on a page, the page drawn
async function open(page: Page, side: keyof typeof FILES = 'kurset') {
  await page.goto(ROOM);
  await settled(page);
  if (side !== 'kurset') {
    await page.locator('#side').selectOption(side);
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
type Draft = { text: string; version: string; base: string; by: string; saved: string };
type Data = { saving: boolean; sides: { text: string; version: string; shown: boolean; utkast: Draft | null }[] };
const given = (page: Page, change: (d: Data) => void) => page.route(ROOM, route => practised<Data>(route, change));
const saved = (page: Page, text: string) => given(page, d => Object.assign(d.sides[0], { text, version: blob(text) }));
// A drawing asked for: a POST to /klipperommet/<page>/ (Lagre's address has no slash at the end)
const drawing = (r: Request) => r.method() === 'POST' && r.url().startsWith(ROOM) && r.url().endsWith('/');
// The drafts this browser keeps (draft.ts), by their keys: everything the room keeps but the mark that the welcome was seen (welcome.ts)
// and her saves not known to be live yet
const keptDrafts = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter(k => k !== 'klipperommet:velkommen' && !k.endsWith(':lagret')));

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
  const every = (JSON.parse(readFileSync('src/data/katalog.json', 'utf8')).sections as { _block: string; items?: unknown[] }[])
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
  const faq = every.findIndex(p => p._block === 'faq'), questions = every[faq].items!.length;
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
    const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', y: number, buttons = 1) => cdp.send('Input.dispatchMouseEvent', { type, x: from.x, y, button: 'left', buttons, clickCount: 1, pointerType: 'pen' });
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
  expect(await keptDrafts(page), 'nothing left to keep').toEqual([]);
});

test('a draft from before the page was saved elsewhere is said so; she keeps it, or starts from the page as saved', async ({ page }) => {
  // The version the room gives a page is git's own id for its file, the one GitHub gives for it too: the live file here, as the server
  // hands it over (a request of the check's own, which the practice pages don't reach)
  const data = await page.request.get(ROOM).then(r => r.text());
  expect(JSON.parse(data.match(/id="sidene">(.*?)<\/script>/s)![1]).sides[0].version).toBe(execFileSync('git', ['hash-object', 'src/data/kurs.json'], { encoding: 'utf8' }).trim());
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
  expect(await page.locator('#velkommen').evaluate((d: HTMLDialogElement) => d.open), 'the welcome waits: it would open at every visit').toBe(false);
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
  expect(await keptDrafts(page), 'her draft is still kept').toEqual(['klipperommet:kurset']);
});

test('Publiser sends the draft with the version it began from, once she has seen the whole page and approved it; saved, it is forgotten, and the status line follows the checks until it is live', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; d.sides[0].shown = true; });
  const saves = await saving(page), drafts = posted(page);
  const asked = await checks(page, 'venter', 'sjekkes', 'ferdig');
  await open(page);
  await expect(page.locator('#publiser')).toHaveText('Publiser');
  await expect(page.locator('#lagre'), 'and Lagre beside it').toHaveText('Lagre');
  await expect(page.locator('#hvor')).toHaveText('Kurset vises for alle på filmlabung.no/kurs/');
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  // Publiser shows the whole page first; going back, by the button or Esc, sends nothing
  const overview = page.locator('#ov');
  for (const back of [() => overview.getByRole('button', { name: 'Noe er ikke riktig? Gå tilbake' }).click(), () => page.keyboard.press('Escape')]) {
    await page.locator('#publiser').click();
    await expect(overview.locator('#ov-tittel')).toHaveText('Se over siden før den publiseres');
    await expect(overview.locator('iframe')).toHaveCount(1);
    await back();
    await expect(overview).toBeHidden();
  }
  expect(saves, 'nothing sent before she approves').toEqual([]);
  await page.locator('#publiser').click();
  await overview.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await expect(overview).toBeHidden();
  await expect(status(page)).toHaveText('Kurset er lagret. De automatiske sjekkene går nå; det tar 5–10 minutter …');
  expect(saves).toEqual([{ side: 'kurset', text: drafts.at(-1), base: blob(KURS), utkast: '', til: 'siden' }]);
  await expect(page.locator('#publiser')).toHaveAttribute('aria-disabled', 'true');
  expect(await keptDrafts(page), 'nothing left to keep').toEqual([]);
  // The checks, asked every ten seconds: waiting, running, then live
  await after(page, 'Publisert ✓ Kurset er ute på filmlabung.no/kurs/.');
  expect(asked.times).toBe(3);
  await expect(status(page)).toHaveClass(/ok/);
  // The next save replaces the version this one made
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film sammen');
  await settled(page);
  await page.locator('#publiser').click();
  await page.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1].base).toBe(SAVED.version);
});

// A save the checks stopped: the status line, and the message over the room
const STOPPED = 'Endringen i Kurset er ikke publisert ennå. Siden er som før, og arbeidet ditt er tatt vare på her.';
const notOut = (page: Page) => page.locator('#ikke-ute');

test('a page /kurs/ does not show is saved for later; a save the checks stop, or a newer one takes over, is said', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; });
  await saving(page);
  await checks(page, 'stoppet');
  await open(page);
  await expect(page.locator('#lagre')).toHaveText('Lagre');
  await expect(page.locator('#publiser'), 'nothing to publish: /kurs/ does not show it').toBeHidden();
  await expect(page.locator('#hvor')).toHaveText('Kurset vises ikke for alle ennå');
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await after(page, STOPPED);
  await notOut(page).getByRole('button', { name: 'Lukk' }).click();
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
  expect(saves[1]).toEqual({ side: 'kurset', text: draft, base: blob(elsewhere), utkast: '', til: 'siden' });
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

// When a save is stopped (README). The checks say so some minutes after it; GitHub then puts the page back to what it was (.github/
// angre.ts), so the room may find it either way. `later` is the page with the headline she gives it here.
const later = (title = 'Lær å lage film') => { const d = JSON.parse(KURS); d.sections[0].title = title; return `${JSON.stringify(d, null, 2)}\n`; };
const headline = (page: Page) => field(page, ['sections', 0, 'title']);
// Saved, and the room left before the checks are done
async function savedAndLeft(page: Page, set: (d: Data) => void = () => {}, answer: { json: object } = { json: { ...SAVED, version: blob(later()) } }) {
  await given(page, d => { d.saving = true; set(d); });
  const saves = await saving(page, answer);
  await checks(page, 'sjekkes');
  await open(page);
  await part(page, 1);
  await headline(page).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await expect(status(page)).toContainText('De automatiske sjekkene går nå');
  expect(await keptDrafts(page)).toEqual([]);
  await page.unrouteAll({ behavior: 'wait' });
  return saves;
}

test('a save the checks stop: the message says it is not her doing, once; her work is her draft again, kept, and can be saved once more', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; d.sides[0].shown = true; });
  const saves = await saving(page), drafts = posted(page);
  await checks(page, 'sjekkes', 'stoppet');
  await open(page);
  await part(page, 1);
  await headline(page).fill('Lær å lage film');
  await settled(page);
  const mine = drafts.at(-1);
  await page.locator('#publiser').click();
  await page.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await after(page, STOPPED);
  await expect(notOut(page)).toBeVisible();
  await expect(notOut(page).locator('h2')).toHaveText('Endringen er ikke publisert ennå.');
  await expect(notOut(page).locator('h2')).toBeFocused();
  await expect(notOut(page).locator('p')).toHaveText('Du har ikke gjort noe galt. Ta kontakt med nettsideansvarlig, så ordner det seg.');
  await notOut(page).getByRole('button', { name: 'Lukk' }).click();
  await expect(notOut(page)).toBeHidden();
  expect(drafts.at(-1), 'the page still shows her work').toBe(mine);
  await expect(page.locator('#panel-title')).toContainText('1 ·');
  expect(await keptDrafts(page)).toEqual(['klipperommet:kurset']);
  for (const button of ['#lagre', '#publiser']) await expect(page.locator(button)).toHaveAttribute('aria-disabled', 'false');
  // Told once: opened again, the page as it was before, she has her draft, and no message or warning
  await page.reload();
  await settled(page);
  expect(drafts.at(-1)).toBe(mine);
  await expect(page.locator('#melding')).toHaveText('Utkastet ditt fra denne nettleseren er hentet fram igjen.');
  await expect(page.locator('#varsel')).toBeHidden();
  await expect(notOut(page)).toBeHidden();
  // Saved again, it says every version it comes after: the page as it was, if the stopped save has been set aside, or that save
  await page.locator('#publiser').click();
  await page.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1]).toEqual({ side: 'kurset', text: mine, base: SAVED.version, utkast: '', til: 'siden', eller: { side: [blob(KURS), SAVED.version], utkast: [''] } });
});

test('stopped after she had left: told the next time she opens the room, with her work back on the page, and Angre to take it off; told once', async ({ page }) => {
  const drafts = posted(page);
  await savedAndLeft(page);
  // GitHub has set it aside: the page is as it was before it
  await given(page, d => { d.saving = true; });
  const saves = await saving(page), asked = await checks(page, 'stoppet');
  await page.reload();
  await expect(notOut(page)).toBeVisible();
  await settled(page);
  await expect(status(page)).toHaveText(STOPPED);
  expect(drafts.at(-1), 'her work is on the page').toBe(later());
  await expect(page.locator('#varsel'), 'nobody else has saved it').toBeHidden();
  await page.keyboard.press('Escape');
  await page.locator('#angre').click();
  await settled(page);
  expect(drafts.at(-1), 'Angre: the page as it is saved').toBe(KURS);
  await page.locator('#gjor-om').click();
  await settled(page);
  expect(drafts.at(-1)).toBe(later());
  // Opened once more: her draft kept, no second message, and nothing left to ask about
  await page.reload();
  await settled(page);
  expect(drafts.at(-1)).toBe(later());
  await expect(notOut(page)).toBeHidden();
  expect(asked.times).toBe(1);
  await page.locator('#lagre').click();
  await expect.poll(() => saves.length).toBe(1);
  expect(saves[0]).toMatchObject({ text: later(), base: blob(KURS), eller: { side: [blob(KURS), blob(later())], utkast: [''] } });
});

test('back while the checks run, or just as they stop it: the save followed on; what she changes meanwhile is kept', async ({ page }) => {
  await page.clock.install();
  const drafts = posted(page);
  await savedAndLeft(page);
  // Main still holds the stopped save when she is back
  const there = (d: Data) => { d.saving = true; Object.assign(d.sides[0], { text: later(), version: blob(later()) }); };
  await given(page, there);
  await checks(page, 'sjekkes', 'stoppet');
  await page.reload();
  await settled(page);
  await expect(status(page)).toHaveText('Kurset er lagret. De automatiske sjekkene går nå; det tar 5–10 minutter …');
  await part(page, 1);
  await headline(page).fill('Lær å lage film sammen');
  await settled(page);
  await after(page, STOPPED);
  await expect(notOut(page)).toBeVisible();
  expect(drafts.at(-1)).toBe(later('Lær å lage film sammen'));
  await expect(headline(page)).toHaveValue('Lær å lage film sammen');
  // Opened again once it is set aside: no warning, her draft as she left it
  await page.unrouteAll({ behavior: 'wait' });
  await given(page, d => { d.saving = true; });
  await page.reload();
  await settled(page);
  expect(drafts.at(-1)).toBe(later('Lær å lage film sammen'));
  await expect(page.locator('#varsel')).toBeHidden();
  await expect(notOut(page)).toBeHidden();
  // And put out after all, as it was, by whoever looks after the code: nothing left to keep
  await page.evaluate(text => { const k = JSON.parse(localStorage.getItem('klipperommet:kurset')!); localStorage.setItem('klipperommet:kurset', JSON.stringify({ ...k, text })); }, later());
  await page.unrouteAll({ behavior: 'wait' });
  await given(page, there);
  await page.reload();
  await settled(page);
  await expect(page.locator('#lagre')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#varsel')).toBeHidden();
});

test('a save that went well after she had left is not announced, and nothing of it is kept', async ({ page }) => {
  await savedAndLeft(page);
  await given(page, d => { d.saving = true; Object.assign(d.sides[0], { text: later(), version: blob(later()) }); });
  const asked = await checks(page, 'ferdig');
  await page.reload();
  await settled(page);
  await expect.poll(() => asked.times).toBe(1);
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage))).toEqual(['klipperommet:velkommen']);
  await expect(status(page)).toHaveText('');
  await expect(notOut(page)).toBeHidden();
});

test('stopped after she had left, and somebody else has saved the page since: her work is back, with the warning, and she chooses', async ({ page }) => {
  const elsewhere = KURS.replace('"name": "Vinterkurs 2027"', '"name": "Sommerkurs 2027"'), drafts = posted(page);
  await savedAndLeft(page);
  await given(page, d => { d.saving = true; Object.assign(d.sides[0], { text: elsewhere, version: blob(elsewhere) }); });
  const saves = await saving(page);
  await checks(page, 'stoppet');
  await page.reload();
  await expect(notOut(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await settled(page);
  expect(drafts.at(-1)).toBe(later());
  await expect(page.locator('#varsel')).toBeVisible();
  await page.locator('#varsel button', { hasText: 'Behold utkastet' }).click();
  await page.locator('#lagre').click();
  await expect.poll(() => saves.length).toBe(1);
  expect(saves[0], 'she has seen it now: held to that version only').toEqual({ side: 'kurset', text: later(), base: blob(elsewhere), utkast: '', til: 'siden' });
});

test('two saves close together, the second stopped: the first steps aside and is followed on, and she is told', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; });
  await saving(page);
  await checks(page, 'erstattet', 'erstattet', 'stoppet');
  await open(page);
  await part(page, 1);
  await headline(page).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await after(page, 'En nyere lagring kom rett etter. Den sjekkes nå, med denne.');
  await after(page, STOPPED);
  await expect(notOut(page)).toBeVisible();
});

test('a draft on GitHub the checks stop, and a Publiser that took it away: the draft there before is what is saved again', async ({ page }) => {
  await page.clock.install();
  const draft = onGitHub();
  await given(page, d => { d.saving = true; Object.assign(d.sides[0], { shown: true, utkast: draft }); });
  const saves = await saving(page, { json: { ...DRAFTED, version: 'a'.repeat(40) } });
  await checks(page, 'stoppet');
  await open(page);
  await part(page, 1);
  await headline(page).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await expect(page.locator('#utkast')).toHaveText('Utkastet er lagret, ikke publisert');
  await after(page, STOPPED);
  await page.keyboard.press('Escape');
  await expect(page.locator('#utkast'), 'her change is only here again').toHaveText('Utkastet huskes på denne maskinen');
  await page.locator('#publiser').click();
  await page.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1]).toMatchObject({ til: 'siden', base: blob(KURS), eller: { side: [blob(KURS)], utkast: [draft.version, 'a'.repeat(40)] } });
});

test('the message comes while she types on the page: her words are kept', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; });
  await saving(page);
  await checks(page, 'stoppet');
  await open(page);
  await part(page, 1);
  await headline(page).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await expect(status(page)).toContainText('er lagret');
  const h2 = page.frameLocator('#siden').locator('.course > .s').first().locator('h2 [data-felt], h2').first();
  await h2.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' sammen');
  await after(page, STOPPED);
  await expect(notOut(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await settled(page);
  expect(JSON.parse(await page.evaluate(() => JSON.parse(localStorage.getItem('klipperommet:kurset')!).text)).sections[0].title).toContain('sammen');
});

// Module E10, a draft of its own. GitHub's side is played as above: a draft saved is answered with its file's version, and who and when.
const DRAFTED = { version: 'e'.repeat(40), commit: 'f'.repeat(40), by: 'Bilge', saved: '2027-01-09T13:03:00.000Z' };
// The course page's draft on GitHub, as the room is handed it: the course under another name, begun from the page at this version
const onGitHub = (base = blob(KURS), name = 'Vinterkurs 2027 B'): Draft => {
  const d = JSON.parse(KURS);
  d.course.name = name;
  return { text: `${JSON.stringify(d, null, 2)}\n`, version: DRAFTED.version, base, by: 'Bilge', saved: DRAFTED.saved };
};

test('while /kurs/ shows the page, Lagre keeps her work in its draft on GitHub, which nobody else sees; Publiser puts it live, and the draft goes with it', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; d.sides[0].shown = true; });
  const saves = await saving(page, { json: DRAFTED }, { json: SAVED }), drafts = posted(page);
  await checks(page, 'ferdig');
  await open(page);
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await expect(status(page)).toHaveText('Utkastet er lagret, og vises ikke for alle før du trykker Publiser. De automatiske sjekkene går nå; det tar 5–10 minutter …');
  await expect(page.locator('#ov'), 'no overview: nothing goes live').toBeHidden();
  expect(saves).toEqual([{ side: 'kurset', text: drafts.at(-1), base: blob(KURS), utkast: '', til: 'utkast' }]);
  await expect(page.locator('#utkast')).toHaveText('Utkastet er lagret, ikke publisert');
  await expect(page.locator('#lagre')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#publiser'), 'the draft saved can be published').toHaveAttribute('aria-disabled', 'false');
  expect(await keptDrafts(page), 'nothing left to keep in the browser').toEqual([]);
  await after(page, 'Lagret ✓ Utkastet er sjekket, og ligger på forhåndsvisningen: filmlabung.no/kurs/forhandsvisning/utkast-kurset/');
  // Publiser: the overview, then the draft on the page, in place of the version it began from, and the draft on GitHub taken away
  await page.locator('#publiser').click();
  await page.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1]).toEqual({ side: 'kurset', text: drafts.at(-1), base: blob(KURS), utkast: DRAFTED.version, til: 'siden' });
  await after(page, 'Publisert ✓ Kurset er ute på filmlabung.no/kurs/.');
  await expect(page.locator('#utkast')).toHaveText('Utkastet huskes på denne maskinen');
  await expect(page.locator('#publiser')).toHaveAttribute('aria-disabled', 'true');
});

test("the page's draft on GitHub is where her work starts, on any machine, said with who saved it and when", async ({ page }) => {
  const draft = onGitHub();
  await given(page, d => { d.saving = true; d.sides[0].shown = true; d.sides[0].utkast = draft; });
  const sent = posted(page);
  await open(page);
  expect(sent.at(-1), 'the draft is drawn').toBe(draft.text);
  await expect(page.locator('#melding')).toHaveText(new RegExp(`^Utkastet som Bilge lagret lørdag 9\\. januar ${new Date().getFullYear() === 2027 ? '' : '2027 '}kl\\. \\d\\d\\.03, er hentet fram\\. Det er ikke publisert ennå\\.$`));
  await expect(page.locator('#varsel')).toBeHidden();
  await expect(page.locator('#utkast')).toHaveText('Utkastet er lagret, ikke publisert');
  await expect(page.locator('#lagre')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#publiser')).toHaveAttribute('aria-disabled', 'false');
  // A change on top of it is kept in this browser, with the draft it began from, and is hers again after a reload
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  await expect(page.locator('#utkast')).toHaveText('Utkastet huskes på denne maskinen');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('klipperommet:kurset')!).utkast)).toBe(draft.version);
  const mine = sent.at(-1);
  await page.reload();
  await settled(page);
  expect(sent.at(-1)).toBe(mine);
  await expect(page.locator('#melding')).toHaveText('Utkastet ditt fra denne nettleseren er hentet fram igjen.');
  await expect(page.locator('#varsel')).toBeHidden();
});

test('a draft begun before the page was saved in the form is said so: kept, it is published over that change; or she starts from the page as saved', async ({ page }) => {
  const elsewhere = KURS.replace('"name": "Vinterkurs 2027"', '"name": "Sommerkurs 2027"'), draft = onGitHub(blob(KURS));
  await given(page, d => { d.saving = true; Object.assign(d.sides[0], { shown: true, text: elsewhere, version: blob(elsewhere), utkast: draft }); });
  const saves = await saving(page), sent = posted(page);
  await open(page);
  await expect(page.locator('#varsel')).toBeVisible();
  expect(sent.at(-1), 'her draft is what the page shows').toBe(draft.text);
  await page.locator('#varsel button', { hasText: 'Behold utkastet' }).click();
  await page.locator('#publiser').click();
  await page.getByRole('button', { name: 'Godkjenn og publiser' }).click();
  await expect.poll(() => saves.length).toBe(1);
  expect(saves[0]).toEqual({ side: 'kurset', text: draft.text, base: blob(elsewhere), utkast: draft.version, til: 'siden' });
  // Or she starts from the page as saved in the form, and Angre brings the draft back
  await page.reload();
  await settled(page);
  await page.locator('#varsel [data-nytt]').click();
  await settled(page);
  expect(sent.at(-1)).toBe(elsewhere);
  await press(page, '#angre');
  expect(sent.at(-1)).toBe(draft.text);
});

test('a draft saved from another machine meanwhile: Lagre is refused, and she keeps hers, or starts from that one', async ({ page }) => {
  const other = onGitHub(blob(KURS), 'Vinterkurs 2027 C');
  await given(page, d => { d.saving = true; d.sides[0].shown = true; });
  const saves = await saving(page, { status: 409, json: { melding: 'Ikke lagret: siden er lagret et annet sted etter at du begynte.', text: KURS, version: blob(KURS), utkast: other } });
  const sent = posted(page);
  await open(page);
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  const mine = sent.at(-1)!;
  await page.locator('#lagre').click();
  await expect(page.locator('#varsel')).toBeVisible();
  await expect(status(page)).toHaveText('Ikke lagret: siden er lagret et annet sted etter at du begynte. Velg i den gule boksen.');
  expect(sent.at(-1), 'hers is still what the page shows').toBe(mine);
  // Kept: Lagre now replaces the other draft
  await page.locator('#varsel button', { hasText: 'Behold utkastet' }).click();
  await page.locator('#lagre').click();
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1]).toEqual({ side: 'kurset', text: mine, base: blob(KURS), utkast: other.version, til: 'utkast' });
  // Saved, so the browser forgets her change; the page loaded again starts without it, and she makes it again
  await expect(status(page)).toContainText('Utkastet er lagret, og vises ikke');
  // Or she starts from the other one
  await page.unrouteAll({ behavior: 'wait' });
  await given(page, d => { d.saving = true; d.sides[0].shown = true; });
  await saving(page, { status: 409, json: { melding: 'Ikke lagret: siden er lagret et annet sted etter at du begynte.', text: KURS, version: blob(KURS), utkast: other } });
  await page.reload();
  await settled(page);
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  await page.locator('#lagre').click();
  await page.locator('#varsel [data-nytt]').click();
  await settled(page);
  expect(sent.at(-1)).toBe(other.text);
  await expect(page.locator('#lagre')).toHaveAttribute('aria-disabled', 'true');
});

// Module E11, the earlier versions ("Tidligere versjoner"). This copy reads nothing from GitHub, so the server's answer is played here:
// the list as src/lib/versjoner.ts makes it (its tests: versjoner.test.ts; GitHub's side: github.test.ts).
type Version = { commit: string; tid: string; av: string; sa: string; hvor: string; utkast: boolean; stoppet?: boolean; tekst: string | null };
const version = (n: number, tid: string, tekst: string | null, more: Partial<Version> = {}): Version =>
  ({ commit: String(n).repeat(40), tid, av: 'Bilge', sa: 'Lagret', hvor: 'Klipperommet', utkast: false, tekst, ...more });
// The practice page with its first part's headline, and its parts, as they were
const was = (title: string, keep = 4) => {
  const d = JSON.parse(KURS);
  d.sections[0].title = title;
  d.sections = d.sections.slice(0, keep);
  return `${JSON.stringify(d, null, 2)}\n`;
};
// The lists the room asks for in turn, answered by these; what it asked, kept
async function versioned(page: Page, ...answers: object[]) {
  const asked: URLSearchParams[] = [];
  await page.route(url => url.pathname === '/klipperommet/versjoner', route => {
    asked.push(new URL(route.request().url()).searchParams);
    return route.fulfill({ json: answers.shift() });
  });
  return asked;
}
// Each save as the list says it: its time, the stamp (and mark), what changed, who and where; and the days they are under
const rows = (page: Page) => page.locator('#panel .ver').evaluateAll(rs => rs.map(r => [...r.children].map(c => c.textContent!.replace(/\s+/g, ' ').trim()).join(' | ')));
const days = (page: Page) => page.locator('#panel .dag').allTextContents();

// Times as she reads them in Norway (GitHub's checks run on UTC), on a day in 2026 (a year not this one is said)
test.describe(() => {
  test.use({ timezoneId: 'Europe/Oslo' });
  test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-06T12:00:00Z')));

  test('Tidligere versjoner: every save, newest first, with when, who, where and what changed; one looked at is on the page, and nothing changes until «Gå tilbake til denne», which Angre takes back', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    const older = was('Gammel overskrift'), first = was('Eldste overskrift', 3);
    const asked = await versioned(page,
      { versjoner: [version(1, '2026-12-05T17:16:00Z', KURS), version(2, '2026-12-04T10:37:00Z', older, { av: 'christopherdepauw', hvor: 'skjemaet' })], forrige: first, eldre: 'c2' },
      { versjoner: [version(3, '2026-12-02T19:41:00Z', first, { sa: 'Endret', av: 'Christopher DePauw', hvor: '' })], forrige: null, eldre: null });
    const sent = posted(page);
    await open(page);
    await page.locator('#versjoner').click();
    await expect(page.locator('#panel-title')).toHaveText('Tidligere versjoner');
    await expect(page.locator('#versjoner')).toHaveAttribute('aria-expanded', 'true');
    expect(asked.map(String)).toEqual(['side=kurset']);
    await expect.poll(() => rows(page)).toEqual([
      '18.16 | Lagret Lagret nå | Endret 1 · Tekst. | Bilge · Klipperommet',
      '11.37 | Lagret | Endret 1 · Tekst. La til 4 · Oppfordring. | christopherdepauw · skjemaet',
    ]);
    expect(await days(page)).toEqual(['lørdag 5. desember', 'fredag 4. desember']);
    await expect(page.locator('#panel .ver').nth(1).locator('.hva > span'), 'a line for each kind of change').toHaveText(['Endret 1 · Tekst.', 'La til 4 · Oppfordring.']);
    await expect(page.locator('#panel .spill'), 'the playhead at the top: now').toHaveText('Nå');
    // Looked at: the page in the frame is that version, with no marks; her draft is as it was, and Lagre says why it saves nothing
    await page.locator('#panel .ver').nth(1).click();
    await settled(page);
    await expect(page.locator('#panel-title')).toHaveText('Tidligere versjon');
    await expect(page.locator('#panel .panel-h p')).toHaveText('fredag 4. desember kl. 11.37');
    await expect(page.locator('#panel .panel-h .over'), 'the page\'s name over the heading').toHaveText('Kurset');
    expect(await rows(page), 'the one looked at, the playhead on it').toEqual(['11.37 | Lagret | Endret 1 · Tekst. La til 4 · Oppfordring. | christopherdepauw · skjemaet']);
    await expect(page.locator('#panel .spill')).toHaveText('');
    await expect(page.frameLocator('#siden').locator('.course > .s').first()).toContainText('Gammel overskrift');
    expect(await marks(page)).toEqual([]);
    expect(sent.at(-1)).toBe(older);
    await page.locator('#lagre').click({ force: true });
    await expect(page.locator('#melding')).toHaveText('Du ser på en tidligere versjon. Trykk «Gå tilbake til denne» for å fortsette fra den, eller «Tilbake».');
    // Back to the list: her page again, with its marks
    await press(page, '#panel [data-view="versjoner"]');
    await expect(page.locator('#panel-title')).toHaveText('Tidligere versjoner');
    expect(sent.at(-1)).toBe(KURS);
    expect(await marks(page)).toEqual(['1', '2', '3', '4']);
    // The newest is the page as she has it: nothing to go back to
    await page.locator('#panel .ver').first().click();
    await settled(page);
    await expect(page.locator('#panel .acts')).toHaveText('Dette er siden slik du har den nå.');
    await press(page, '#panel [data-view="versjoner"]');
    // Older ones, from where the list ended: added below, the keyboard on the first of them
    await page.locator('#panel [data-eldre]').click();
    await expect.poll(() => rows(page)).toHaveLength(3);
    expect(asked.map(String)).toEqual(['side=kurset', 'side=kurset&etter=c2']);
    expect((await rows(page))[2]).toBe('20.41 | Endret i koden | Første versjon. | Christopher DePauw');
    expect(await days(page)).toEqual(['lørdag 5. desember', 'fredag 4. desember', 'onsdag 2. desember']);
    await expect(page.locator('#panel .ver').nth(2)).toBeFocused();
    await expect(page.locator('#panel [data-eldre]'), 'none older').toHaveCount(0);
    // «Gå tilbake til denne»: it is her draft, one step for Angre, kept in the browser, for Lagre to save
    await page.locator('#panel .ver').nth(1).click();
    await settled(page);
    await press(page, '#panel [data-tilbake]');
    await expect(page.locator('#panel')).toBeHidden();
    await expect(page.locator('#melding')).toHaveText('Siden er nå slik den var fredag 4. desember kl. 11.37. Trykk Lagre for å lagre den slik. Angre henter det du hadde, tilbake.');
    await expect(page.locator('#angre')).toBeFocused();
    await expect(page.locator('#lagre')).toHaveAttribute('aria-disabled', 'false');
    expect(JSON.parse(sent.at(-1)!)).toEqual(JSON.parse(older));
    expect(await marks(page)).toEqual(['1', '2', '3', '4']);
    expect(JSON.parse(await page.evaluate(() => JSON.parse(localStorage.getItem('klipperommet:kurset')!).text))).toEqual(JSON.parse(older));
    await press(page, '#angre');
    await expect(page.locator('#melding')).toHaveText('Angret: Gikk tilbake til versjonen fra fredag 4. desember kl. 11.37.');
    expect(sent.at(-1)).toBe(KURS);
    await expect(page.locator('#lagre')).toHaveAttribute('aria-disabled', 'true');
    // Opened again from the bar, the list is fetched anew
    await page.locator('#versjoner').click();
    await expect.poll(() => asked.length).toBe(3);
    expect(errors).toEqual([]);
  });

  test('Tidligere versjoner: a save the checks stopped is marked, is not the one that counts, and can be gone back to', async ({ page }) => {
    const stopped = was('Stoppet overskrift'), older = was('Gammel overskrift');
    await versioned(page, { versjoner: [version(1, '2026-12-05T17:16:00Z', KURS), version(2, '2026-12-05T17:00:00Z', stopped, { stoppet: true }), version(3, '2026-12-04T10:37:00Z', older)], forrige: null, eldre: null });
    const sent = posted(page);
    await open(page);
    await page.locator('#versjoner').click();
    await expect.poll(() => rows(page)).toEqual([
      '18.16 | Lagret Lagret nå | Endret 1 · Tekst. | Bilge · Klipperommet',
      '18.00 | Ikke publisert | Endret 1 · Tekst. | Bilge · Klipperommet',
      '11.37 | Lagret | Første versjon. | Bilge · Klipperommet',
    ]);
    await page.locator('#panel .ver').nth(1).click();
    await settled(page);
    await press(page, '#panel [data-tilbake]');
    await settled(page);
    expect(JSON.parse(sent.at(-1)!).sections[0].title).toBe('Stoppet overskrift');
    // The newest of all stopped: the one before it is what is saved now
    await page.unrouteAll({ behavior: 'wait' });
    await versioned(page, { versjoner: [version(2, '2026-12-05T17:00:00Z', stopped, { stoppet: true }), version(3, '2026-12-04T10:37:00Z', older)], forrige: null, eldre: null });
    await page.locator('#versjoner').click();
    await expect.poll(async () => (await rows(page)).map(row => row.split(' | ')[1])).toEqual(['Ikke publisert', 'Lagret Lagret nå']);
  });

  test('Tidligere versjoner while /kurs/ shows the page: its draft\'s saves among them; going back to the page as published, Lagre keeps that as the draft', async ({ page }) => {
    const draft = onGitHub();
    await given(page, d => { d.saving = true; d.sides[0].shown = true; d.sides[0].utkast = draft; });
    await versioned(page, { versjoner: [version(5, '2027-01-09T13:03:00Z', draft.text, { sa: 'Lagret som utkast', utkast: true }), version(1, '2026-12-05T17:16:00Z', KURS, { sa: 'Publisert' })], forrige: null, eldre: null });
    const saves = await saving(page, { json: DRAFTED });
    await checks(page, 'venter');
    await open(page);
    await page.locator('#versjoner').click();
    await expect.poll(() => rows(page)).toEqual([
      '14.03 | Utkast | Endret Hele siden («Kurset»). | Bilge · Klipperommet',
      '18.16 | Publisert Vises nå | Første versjon. | Bilge · Klipperommet',
    ]);
    expect(await days(page), 'a day in another year says its year').toEqual(['lørdag 9. januar 2027', 'lørdag 5. desember']);
    await expect(page.locator('#panel .stamp.publisert')).toHaveText('Publisert');
    await page.locator('#panel .ver').nth(1).click();
    await settled(page);
    await press(page, '#panel [data-tilbake]');
    await expect(page.locator('#melding')).toHaveText('Siden er nå slik den var lørdag 5. desember kl. 18.16. Lagre den som utkast, eller publiser den. Angre henter det du hadde, tilbake.');
    await page.locator('#lagre').click();
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]).toMatchObject({ side: 'kurset', til: 'utkast', utkast: draft.version });
    expect(JSON.parse(saves[0].text)).toEqual(JSON.parse(KURS));
  });

  test('Tidligere versjoner in the copy on the Mac: it says it reads none here', async ({ page }) => {
    await open(page);
    await page.locator('#versjoner').click();
    await expect(page.locator('#panel .msg')).toHaveText('Dette er en prøve på denne maskinen: tidligere versjoner hentes bare på filmlabung.no.');
  });
});

// The bar on one line on a PC from 1280 px (module E10), its buttons' words shown where there is room (from 1500 px; the earlier
// versions' from 1640 px): every group of it side by side, at the widths where a word comes or the name narrows
// Also with Publiser beside Lagre, as once /kurs/ shows the page (found 2026-12-07: two lines at 1280, 1400, 1500 and 1640 px): the
// line about the draft then goes under the two buttons
for (const shown of [false, true]) test(`on a PC the bar is one line, from 1280 px up, with every word shown where there is room for it${shown ? ', also with Publiser' : ''}`, async ({ page }) => {
  if (shown) await given(page, d => { d.sides[0].shown = true; });
  await open(page);
  await expect(page.locator('#publiser')).toBeVisible({ visible: shown });
  for (const width of [1280, 1399, 1400, 1499, 1500, 1519, 1599, 1600, 1639, 1640, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const middles = await page.locator('.bar > :is(.navn, .vis, .verk, .ut)').evaluateAll(groups => groups.map(g => { const r = g.getBoundingClientRect(); return r.top + r.height / 2; }));
    expect(Math.max(...middles) - Math.min(...middles), `${width} px`).toBeLessThan(20);
  }
  await expect(page.locator('#versjoner .ord')).toBeVisible();
});

// The panels' look (2026-12-06, his ask: they read badly): a choice made is white, as the page and width chosen in the bar; a group's
// name white, an orange bar beside it; solid orange with a cut corner only on a button that does something, as on the site
test('in the panels a choice made is white, and only a button that does something is orange with its cut corner', async ({ page }) => {
  await open(page);
  await page.locator('#hele').click();
  const white = 'rgb(244, 244, 240)', orange = 'rgb(255, 86, 0)';
  await expect(page.locator('#panel .chip:has(:checked)').first()).toHaveCSS('background-color', white);
  await expect(page.locator('#panel .grp > legend').first()).toHaveCSS('color', white);
  expect(await page.locator('#panel .grp > legend').first().evaluate(e => getComputedStyle(e, '::before').backgroundColor)).toBe(orange);
  await page.locator('#delene').click();
  const add = page.locator('#panel [data-view="add"]'), cut = (e: Element) => [getComputedStyle(e, '::before').backgroundColor, getComputedStyle(e, '::before').clipPath];
  expect(await add.evaluate(cut)).toEqual([orange, expect.stringMatching(/^polygon/)]);
  expect((await page.locator('#panel [data-view="maler"]').evaluate(cut))[0], 'the other, plain').not.toBe(orange);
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
  await page.locator('#side').selectOption({ label: name });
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
  const back = await next(page, () => page.locator('#side').selectOption('kurset'));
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
const LISTED: { image: string; src: string; srcset: string; ledig?: true }[] = JSON.parse(readFileSync(`${dist}/klipperommet/bilder.json`, 'utf8'));
const isLogo = (p: { image: string }) => p.image.startsWith('/src/assets/stotte/');
const PHOTOS = LISTED.filter(p => !isLogo(p)), LOGOS = LISTED.filter(isLogo);   // the logos are offered only where a logo goes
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
  expect(await dialog(page).locator('[data-bilde]').evaluateAll(bs => bs.map(b => (b as HTMLElement).dataset.bilde)))
    .toEqual([...PHOTOS.filter(p => own(p.image)), ...PHOTOS.filter(p => !own(p.image))].map(p => p.image));
  const current = dialog(page).locator('[aria-current="true"]');
  await expect(current).toHaveAttribute('data-bilde', '/src/assets/kursside/jente_kamera.jpg');
  await expect(current).toContainText('Valgt');
  await expect(current).toBeFocused();
  await expect(dialog(page).locator('.venter'), 'nothing taken away, so nothing waits to be deleted').toHaveCount(0);
  expect(await dialog(page).locator('[data-bilde] img').evaluateAll(imgs => imgs.map(i => [i.getAttribute('src'), i.getAttribute('srcset')])),
    'the small copies only, 240 pixels wide').toEqual([...PHOTOS.filter(p => own(p.image)), ...PHOTOS.filter(p => !own(p.image))].map(p => [p.src, null]));
  expect(PHOTOS.every(p => /^\/_astro\/\S+\.webp 240w, \/_astro\/\S+\.webp \d+w$/.test(p.srcset)), 'each with a bigger copy for the focus point').toBe(true);
  // On a phone as well each photo fills its place in the list, its name under it
  await page.setViewportSize({ width: 375, height: 740 });
  const boxes = await current.evaluate(b => ['img', '.navn'].map(q => b.querySelector(q)!.getBoundingClientRect()).concat(b.getBoundingClientRect()).map(r => [Math.round(r.left), Math.round(r.width), Math.round(r.top)]));
  expect(boxes[0][1], 'the photo').toBeGreaterThan(boxes[2][1] - 16);
  expect([boxes[1][0], boxes[1][2] > boxes[0][2] + 40], 'its name').toEqual([boxes[0][0], true]);
  await page.setViewportSize({ width: 1280, height: 800 });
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
// The site, played: its list of photos (with more of them once it has been updated), and what GitHub takes of a photo sent ahead of a save
const SHA = 'e'.repeat(40);
async function site(page: Page, ...answers: { status?: number; json: object }[]) {
  const played = { more: [] as string[], photos: [] as { innhold: string }[] };
  await page.route(`${ROOM}bilder.json`, route => route.fulfill({ json: [...PHOTOS, ...played.more.map(image => ({ ...PHOTOS[0], image }))] }));
  await page.route(`${ROOM}last-opp`, route => {
    played.photos.push(route.request().postDataJSON());
    return route.fulfill(answers.shift() ?? { json: { sha: SHA } });
  });
  return played;
}
const NEW = /^\/src\/assets\/kursside\/premiere-pa-kulturkammeret-[0-9a-f]{6}\.jpg$/;
const choosePhoto = async (page: Page, buffer: Buffer, name = 'Premiere på Kulturkammeret.jpg') => {
  await pickFor(page, 'top.image');
  await page.locator('#opp-fil').setInputFiles({ name, mimeType: 'image/jpeg', buffer });
  if (name === 'notat.jpg') return;
  await expect(dialog(page), 'chosen: back on the page').toBeHidden({ timeout: 15_000 });
  await settled(page);
};
// Her own copies on the page in the frame, loaded: the shape of each (width by height, to two decimals; an <img> with a srcset gives its size as shown)
const ownCopies = (page: Page) => page.frameLocator('#siden').locator('body').evaluate(async body => {
  const own = [...body.querySelectorAll('img')].filter(i => i.srcset.includes('blob:') || i.src.startsWith('blob:'));
  return Promise.all(own.map(i => { i.loading = 'eager'; return i.decode().then(() => Math.round(i.naturalWidth / i.naturalHeight * 100) / 100); }));
});

test('a new photo is on the page at once, made anew (a JPG, at most 2400 pixels, upright, nothing else from the phone), and goes to GitHub with the save, not before', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; });
  const played = await site(page), drafts = posted(page), saves = await saving(page), asked = await checks(page, 'sjekkes', 'ferdig');
  await open(page);
  await page.locator('#hele').click();
  const photo = await fromPhone(), phone = await sharp(photo).metadata();
  expect([phone.orientation, !!phone.exif], "the phone's photo: on its side, and saying where it was taken").toEqual([6, true]);
  await choosePhoto(page, photo);
  const name = `/src/assets/kursside/${await page.locator('#panel [data-photo="top.image"]').textContent()}`;
  expect(name).toMatch(NEW);
  expect(drafts.at(-1), 'the server is told its size only').toContain(`"image": "/klipperommet/lokalt/1800x2400${name}"`);
  expect(await ownCopies(page), 'and the page shows it, upright').toContainEqual(1800 / 2400);
  expect(await page.frameLocator('#siden').locator('html').evaluate(html => html.outerHTML.includes('klipperommet/lokalt') || html.outerHTML.includes('klipperommet%2Flokalt'))).toBe(false);
  await expect(page.locator('#status')).toHaveText('');
  // In the list, at the top of its folder, and chosen
  await pickFor(page, 'top.image');
  const first = dialog(page).locator('[data-bilde]').first();
  await expect(first).toHaveAttribute('data-bilde', name);
  await expect(first).toContainText('Ikke på nettsiden ennå');
  await expect(first).toContainText('Valgt');
  await page.keyboard.press('Escape');
  expect(played.photos, 'nothing has left her computer yet').toEqual([]);
  // Saved: the photo first, then the text that names it
  await page.locator('#lagre').click();
  await expect(status(page)).toContainText('Kurset er lagret');
  expect(played.photos).toHaveLength(1);
  const made = await sharp(Buffer.from(played.photos[0].innhold, 'base64')).metadata();
  expect([made.format, made.width, made.height, made.exif, made.orientation]).toEqual(['jpeg', 1800, 2400, undefined, undefined]);
  expect(saves).toMatchObject([{ side: 'kurset', bilder: [{ image: name, sha: SHA }] }]);
  expect(JSON.parse(saves[0].text).top.image, 'the text names the photo as the site will').toBe(name);
  // Saved once more before the site has it: named again, not sent again
  await field(page, ['top', 'alt']).fill('Full sal på premieren.');
  await settled(page);
  await page.locator('#lagre').click();
  await expect.poll(() => saves.length).toBe(2);
  expect([played.photos.length, saves[1]]).toMatchObject([1, { bilder: [{ image: name, sha: SHA }] }]);
  // Live: the site's own from now on, and the copy here is let go of
  played.more = [name];
  await expect.poll(async () => { await page.clock.fastForward(10_000); return status(page).textContent(); }, { intervals: [100] }).toContain('Lagret ✓');
  expect(asked.times).toBeGreaterThan(0);
  await pickFor(page, 'top.image');
  await expect(dialog(page).locator(`[data-bilde="${name}"]`)).not.toContainText('Ikke på nettsiden ennå');
});

test('a new photo is kept in this browser until it is saved: after a reload, and when the save is refused or stopped; one left again never leaves', async ({ page }) => {
  await page.clock.install();
  await given(page, d => { d.saving = true; });
  const refused = 'Du er ikke logget inn lenger. Last inn siden på nytt; utkastet ditt er husket.';
  const played = await site(page, { status: 403, json: { melding: refused } }), drafts = posted(page), saves = await saving(page);
  await checks(page, 'stoppet');
  await open(page);
  await page.locator('#hele').click();
  await choosePhoto(page, await fromPhone());
  const name = `/src/assets/kursside/${await page.locator('#panel [data-photo="top.image"]').textContent()}`;
  await page.locator('#lagre').click();
  await expect(status(page), 'the photo refused: no save').toHaveText(refused);
  expect(saves).toEqual([]);
  await page.reload();
  await settled(page);
  expect(await ownCopies(page)).toContainEqual(1800 / 2400);
  await page.locator('#lagre').click();
  await expect.poll(() => saves.length).toBe(1);
  await after(page, STOPPED);
  await page.keyboard.press('Escape');
  await settled(page);
  expect(drafts.at(-1), 'stopped: still hers, and still on the page').toContain(`1800x2400${name}`);
  // Another photo instead: the one left is not sent
  await page.locator('#hele').click();
  await pickFor(page, 'top.image');
  await dialog(page).locator('[data-bilde="/src/assets/kurs/3_opptak_0432.jpg"]').click();
  await settled(page);
  played.photos.length = 0;
  await page.locator('#lagre').click();
  await expect.poll(() => saves.length).toBe(2);
  expect([played.photos, 'bilder' in saves[1]]).toEqual([[], false]);

  // Two weeks on, in no draft: let go of (her drafts in this browser forgotten)
  await page.evaluate(() => Object.keys(localStorage).filter(k => k !== 'klipperommet:velkommen').forEach(k => localStorage.removeItem(k)));
  for (const [days, there] of [[13, 1], [15, 0]]) {
    await page.clock.setSystemTime(Date.now() + days * 24 * 60 * 60_000);
    await page.reload();
    await settled(page);
    await page.keyboard.press('Escape');
    await page.locator('#hele').click();
    await pickFor(page, 'top.image');
    await expect(dialog(page).locator(`[data-bilde="${name}"]`), `after ${days} days`).toHaveCount(there);
  }
});

test('a file that is no photo, and a photo neither the site nor this browser has, are said; the copy on the Mac sends nothing', async ({ page }) => {
  const other = '/src/assets/kursside/fra-en-annen-maskin-0a1b2c.jpg';
  await given(page, d => { d.saving = true; });
  const played = await site(page), saves = await saving(page);
  await checks(page, 'sjekkes');
  await open(page);
  await page.locator('#hele').click();
  await choosePhoto(page, Buffer.from('ikke et bilde'), 'notat.jpg');
  await expect(page.locator('#opp-status')).toHaveText('Bildet kunne ikke leses. Velg et bilde i JPG, PNG eller WebP.');
  await page.keyboard.press('Escape');
  // A draft from another machine, its photo saved a moment ago: not in the list yet, and then it is
  await page.evaluate(([image, base]) => {
    const text = JSON.stringify({ ...JSON.parse(base.text), top: { ...JSON.parse(base.text).top, image } });
    localStorage.setItem('klipperommet:kurset', JSON.stringify({ base: base.version, utkast: '', text }));
  }, [other, { text: KURS, version: blob(KURS) }] as const);
  await page.reload();
  await settled(page);
  await page.locator('#lagre').click();
  await expect(status(page)).toHaveText('Ikke lagret: bildet fra-en-annen-maskin-0a1b2c.jpg er ikke på nettsiden ennå. Er det nettopp lagret fra en annen maskin, vent 5–10 minutter. Ellers velg det på nytt.');
  expect(saves).toEqual([]);
  played.more = [other];
  await page.locator('#lagre').click();
  await expect(status(page)).toContainText('Kurset er lagret');
  expect([saves.length, played.photos]).toEqual([1, []]);

  await page.unrouteAll({ behavior: 'wait' });
  await page.evaluate(() => localStorage.clear());
  const mac = await page.context().newPage(), asked: string[] = [];
  mac.on('request', r => { if (r.method() === 'POST') asked.push(new URL(r.url()).pathname); });
  await open(mac);
  await mac.keyboard.press('Escape');   // the welcome, as nothing is kept in this browser now
  await mac.locator('#hele').click();
  await choosePhoto(mac, await fromPhone());
  expect(await ownCopies(mac)).toContainEqual(1800 / 2400);
  await mac.locator('#lagre').click();
  await expect(status(mac)).toHaveText('Dette er en prøve på denne maskinen: herfra lagres ingenting.');
  expect(asked).not.toContain('/klipperommet/last-opp');
});

test('"Slett bildet": only on a photo nothing uses, asked once more, and refused if it is in use after all; one only here is let go of', async ({ page }) => {
  const OLD = '/src/assets/team/sluttet-0a1b2c.jpg', USED = '/src/assets/kursside/brukt-0a1b2c.jpg', WAS = '/src/assets/kursside/tatt-bort-0a1b2c.jpg';
  await given(page, d => { d.saving = true; });
  await site(page);
  // The site's own photos, none of them free to delete: one an editor has just stopped using is free on the live list, and would get a
  // button too (a person removed from Om oss, 2026-12-16, whose save this check then stopped)
  const sitePhotos = PHOTOS.map(({ ledig, ...p }) => p);
  // WAS: one the site still uses, but no draft does any more (taken away, not yet published)
  await page.route(`${ROOM}bilder.json`, route => route.fulfill({ json: [...sitePhotos, ...[OLD, USED].map(image => ({ ...sitePhotos[0], image, ledig: true })), { ...sitePhotos[0], image: WAS }] }));
  const asked: string[] = [], answers = [{ status: 409, json: { melding: 'Ikke slettet: sluttet-0a1b2c.jpg er i bruk: Om oss.' } }, { json: {} }];
  await page.route(`${ROOM}slett-bilde`, route => { asked.push(route.request().postDataJSON().image); return route.fulfill(answers.shift()!); });
  await open(page);
  await page.locator('#hele').click();
  // In her draft: not to be deleted, though nothing saved uses it
  await pickFor(page, 'top.image');
  await dialog(page).locator(`[data-bilde="${USED}"]`).click();
  await settled(page);
  await pickFor(page, 'top.image');
  const buttons = dialog(page).locator('[data-slett]');
  expect(await buttons.evaluateAll(bs => bs.map(b => (b as HTMLElement).dataset.slett)), 'the photos in use have no button').toEqual([OLD]);
  // WAS: still on the site, so no button yet, and the list says when it comes (Christopher's checks, 2026-12-16)
  await expect(dialog(page).locator('.venter')).toHaveText('«Slett bildet» kommer ved et bilde du har tatt bort når ingen side bruker det lenger, 5–10 minutter etter at endringen er publisert.');
  await expect(buttons).toHaveAccessibleName('Slett bildet sluttet-0a1b2c.jpg');
  await buttons.click();
  await expect(dialog(page).getByRole('button', { name: 'Behold' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(buttons, 'kept: back on its button').toBeFocused();
  expect(asked).toEqual([]);
  const sure = async () => { await buttons.click(); await dialog(page).getByRole('button', { name: 'Ja, slett' }).click(); };
  await sure();
  await expect(page.locator('#opp-status')).toHaveText('Ikke slettet: sluttet-0a1b2c.jpg er i bruk: Om oss.');
  await expect(dialog(page).locator(`[data-bilde="${OLD}"]`)).toBeVisible();
  await sure();
  await expect(page.locator('#opp-status')).toHaveText('sluttet-0a1b2c.jpg er slettet. Det er borte fra nettsiden om 5–10 minutter.');
  await expect(dialog(page).locator(`[data-bilde="${OLD}"]`)).toHaveCount(0);
  await expect(page.locator('#bilder-tittel')).toBeFocused();
  expect(asked).toEqual([OLD, OLD]);
  await page.keyboard.press('Escape');

  // A new photo tried and left again: let go of here, GitHub not asked
  await choosePhoto(page, await fromPhone());
  await pickFor(page, 'top.image');
  await dialog(page).locator('[data-bilde="/src/assets/kurs/3_opptak_0432.jpg"]').click();
  await settled(page);
  await pickFor(page, 'top.image');
  const mine = dialog(page).locator('[data-slett*="premiere-pa-kulturkammeret"]');
  await mine.click();
  await dialog(page).getByRole('button', { name: 'Ja, slett' }).click();
  await expect(page.locator('#opp-status')).toHaveText(/^premiere-pa-kulturkammeret-[0-9a-f]{6}\.jpg er slettet\.$/);
  expect(asked).toHaveLength(2);
  await page.reload();
  await settled(page);
  await page.locator('#hele').click();
  await pickFor(page, 'top.image');
  await expect(dialog(page).locator('[data-bilde*="premiere-pa-kulturkammeret"]')).toHaveCount(0);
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
  // Measured until the page has settled: written into its frame, it then loads as any page does, and measured at once, on a busy
  // machine, Fakta was now and then far taller than the screen for a moment (2026-12-04). It must come to a phone's screen.
  const heights = () => view.locator('.course').evaluate(course => ({
    screen: getComputedStyle(document.documentElement).getPropertyValue('--skjerm'),
    bar: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')),
    facts: course.querySelector<HTMLElement>('.s[data-kind="facts"]')!.offsetHeight,
  }));
  await expect.poll(async () => { const h = await heights(); return Math.abs(h.facts - (700 - h.bar)); },
    { message: 'a part as tall as the screen is a phone\'s screen', timeout: 10_000 }).toBeLessThan(2);
  expect((await heights()).screen).toBe('700px');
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
test('a word clicked opens the panel at the field it comes from, its part\'s or the whole page\'s, the page where it was; where the page shows it otherwise than typed, the cursor goes into the panel\'s field', async ({ page }) => {
  await open(page);
  const f = await frame(page), inFrame = page.frameLocator('#siden'), at = () => f.evaluate(() => scrollY);
  const faq = parts(KURS).findIndex(p => p._block === 'faq') + 1, facts = parts(KURS).findIndex(p => p._block === 'facts') + 1;
  // A word, as the drawing says its field: in a part, its place there; of the whole page, its place from the top after a slash
  const word = (path: Path) => path[0] === 'sections'
    ? inFrame.locator(`.course > .s:has(> .km-merke[data-n="${Number(path[1]) + 1}"]) [data-felt="${path.slice(2).join('.')}"]`)
    : inFrame.locator(`[data-felt="/${path.join('.')}"]`);
  const lit = (path: Path) => expect(page.locator(`#panel .fld:has([data-path="${path.join('.')}"])`)).toHaveClass(/km-blink/);
  // A question: its part's fields, its item opened, the field lit; on the page the question opens too, as it does, and the page
  // stays where it is. (Its words are then typed on the page: the next test.)
  const question = ['sections', faq - 1, 'items', 1, 'question'];
  await word(question).scrollIntoViewIfNeeded();
  const before = await at();
  await word(question).click();
  await expect(page.locator('#panel-title')).toContainText(`${faq} ·`);
  await expect(page.locator('#panel details.item').nth(1)).toHaveAttribute('open', '');
  await lit(question);
  await expect(inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) details:has([data-felt="items.1.question"])`)).toHaveAttribute('open', '');
  expect(await at()).toBe(before);
  // The part's headline, while it is open: the panel stays, at the field
  await word(['sections', faq - 1, 'title']).click();
  await lit(['sections', faq - 1, 'title']);
  // A fact on the top and in Fakta: typed in the course form, so the whole page's fields open
  await inFrame.locator('.course > .poster [data-felt="/course.price"]').click();
  await expect(page.locator('#panel-title')).toHaveText('Hele siden');
  await lit(['course', 'price']);
  await inFrame.locator(`.course > .s:has(> .km-merke[data-n="${facts}"]) [data-felt="/course.age"]`).click();
  await lit(['course', 'age']);
  // Words the page makes from a field ("15 plasser", the days of the course): the cursor goes into the panel's field
  await inFrame.locator('.course > .poster [data-felt="/course.seats"]').click();
  await lit(['course', 'seats']);
  await expect(field(page, ['course', 'seats'])).toBeFocused();
  await inFrame.locator('.course > .poster [data-felt="/course.start"]').first().click();
  await expect(field(page, ['course', 'start'])).toBeFocused();
  await expect(inFrame.locator('[contenteditable]'), 'none of them typed on the page').toHaveCount(0);
});

// A Spraytekst lies over the edge of the parts around it, and on the site a click goes through its words to the part under them. In
// the room its words take a real click (one that lands where the pointer is, not sent to the words): its field opens, typed on the page.
// The tab of the part under it lies below the paint, at a phone's width and a PC's (where the words are larger and reach further), so
// nothing covers it and a click on it, anywhere on it, opens that part
test('a Spraytekst\'s words take a click in the room, and are typed on the page, and the tab under them is clear of the paint; on the site a click still goes through them', async ({ page }) => {
  const spray = { _block: 'spray', show: 'Vises', look: 'drips', title: 'Ingen erfaring\ntrengs!', side: 'left', tilt: 'much', scale: 'large', view: { entrance: 'fade' } };
  const draft = JSON.parse(KURS);
  draft.sections.splice(1, 0, spray);
  await page.addInitScript(([key, kept]) => {
    if (sessionStorage.getItem('sjekk')) return;
    localStorage.setItem(key, kept);
    sessionStorage.setItem('sjekk', '1');
  }, ['klipperommet:kurset', JSON.stringify({ base: blob(KURS), text: `${JSON.stringify(draft, null, 2)}\n` })]);
  await open(page);
  const inFrame = page.frameLocator('#siden'), words = inFrame.locator('.course > .sp [data-felt="title"]');
  // A tab nothing covers: a click anywhere on it reaches it (Playwright refuses one that the paint, or anything else, would get), and
  // one in its middle opens its part
  const opens = async (n: number, where: string) => {
    const tab = inFrame.locator(`.km-merke[data-n="${n}"]`), { width: w, height: h } = (await tab.boundingBox())!;
    for (const position of [{ x: 3, y: 3 }, { x: w - 3, y: 3 }, { x: 3, y: h - 3 }, { x: w - 3, y: h - 3 }])
      await tab.click({ position, trial: true, timeout: 5000 });
    await tab.click();
    await expect(page.locator('#panel-title'), where).toContainText(`${n} ·`);
  };
  for (const width of ['Mobil', 'PC']) {
    await page.locator('#bredde label', { hasText: width }).click();
    await words.scrollIntoViewIfNeeded();
    await words.click({ timeout: 5000 });   // Playwright clicks where the words are, and refuses if something else would get the click
    await expect(page.locator('#panel-title')).toContainText('2 ·');
    await expect(words).toHaveAttribute('contenteditable', 'true');
    await opens(3, width);
  }
  // Hidden, the part under it is a band where it was, grown to hold its tab below the paint; the part after it starts below that
  await page.locator('#panel .chip', { hasText: 'Skjult' }).click();
  await settled(page);
  await expect(inFrame.locator('.km-skjult[data-n="3"]')).toHaveCount(1);
  await opens(4, 'the part after the band');
  await opens(3, 'the band');
  // On the site: nothing of this
  await page.goto('http://localhost:4399/kurs/forhandsvisning/alle-delene/');
  expect(await page.locator('.sp .spray').first().evaluate(e => getComputedStyle(e).pointerEvents)).toBe('none');
});

// Module E8b: typing straight on the page, on a computer
test('words typed in a field are typed straight on the page: the cursor where she clicked, the panel following; nothing drawn until she leaves them, then the page as the site shows it; Angre takes it back in one step', async ({ page }) => {
  const sent = posted(page);
  await open(page);
  await page.locator('#bredde').getByText('Mobil').click();   // where it was written: the mouse's place, after, is the phone's layout's
  const inFrame = page.frameLocator('#siden'), faq = parts(KURS).findIndex(p => p._block === 'faq') + 1;
  const part = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"])`), title = part.locator('[data-felt="title"]');
  const path = ['sections', faq - 1, 'title'], was = parts(KURS)[faq - 1].title!;   // "Lurer du\npå noe?"
  // At the end of its first line: the cursor there, the words hers to type in, the field lit in the panel, the tag naming it
  const first = title.locator('span').first();
  await first.scrollIntoViewIfNeeded();
  const box = (await first.boundingBox())!;
  await first.click({ position: { x: box.width - 2, y: box.height / 2 } });
  await expect(title).toHaveAttribute('contenteditable', /^(plaintext-only|true)$/);
  await expect(title).toBeFocused();
  await expect(page.locator(`#panel .fld:has([data-path="${path.join('.')}"])`)).toHaveClass(/km-blink/);
  await expect(field(page, path), 'the panel\'s field keeps the keyboard away').not.toBeFocused();
  await expect(inFrame.locator('body > .km-navn')).toHaveText('Overskrift');
  const drawn = sent.length;
  await page.keyboard.type(', kanskje');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Spør');
  await expect(field(page, path)).toHaveValue(was.replace('\n', ', kanskje\nSpør\n'));
  await page.waitForTimeout(900);   // past the pause, twice
  expect(sent.length, 'nothing drawn while she types on the page').toBe(drawn);
  // Esc leaves the words, and the panel stays: the page drawn once, the headline in its lines as the site shows them
  await page.keyboard.press('Escape');
  await expect(page.locator('#panel')).toBeVisible();
  await settled(page);
  expect(sent.length).toBe(drawn + 1);
  expect(parts(sent.at(-1)!)[faq - 1].title).toBe(was.replace('\n', ', kanskje\nSpør\n'));
  await expect(part.locator('[data-felt="title"] > span')).toHaveText(['Lurer du, kanskje', 'Spør', 'på noe?']);
  await expect(inFrame.locator('[contenteditable]')).toHaveCount(0);
  await expect(inFrame.locator('body > .km-navn')).toHaveCount(0);
  // Angre: all of her typing there at once, and the field shown
  await page.locator('#angre').click();
  await expect(field(page, path)).toHaveValue(was);
  await settled(page);
  await expect(part.locator('[data-felt="title"] > span')).toHaveText(was.split('\n'));
});

test('typed on the page: a question stays open; a field of one line stays one line, Enter leaving it and pasted lines joined; in a text Enter starts a paragraph and Shift+Enter a line; starting words go at the first letter; what the form refuses is said in the tag', async ({ page }) => {
  test.setTimeout(90_000);   // it types in three places and waits for the page each time: past 30 s on a busy machine
  await open(page);
  const inFrame = page.frameLocator('#siden'), faq = parts(KURS).findIndex(p => p._block === 'faq') + 1;
  const part = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"])`), details = part.locator('details').first();
  const item = JSON.parse(KURS).sections[faq - 1].items[0], at = ['sections', faq - 1, 'items', 0];
  // A question: a click on its words opens it, as it does, with the cursor where she clicked; a click in them again, and a space
  // typed (Chrome takes it for a click on the question), leave it open
  const question = part.locator('[data-felt="items.0.question"]');
  await question.scrollIntoViewIfNeeded();
  await question.click({ position: { x: 1, y: 8 } });
  await expect(details).toHaveAttribute('open', '');
  await expect(question).toBeFocused();
  await question.click({ position: { x: 1, y: 8 } });
  await page.keyboard.type('Nå: ');
  await expect(details).toHaveAttribute('open', '');
  // One line: Enter leaves the words, and is no line break. Drawn anew, the question is still open, her words in it.
  await page.keyboard.press('Enter');
  await expect(question).not.toBeFocused();
  await expect(field(page, [...at, 'question'])).toHaveValue(`Nå: ${item.question}`);
  await settled(page);
  await expect(details).toHaveAttribute('open', '');
  await expect(question).toContainText(`Nå: ${item.question}`);
  // The answer, still the starting words: chosen whole, so her first letter replaces them. Enter: a new paragraph, as on the page it
  // is one (in the form, an empty line); Shift+Enter: a new line in it. Drawn so once she leaves the words (here by a click in the panel).
  expect(item.answer).toMatch(/^\[.*\]$/);
  const answer = part.locator('[data-felt="items.0.answer"]');
  await answer.click();
  await page.keyboard.type('Ja.');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Ta med matpakke.');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('Og drikke.');
  await expect(field(page, [...at, 'answer'])).toHaveValue('Ja.\n\nTa med matpakke.\nOg drikke.');
  await page.locator('#panel-title').click();
  await settled(page);
  await expect(part.locator('[data-felt="items.0.answer"] p')).toHaveText(['Ja.', 'Ta med matpakke. Og drikke.']);
  // The course's name, on the top: one line of at most 22 letters, required. The tag says so as she types, as the panel does.
  const name = inFrame.locator('.course > .poster [data-felt="/course.name"]'), tag = inFrame.locator('body > .km-navn');
  await inFrame.locator('body').evaluate(() => scrollTo(0, 0));
  await name.click();
  await expect(tag).toHaveText('Hele siden · Kursets navn');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Backspace');
  await expect(tag).toContainText('Må fylles ut.');
  await expect(page.locator('#panel [data-msg="course.name"]')).toHaveText('Må fylles ut.');
  // Lines pasted are joined into one
  await name.evaluate(el => {
    const lines = new DataTransfer();
    lines.setData('text/plain', 'Sommerkurs\n2027 for\r\nalle som vil');
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: lines, bubbles: true, cancelable: true }));
  });
  await expect(field(page, ['course', 'name'])).toHaveValue('Sommerkurs 2027 for alle som vil');
  await expect(tag).toContainText('Høyst 22 tegn (nå 32)');
  // Esc: the tag goes. The pointer is first taken off the page, out of the frame: left on the name, it points at the words drawn anew,
  // and their tag for pointing comes back over them (as it should), sooner or later as the drawing comes
  await page.mouse.move(1, 1);
  await expect(tag).toContainText('Høyst 22 tegn (nå 32)');
  await page.keyboard.press('Escape');
  await expect(tag).toHaveCount(0);
  await settled(page);
  await expect(tag).toHaveCount(0);
});

test('a drawing back while she types on the page waits until she leaves the words: her letters and her cursor stay', async ({ page }) => {
  await open(page);
  // Every drawing answered a second and a half late
  await page.route(u => u.href.startsWith(ROOM), async route => {
    if (route.request().method() === 'POST') await new Promise(done => setTimeout(done, 1500));
    await route.continue();
  });
  const inFrame = page.frameLocator('#siden'), faq = parts(KURS).findIndex(p => p._block === 'faq') + 1;
  const title = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) [data-felt="title"]`);
  // A change in the panel, and before it is drawn, typing on the page
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Første del');
  await title.locator('span').first().click({ position: { x: 1, y: 8 } });
  await page.keyboard.type('Hei! ');
  await page.waitForTimeout(2500);   // the drawing of "Første del" is back meanwhile
  await expect(title).toBeFocused();
  await expect(page.locator('#siden'), 'the page waits for her').toHaveAttribute('aria-busy', 'true');
  await page.keyboard.type('Lurer');
  await expect(title.locator('span').first()).toHaveText('Hei! LurerLurer du');
  await expect(inFrame.locator('.course > .s').first().locator('[data-felt="title"]')).not.toContainText('Første del');
  // She leaves the words: then the page is drawn, with both
  await page.keyboard.press('Escape');
  await settled(page);
  await expect(inFrame.locator('.course > .s').first().locator('[data-felt="title"]')).toContainText('Første del');
  await expect(title.locator('span').first()).toHaveText('Hei! LurerLurer du');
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

// A field's place written out ("sections.2.items.0.question") read back, and what a draft holds there
const place = (written: string): Path => written.split('.').map(k => /^\d+$/.test(k) ? Number(k) : k);
const get = (o: unknown, path: Path) => path.reduce<unknown>((v, k) => (v as Record<string | number, unknown> | undefined)?.[k], o);
// The fields whose words go to the panel's field instead (README, "Typing on the page"), by kind and look on the catalogue page:
// words the page makes from a field, words with the page's own in the same place, names looked up elsewhere, words on a button
const TO_THE_PANEL = [
  // The whole page's facts as parts show them: dates and days, "15 plasser", "0 kroner", "Kl. 10–15", the sign-up's words, the studio's
  // place (not a field), the name with "FilmLab Ung ·" before it
  'countdown/leader /course.deadline', 'countdown/leader /course.end', 'countdown/numbers /course.end', 'countdown/numbers /course.start',
  'crew/list /course.name', 'crew/passes /course.name', 'cta/plain /course.signup', 'cta/ticket /course.place', 'cta/ticket /course.seats',
  'cta/ticket /course.signup', 'cta/ticket /course.start', 'facts/numbers /course.price', 'facts/numbers /course.seats',
  'facts/numbers /course.start', 'facts/slate /course.place', 'facts/slate /course.seats', 'facts/slate /course.start',
  'facts/tags /course.place', 'facts/tags /course.seats', 'facts/tags /course.start', 'facts/tags /course.time',
  'place/door /course.place', 'place/video /course.place', 'programme/call /course.place',
  // A part's own fields
  'countdown/leader to', 'countdown/numbers to',                                  // "Til kursstart": a choice
  'crew/list gear.N.name', 'crew/list gear.N.count', 'crew/tape gear.N.name', 'crew/tape gear.N.count',   // the note inside the name; a number
  'crew/passes roles.N.name',                                                     // on the button that turns the pass
  'cta/plain share', 'cta/ticket share',                                          // a switch, on a button
  'film/cinema title', 'film/vhs title',                                          // a film of the site's, by its name
  'people/cards people.N.name', 'people/casting people.N.name', 'people/credits people.N.name',   // the team on Om oss, by name
  'photos/stills photos.N.subtitle', 'photos/wall photos.N.name',                 // on the photo's button
  'programme/list days.N.date', 'programme/list days.N.time',                     // dates, "Kl. 10–15"
  'programme/timeline days.N.date', 'programme/timeline days.N.title',            // the ruler, hidden from screen readers; on the clip's button
  'programme/week days.N.date',                                                   // a date
  'quote/review review.stars',                                                    // stars
  'script/subtitles lines.N.text',                                                // a subtitle made from the line
  'side image',                                                                   // "Bildet er ikke valgt ennå"
  'ticker title',                                                                 // the band's copies, hidden from screen readers
];
test('on every kind of part, in every look, words typed in a field are typed on the page, read back as stored, without moving; the rest go to the panel\'s field', async ({ page }) => {
  test.setTimeout(300_000);
  // The catalogue page's parts, every kind in every look, as her draft of the course page, kept in the browser as a draft is
  const draft = { ...JSON.parse(KURS) as object, sections: JSON.parse(readFileSync('src/data/katalog.json', 'utf8')).sections as Part[] };
  await page.addInitScript(([key, kept]) => {
    if (sessionStorage.getItem('sjekk')) return;
    localStorage.setItem(key, kept);
    sessionStorage.setItem('sjekk', '1');
  }, ['klipperommet:kurset', JSON.stringify({ base: blob(KURS), text: `${JSON.stringify(draft, null, 2)}\n` })]);
  await open(page);
  // At Mobil, where TO_THE_PANEL was drawn up: at PC a timeline's ruler also shows a day's highlight, in capitals, so it goes to the panel
  await page.locator('#bredde').getByText('Mobil').click();
  const inFrame = page.frameLocator('#siden'), f = await frame(page), kinds = draft.sections.map(p => p.look ? `${p._block}/${p.look}` : p._block);
  // A word of each field in each part, the first item of a list standing for the rest: one on the screen at this width, and her words
  // themselves, not the line round them that holds the page's own too («», "01", "Dag 1 av 5 · mandag:"), whose click opens the panel
  const words = await inFrame.locator('.course > .s [data-felt]').evaluateAll(els => {
    const seen = new Set<string>();
    return els.flatMap(el => {
      if (!el.getClientRects().length || el.querySelector(`[data-felt="${(el as HTMLElement).dataset.felt}"]`)) return [];
      const part = el.closest('.course > .s')!, n = Number(part.querySelector<HTMLElement>(':scope > .km-merke')!.dataset.n), felt = (el as HTMLElement).dataset.felt!;
      const field = felt.replace(/\.\d+(?=\.|$)/g, '.N');
      if (seen.has(`${n} ${field}`)) return [];
      seen.add(`${n} ${field}`);
      return [{ n, felt, field, i: [...part.querySelectorAll(`[data-felt="${felt}"]`)].indexOf(el) }];
    });
  });
  // As the page shows a field's words: brackets off, one space between words, none round lines, a text in paragraphs
  const shown = (s: string) => s.replace(/[[\]]/g, '').replace(/[ \t]+/g, ' ').split('\n').map(l => l.trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const panel: string[] = [], wrong: string[] = [];
  for (const w of words) {
    const el = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${w.n}"]) [data-felt="${w.felt}"]`).nth(w.i), name = `${kinds[w.n - 1]} ${w.field}`;
    // A part's own field, or one of the whole page's shown in the part ("/course.price" in Fakta)
    const path = place(w.felt.startsWith('/') ? w.felt.slice(1) : `sections.${w.n - 1}.${w.felt}`);
    if (!await el.isVisible()) continue;   // folded away (a call sheet's scenes), or not on this width
    // A click on the words themselves, where they begin: what may lie over them on the page (a pass's turning button, a mark, the
    // Spraytekst over the edge of the part under it) is the page's matter, not this check's
    const size = await el.evaluate(e => {
      e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect();
      e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: r.left + 1, clientY: r.top + Math.min(8, r.height / 2) }));
      return [r.width, r.height];
    });
    if (await el.getAttribute('contenteditable') !== 'true') {
      panel.push(name);
      await f.evaluate(() => document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(d => d.close()));   // a photo opened by its button
      continue;
    }
    const now = await el.evaluate(e => [e.getBoundingClientRect().width, e.getBoundingClientRect().height]);
    if (Math.abs(now[0] - size[0]) > .5 || Math.abs(now[1] - size[1]) > .5) wrong.push(`${name}: ${size.join('×')} became ${now.join('×')} as she began`);
    // A letter typed and taken away: the field then holds the words read off the page, which must be the words stored
    // A quote's own marks are the page's: her first letter stores the quote without them, as the form asks
    const stored = w.felt === 'title' && draft.sections[w.n - 1]._block === 'quote' ? unquote(String(get(draft, path))) : String(get(draft, path));
    await page.keyboard.type('Q');
    await page.keyboard.press('Backspace');
    const back = await field(page, path).inputValue({ timeout: 5000 });
    if (back !== shown(stored)) wrong.push(`${name}: ${JSON.stringify(stored)} read back as ${JSON.stringify(back)}`);
    await page.keyboard.press('Escape');
    await settled(page);
  }
  expect(wrong).toEqual([]);
  expect([...new Set(panel)].sort()).toEqual([...TO_THE_PANEL].sort());
  expect(words.length - panel.length, 'fields typed on the page').toBeGreaterThan(80);
});

// Manus, "Skrives nå", types its page out by itself (script/Typing.astro), a line at a time: it ends when she types in one of the lines
for (const { name, line } of [
  { name: 'the line it is typing', line: 1 },
  { name: 'a line it has not come to, still see-through', line: 3 },
]) {
  test(`Manus "Skrives nå" stops typing by itself when she types in ${name}: her words are seen, and stay as she typed them`, async ({ page }) => {
    const manus = (JSON.parse(readFileSync('src/data/katalog.json', 'utf8')).sections as Part[]).find(p => p._block === 'script' && p.look === 'typing')!;
    const draft = { ...JSON.parse(KURS) as object, sections: [manus] };
    await page.addInitScript(([key, kept]) => localStorage.setItem(key, kept),
      ['klipperommet:kurset', JSON.stringify({ base: blob(KURS), text: `${JSON.stringify(draft, null, 2)}\n` })]);
    await open(page);
    const path = ['sections', 0, 'lines', line, 'text'], was = String(get(draft, path));
    const sheet = page.frameLocator('#siden').locator('.sheet'), tx = sheet.locator(`[data-felt="lines.${line}.text"]`);
    const skip = page.frameLocator('#siden').getByRole('button', { name: 'Vis hele manuset' });
    await sheet.evaluate(e => e.scrollIntoView({ block: 'center' }));
    // Its second line is being typed: a click at the start of hers
    await expect.poll(() => sheet.locator('[data-felt="lines.1.text"] > :first-child').textContent()).not.toBe('');
    await tx.click({ position: { x: 1, y: 8 } });
    await expect(tx).toBeFocused();
    await page.keyboard.type('Q');
    await page.waitForTimeout(150);   // several of its steps
    await page.keyboard.press('Backspace');
    await page.keyboard.type('Nå: ');
    await expect(field(page, path), 'a letter taken away is gone, and the cursor stays where she types').toHaveValue(`Nå: ${was}`);
    expect(await tx.evaluate(e => [e, ...e.querySelectorAll('*')].filter(x => getComputedStyle(x).color === 'rgba(0, 0, 0, 0)').length), 'none of the line see-through').toBe(0);
    // Were it still typing, it would put the old words back in every line as it ends, and her next letter would store them
    await expect(skip).toHaveCount(0, { timeout: 15_000 });
    await expect(tx).toHaveText(`Nå: ${was}`);
    await page.keyboard.type('!');
    await expect(field(page, path)).toHaveValue(`Nå: !${was}`);
  });
}

test('a click on the page\'s own words round hers (a quote\'s «», "01" before a photo\'s name) types in hers, at the nearer end', async ({ page }) => {
  // The catalogue page's parts as her draft of the course page, as above
  const draft = { ...JSON.parse(KURS) as object, sections: JSON.parse(readFileSync('src/data/katalog.json', 'utf8')).sections as Part[] };
  await page.addInitScript(([key, kept]) => {
    if (sessionStorage.getItem('sjekk')) return;
    localStorage.setItem(key, kept);
    sessionStorage.setItem('sjekk', '1');
  }, ['klipperommet:kurset', JSON.stringify({ base: blob(KURS), text: `${JSON.stringify(draft, null, 2)}\n` })]);
  await open(page);
  const inFrame = page.frameLocator('#siden'), f = await frame(page);
  const at = (block: string, look: string) => draft.sections.findIndex(p => p._block === block && p.look === look) + 1;
  for (const [n, felt, where, mark] of [[at('quote', 'review'), 'title', 'after', '»'], [at('quote', 'plain'), 'title', 'before', '«'],
    [at('photos', 'line'), 'photos.0.name', 'before', '01']] as const) {
    const words = inFrame.locator(`.course > .s:has(> .km-merke[data-n="${n}"]) [data-felt="${felt}"]:not(:has([data-felt]))`).first();
    // A click just beside her words, on the page's own: it lands on the line round them, not on hers
    const hit = await words.evaluate((e, where) => {
      e.scrollIntoView({ block: 'center' });
      const r = e.ownerDocument.createRange();
      r.selectNodeContents(e);
      const rects = [...r.getClientRects()], q = where === 'before' ? rects[0] : rects.at(-1)!;
      const x = where === 'before' ? q.left - 6 : q.right + 6, y = q.top + q.height / 2, there = e.ownerDocument.elementFromPoint(x, y)!;
      there.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
      return { line: there === e.parentElement || there === e.parentElement?.querySelector('small'), text: there.textContent };
    }, where);
    expect(hit.line, `${mark}: the click lands on the page's own words`).toBe(true);
    expect(hit.text).toContain(mark);
    await expect(words, `${mark}: her words typed in`).toHaveAttribute('contenteditable', 'true');
    const stored = String(get(draft, place(`sections.${n - 1}.${felt}`)));
    expect(await f.evaluate(() => [getSelection()!.focusNode!.textContent, getSelection()!.focusOffset]), `${mark}: the cursor at the nearer end`)
      .toEqual([stored, where === 'before' ? 0 : stored.length]);
    await page.keyboard.press('Escape');
    await settled(page);
  }
});

test.describe(() => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('on a phone, a word tapped shows its field, lit, and the keyboard stays down so the page can still be seen; no tag, and nothing typed on the page', async ({ page }) => {
    await open(page);
    const faq = parts(KURS).findIndex(p => p._block === 'faq') + 1, question = ['sections', faq - 1, 'items', 0, 'question'];
    await page.frameLocator('#siden').locator(`.course > .s:has(> .km-merke[data-n="${faq}"]) [data-felt="items.0.question"]`).tap();
    await expect(page.locator('#panel-title')).toContainText(`${faq} ·`);
    await expect(page.locator(`#panel .fld:has([data-path="${question.join('.')}"])`)).toHaveClass(/km-blink/);
    await expect(field(page, question)).not.toBeFocused();
    await expect(page.frameLocator('#siden').locator('[contenteditable]'), 'nothing typed on the page').toHaveCount(0);
    await expect(page.frameLocator('#siden').locator('body > .km-navn'), 'no tag: a finger has no pointing').toHaveCount(0);
  });
});

// The gift (module E7b): Christopher's welcome, the first time the room opens in a browser, and the guide behind "?". These start from
// a browser that has seen nothing; every other check starts with the welcome seen (playwright.config.ts).
test.describe(() => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('the welcome greets her the first time only; «Vis meg hvordan» opens the guide, and «Les velkomsten igjen» brings the welcome back', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await open(page);
    const welcome = page.locator('#velkommen'), shown = () => welcome.evaluate((d: HTMLDialogElement) => d.open);
    expect(await shown(), 'the first time').toBe(true);
    await expect(page.locator('#velkommen-tittel')).toBeFocused();
    // His words, as written in velkommen.md
    const first = readFileSync('src/components/klipperommet/velkommen.md', 'utf8').trim().split('\n')[0];
    await expect(page.locator('#velkommen-brev p').first()).toHaveText(first);
    await page.getByRole('button', { name: 'Vis meg hvordan' }).click();
    expect(await shown()).toBe(false);
    await expect(page.locator('#panel-title')).toHaveText('Slik bruker du Klipperommet');
    await expect(page.locator('#panel-title')).toBeFocused();
    await expect(page.locator('#hjelp')).toHaveAttribute('aria-expanded', 'true');
    // Back from the guide's foot. Esc closes it; the guide stays as it was, and the keyboard goes back to the button (Esc is no
    // «Vis meg hvordan», though that was pressed last)
    const again = page.locator('#panel [data-velkommen]');
    await again.click();
    expect(await shown()).toBe(true);
    await page.keyboard.press('Escape');
    expect(await shown()).toBe(false);
    await expect(again, 'the keyboard on the button, the guide not opened anew').toBeFocused();
    // Seen: not again in this browser
    await page.reload();
    await settled(page);
    expect(await shown(), 'after a reload').toBe(false);
    expect(errors).toEqual([]);
  });
});

test('The guide opens at the page\'s own section, the others folded under their names; a course page\'s are Endre and Delene', async ({ page }) => {
  const sections = () => page.locator('#panel .veiledning > details').evaluateAll(ds =>
    ds.map(d => `${(d as HTMLElement).dataset.avsnitt}${(d as HTMLDetailsElement).open ? ' (åpen)' : ''}`));
  const written = [...readFileSync('src/components/klipperommet/veiledning.md', 'utf8').matchAll(/^## (.+)$/gm)].map(m => m[1]);
  await open(page);
  await page.locator('#hjelp').click();
  expect(await sections()).toEqual(['Endre (åpen)', 'Delene (åpen)', ...written.filter(s => s !== 'Endre' && s !== 'Delene')]);
  for (const [side, name] of [['om-oss', 'Om oss'], ['kalender', 'Kalender'], ['kontakt', 'Kontaktinfo']]) {
    await page.locator('#side').selectOption(side);
    await settled(page);
    await page.locator('#hjelp').click();
    expect(await sections(), name).toEqual([`${name} (åpen)`, ...written.filter(s => s !== name)]);
  }
  // A folded one opens by its name
  await page.locator('#panel .veiledning summary', { hasText: 'Lagre' }).click();
  await expect(page.locator('#panel .veiledning details[data-avsnitt="Lagre"] li').first()).toBeVisible();
});

test('«?» opens the guide and closes it again, as the other panels do; Esc goes back to «?»', async ({ page }) => {
  await open(page);
  const help = page.locator('#hjelp');
  await help.click();
  await expect(page.locator('#panel-title')).toHaveText('Slik bruker du Klipperommet');
  await expect(page.locator('#panel .veiledning h3').first(), 'its sections under the panel\'s heading').toBeVisible();
  await expect(help).toHaveAttribute('aria-expanded', 'true');
  await help.click();
  await expect(page.locator('#panel')).toBeHidden();
  await expect(help).toHaveAttribute('aria-expanded', 'false');
  await help.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#panel')).toBeHidden();
  await expect(help).toBeFocused();
});

// Found in the keyboard check (module E7b): the panel made again by something arriving after it opened left the keyboard on nothing.
// The earlier versions' list, which comes after its panel opens; and the photos' small copies, which can come while she types.
test('the panel made again as something arrives keeps the keyboard where it was: on the earlier versions\' heading, and in a field at the same letter', async ({ page }) => {
  await page.route(url => url.pathname === '/klipperommet/versjoner', async route => {
    await new Promise(done => setTimeout(done, 500));
    await route.fulfill({ json: { versjoner: [version(1, '2026-12-05T17:16:00Z', KURS)], forrige: null, eldre: null } });
  });
  let photos = () => {};
  const listed = new Promise<void>(done => { photos = done; });
  await page.route('**/klipperommet/bilder.json', async route => { await listed; await route.continue(); });
  await open(page);
  // The course's name typed in, the cursor after its fourth letter, as the photos' list arrives and the panel is made again with it
  await page.locator('#hele').click();
  const name = field(page, ['course', 'name']);
  await name.focus();
  await name.evaluate((input: HTMLInputElement) => input.setSelectionRange(4, 4));
  await expect(page.locator('#panel .foto > img'), 'the photo shown before its list came').toHaveCount(0);
  photos();
  await expect(page.locator('#panel .foto > img').first()).toBeVisible();
  await expect(name).toBeFocused();
  expect(await name.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd])).toEqual([4, 4]);
  // The earlier versions, opened from the keyboard
  await page.locator('#versjoner').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel .ver')).toHaveCount(1);
  await expect(page.locator('#panel-title')).toBeFocused();
});

// "?" last of the tools (Christopher, 2026-12-07): on a phone 360 px wide, as the S23, they still fit one row
test.describe(() => {
  test.use({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
  test('on a phone 360 px wide the tools fit one row, «?» last', async ({ page }) => {
    await open(page);
    const tools = await page.locator('.verk > *').evaluateAll(b => b.map(x => ({ id: x.id, top: Math.round(x.getBoundingClientRect().top), right: x.getBoundingClientRect().right })));
    expect(new Set(tools.map(t => t.top)).size, 'one row').toBe(1);
    expect(tools.at(-1)!.id).toBe('hjelp');
    expect(tools.at(-1)!.right, 'inside the screen').toBeLessThanOrEqual(360);
  });
});

// Støttespillere in the room (README, "Støttespillere in the room")
test('Støttespillere: opened by a click on the logos on Om oss; a logo pulled bigger by its corner, as far as it grows, in one step for Angre', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postData()!); });
  await open(page, 'om-oss');
  await page.locator('#bredde').getByText('PC').click();
  const inFrame = page.frameLocator('#siden'), logos = inFrame.locator('.band a');
  await logos.first().click();
  await settled(page);
  await expect(page.locator('#side')).toHaveValue('stotte');
  await expect(page.locator('#melding')).toHaveText('Dette endres i «Støttespillere». Velg «Om oss» i listen øverst for å gå tilbake.');
  expect(sent.at(-1), 'loaded as its file').toBe(readFileSync(FILES.stotte, 'utf8'));
  await expect(logos).toHaveCount(3);

  // A click opens its fields; the handle is at its corner
  await logos.nth(1).click();
  await expect(page.locator('#panel details[data-at="supporters.1"]')).toHaveAttribute('open', '');
  const percent = field(page, ['supporters', 1, 'size']), grip = inFrame.locator('.km-hjorne'), logo = logos.nth(1).locator('img');
  const pull = async (by: number) => {
    await logo.hover();
    const from = (await grip.boundingBox())!, [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + by, y + by, { steps: 5 });
    await page.mouse.up();
    await settled(page);
  };
  const before = (await logo.boundingBox())!;
  await expect(percent).toHaveValue('');
  await pull(8);
  const now = Number(await percent.inputValue()), after = (await logo.boundingBox())!;
  expect(now).toBeGreaterThan(110);
  expect(JSON.parse(sent.at(-1)!).supporters[1].size).toBe(now);
  expect(after.width / before.width, 'drawn at that size').toBeCloseTo(now / 100, 1);
  await pull(300);
  await expect(percent, 'as far as the form goes').toHaveValue('150');
  await pull(-300);
  await expect(percent, 'and as small').toHaveValue('50');
  await page.locator('#angre').click();
  await page.locator('#angre').click();
  await settled(page);
  await expect(percent).toHaveValue(String(now));
  await page.locator('#angre').click();
  await settled(page);
  expect(sent.at(-1), 'and back').toBe(readFileSync(FILES.stotte, 'utf8'));
  await expect(page.locator('#melding')).toHaveText(`Angret: Logoene, Prøvebanken: «Størrelse i prosent» ${now}.`);

  // How a logo is shown can be emptied again, and a logo moved
  await page.locator('#panel details[data-at="supporters.1"]').getByText('Ingen av disse').click();
  await settled(page);
  expect(JSON.parse(sent.at(-1)!).supporters[1].look).toBe('');
  await page.locator('#panel [data-flytt="supporters.1 -1"]').click();
  await settled(page);
  expect(JSON.parse(sent.at(-1)!).supporters.map((s: { name: string }) => s.name)).toEqual(['Prøvebanken', 'Øvingsstiftelsen', 'Testkommunen']);
});

test("a supporter's logo: only logos are offered, and a new one is made a PNG, see-through as it was, also from a drawing in lines (SVG)", async ({ page }) => {
  await given(page, d => { d.saving = true; });
  const saves = await saving(page), sent: string[] = [];
  await checks(page, 'sjekkes');
  await page.route(`${ROOM}last-opp`, route => { sent.push(route.request().postDataJSON().innhold); return route.fulfill({ json: { sha: 'e'.repeat(40) } }); });
  await open(page, 'stotte');
  await page.locator('#hele').click();
  for (const [n, name, mimeType, buffer, size] of [
    [0, 'Banken.svg', 'image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 25"><circle cx="12" cy="12" r="12" fill="red"/></svg>'), [800, 200]],
    [1, 'Stiftelsen.png', 'image/png', await sharp({ create: { width: 300, height: 100, channels: 4, background: '#ff000000' } }).png().toBuffer(), [300, 100]],
  ] as const) {
    await page.locator(`#panel details[data-at="supporters.${n}"] > summary > .t`).click();
    await pickFor(page, `supporters.${n}.logo`);
    if (!n) expect(await dialog(page).locator('[data-bilde]').evaluateAll(bs => bs.map(b => (b as HTMLElement).dataset.bilde))).toEqual(LOGOS.map(p => p.image));
    await page.locator('#opp-fil').setInputFiles({ name, mimeType, buffer });
    await expect(dialog(page)).toBeHidden();
    await settled(page);
    await expect(page.locator(`#panel [data-photo="supporters.${n}.logo"]`)).toHaveText(new RegExp(`^${name.split('.')[0].toLowerCase()}-[0-9a-f]{6}\\.png$`));
    await page.locator('#lagre').click();
    await expect.poll(() => sent.length).toBe(n + 1);
    const made = sharp(Buffer.from(sent[n], 'base64')), { format, width, height } = await made.metadata();
    expect([format, width, height]).toEqual(['png', ...size]);
    expect((await made.raw().ensureAlpha().toBuffer()).at(-1), 'its corner is see-through').toBe(0);
  }
  await expect.poll(() => saves.length).toBe(2);
});

// Kalender in the room (README, "Kalender in the room"): drawn in the visitor's browser, so the room hands it the draft and starts it anew
const inMonths = (n: number, day = 15) => {
  const d = new Date(new Date().getFullYear(), new Date().getMonth() + n, day), two = (x: number) => String(x).padStart(2, '0');
  return { date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(day)}`, month: new Intl.DateTimeFormat('nb', { month: 'long', year: 'numeric' }).format(d) };
};
test('Kalender: loaded as its file; an event added is on the page once it has a date, the calendar turned to its month; its words typed there', async ({ page }) => {
  const sent: string[] = [], errors: string[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postData()!); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page, 'kalender');
  await page.locator('#bredde').getByText('PC').click();
  const inFrame = page.frameLocator('#siden'), month = inFrame.locator('#h-month'), soon = inFrame.locator('.soon b'), list = inFrame.locator('.days');
  expect(sent.at(-1), 'loaded as its file').toBe(readFileSync(FILES.kalender, 'utf8'));
  await expect(soon).toHaveText(['Filmkveld', 'Opptaksdager']);
  await expect(month).toHaveText(inMonths(0).month);
  await expect(inFrame.locator('.earlier h3')).toHaveText(['Øvingsfesten']);

  // Added: no date, so on no day; what is missing is said in the panel. Nothing to move in a list the page shows by its dates
  await page.locator('#hele').click();
  await expect(page.locator('#panel [data-flytt], #panel .grip')).toHaveCount(0);
  await page.locator('#panel [data-add="events"]').click();
  await page.keyboard.type('Plakatkveld');
  await settled(page);
  await expect(soon).toHaveText(['Filmkveld', 'Opptaksdager']);
  await expect(page.locator('#panel [data-msg="events.3.start"]')).toHaveText('Må fylles ut.');
  const there = inMonths(3);
  await field(page, ['events', 3, 'start']).fill(there.date);
  await settled(page);
  await expect(month).toHaveText(there.month);
  await expect(soon).toHaveText(['Plakatkveld', 'Filmkveld', 'Opptaksdager']);
  await expect(list.locator('h3', { hasText: 'Plakatkveld' })).toBeInViewport();
  await field(page, ['events', 3, 'end']).fill(inMonths(3, 14).date);
  await expect(page.locator('#panel [data-msg="events.3.end"]')).toHaveText('Kan ikke være før den første dagen.');
  await field(page, ['events', 3, 'end']).fill('');
  await settled(page);
  await expect(soon.first()).toHaveText('Plakatkveld');

  // Typed on the page, in the month's list; the calendar stays on that month, and its arrows turn one month at a time, however often it is drawn
  await list.locator('h3', { hasText: 'Plakatkveld' }).click({ position: { x: 1, y: 8 } });   // her first letter
  await expect(field(page, ['events', 3, 'title'])).toBeVisible();
  await page.keyboard.type('Ny ');
  await page.keyboard.press('Escape');
  await settled(page);
  await expect(soon.first()).toHaveText('Ny Plakatkveld');
  await expect(month).toHaveText(there.month);
  await inFrame.locator('.next').click();
  await expect(month).toHaveText(inMonths(4).month);
  await inFrame.locator('.prev').click();
  await inFrame.locator('.prev').click();
  await expect(month).toHaveText(inMonths(2).month);
  // An event in the list at the top: the calendar turns to it, as on the site, and its field opens
  await soon.first().click();
  await expect(month).toHaveText(there.month);
  await expect(field(page, ['events', 3, 'title'])).toBeFocused();

  // A day the studio is closed: shown struck through in its month, with its reason
  await page.locator('#panel [data-add="closed"]').click();
  await field(page, ['closed', 1, 'start']).fill(inMonths(2, 1).date);
  await field(page, ['closed', 1, 'end']).fill(inMonths(2, 28).date);
  await field(page, ['closed', 1, 'why']).fill('maling');
  await settled(page);
  await expect(month).toHaveText(inMonths(2).month);
  await expect(list.locator('.off [data-felt="/closed.1.why"]').first()).toHaveText('Stengt: maling');
  expect(errors).toEqual([]);
});

test("Kalender: Åpent studio's days and hours, also in the footer, which on the other pages leads here", async ({ page }) => {
  const sent: string[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postData()!); });
  await open(page, 'om-oss');
  const inFrame = page.frameLocator('#siden');
  await inFrame.locator('.foot').getByText('Åpent studio: ').click();
  await settled(page);
  await expect(page.locator('#side')).toHaveValue('kalender');
  await expect(page.locator('#melding')).toHaveText('Dette endres i «Kalender». Velg «Om oss» i listen øverst for å gå tilbake.');
  await inFrame.locator('.foot').getByText('Åpent studio: ').click();
  await expect(page.locator('#panel-title')).toHaveText('Hele siden');
  const days = page.locator('#panel [data-path="studio.days"]'), intro = inFrame.locator('.intro b'), foot = inFrame.locator('.foot [data-felt]');
  await page.locator('#panel .chip', { hasText: 'onsdag' }).click();
  await field(page, ['studio', 'to']).fill('20');
  await settled(page);
  expect(JSON.parse(sent.at(-1)!).studio).toEqual({ days: ['tirsdag', 'onsdag', 'torsdag'], from: 14, to: 20 });
  await expect(intro).toHaveText('Åpent studio hver tirsdag, onsdag og torsdag 14–20.');
  await expect(foot).toHaveText('Åpent studio: tir, ons og tor 14–20');
  await page.locator('#angre').click();
  await expect(page.locator('#melding')).toHaveText(/^Angret: .*«Stenger klokka»/);
  await page.locator('#angre').click();
  await settled(page);
  await expect(page.locator('#melding')).toHaveText(/^Angret: .*«Ukedager» onsdag på/);
  expect(sent.at(-1), 'and back').toBe(readFileSync(FILES.kalender, 'utf8'));
  await expect(foot).toHaveText('Åpent studio: tir og tor 14–18');
  for (const day of ['tirsdag', 'torsdag']) await page.locator('#panel .chip', { hasText: day }).click();
  await expect(days.locator('visible=true')).toHaveCount(await days.count());
  await expect(page.locator('#panel [data-msg="studio.days"]')).toHaveText('Velg minst én.');
});

test("Kalender: an event's picture from her own file is on the page at once, in her browser; its description is asked for", async ({ page }) => {
  await given(page, d => { d.saving = true; });
  const saves = await saving(page);
  await open(page, 'kalender');
  await page.locator('#hele').click();
  await page.locator('#panel details[data-at="events.1"] > summary > .t').click();
  await field(page, ['events', 1, 'start']).fill(inMonths(1).date);
  await pickFor(page, 'events.1.image');
  await page.locator('#opp-fil').setInputFiles({ name: 'Plakat.jpg', mimeType: 'image/jpeg', buffer: await fromPhone() });
  await expect(dialog(page)).toBeHidden({ timeout: 15_000 });
  await settled(page);
  const pic = page.frameLocator('#siden').locator('.days .pic'), img = pic.locator('img');
  await expect(img).toHaveAttribute('src', /^blob:/);
  expect(await img.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth > 0))).toBe(true);
  await expect(page.locator('#panel [data-msg="events.1.alt"]')).toHaveText('Må fylles ut når det er et bilde.');
  await page.locator('#publiser').click();
  await expect(status(page)).toContainText('«Beskrivelse av bildet» Må fylles ut når det er et bilde.');
  expect(saves).toHaveLength(0);
});

// Kontakt in the room (README, "Kontakt in the room"): the contact details, at the foot of every page
test('Kontakt: opened by a click on the phone number in a footer; changed, the footer follows, the map too; the ages are written once', async ({ page }) => {
  const sent: string[] = [], errors: string[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postData()!); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page, 'om-oss');
  await page.locator('#bredde').getByText('PC').click();
  const inFrame = page.frameLocator('#siden'), foot = inFrame.locator('body > footer'), phone = foot.locator('a[href^="tel:"]');
  await phone.click();
  await settled(page);
  await expect(page.locator('#side')).toHaveValue('kontakt');
  await expect(page.locator('#melding')).toHaveText('Dette endres i «Kontaktinfo». Velg «Om oss» i listen øverst for å gå tilbake.');
  expect(sent.at(-1), 'loaded as its file').toBe(readFileSync(FILES.kontakt, 'utf8'));
  await expect(phone).toHaveText('40 00 00 00');

  await phone.click();
  await expect(field(page, ['phone'])).toBeFocused();
  await field(page, ['phone']).fill('+47 41');
  await expect(page.locator('#panel [data-msg="phone"]')).toHaveText('Bare sifre og mellomrom.');
  await field(page, ['phone']).fill('41 00 00 00');
  await field(page, ['email']).fill('hei');
  await expect(page.locator('#panel [data-msg="email"]')).toHaveText('Ikke en e-postadresse.');
  await field(page, ['email']).fill('hei@example.com');
  await field(page, ['place', 'address']).fill('Øvre gate 2, Arendal');
  await field(page, ['age', 'to']).fill('25');
  await settled(page);
  await expect(phone).toHaveAttribute('href', 'tel:+4741000000');
  await expect(foot.locator('a[href="mailto:hei@example.com"]')).toHaveText('hei@example.com');
  await expect(foot.locator('a', { hasText: 'Øvre gate 2' })).toHaveAttribute('href', /query=%C3%98vingshuset%2C\+%C3%98vre\+gate\+2%2C\+Arendal$/);
  await expect(inFrame.locator('.age')).toHaveText('12–25 år');
  await expect(foot.locator('.about')).toContainText('mellom 12 og 25 år');
  // The sentence holds the ages as {alder}, so it is changed in the panel, not typed over on the page
  await foot.locator('.about').click();
  await expect(field(page, ['about'])).toBeFocused();
  await page.locator('#panel [data-flytt="social.1 -1"]').dispatchEvent('click');
  await settled(page);
  await expect(foot.locator('.social a').first()).toHaveText('Øvingskanalen');
  expect(errors).toEqual([]);
});

// Forsiden in the room (README, "Forsiden in the room"): Hjem's photos and the films' texts
test("Forsiden: a film's text typed on the page, its film still played; photos opened by a click and cut anew; nothing to add or take away", async ({ page }) => {
  const sent: string[] = [], errors: string[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postData()!); });
  page.on('pageerror', e => errors.push(e.message));
  await open(page, 'forsiden');
  await page.locator('#bredde').getByText('PC').click();
  expect(sent.at(-1), 'loaded as its file').toBe(readFileSync(FILES.forsiden, 'utf8'));
  const inFrame = page.frameLocator('#siden'), text = inFrame.locator('.films .desc').nth(1), full = inFrame.locator('video.full');
  await text.click({ position: { x: 1, y: 8 } });
  await page.keyboard.type('Ny! ');
  await page.keyboard.press('Escape');
  await settled(page);
  await expect(text).toHaveText('Ny! En annen film, med regissør.');
  expect(JSON.parse(sent.at(-1)!).films[1].text).toBe('Ny! En annen film, med regissør.');
  // The films were put in anew, and their buttons still work; closed, the page is still there
  await inFrame.locator('.films .watch').nth(1).click();
  await expect(full).toHaveCount(1);
  await inFrame.locator('.films .close').nth(1).click();
  await expect(full).toHaveCount(0);
  await expect(text).toBeVisible();
  // A film has files only whoever looks after the code can make: moved, but not added or taken away, nor its file name shown
  await expect(page.locator('#panel [data-add="films"], #panel [data-remove^="films."], #panel [data-path$=".slug"]')).toHaveCount(0);
  await page.locator('#panel [data-flytt="films.1 -1"]').click();
  await settled(page);
  await expect(inFrame.locator('.films h3')).toHaveText(['Prøvefilmen', 'Øvingsfilmen']);

  // A photo clicked: its field, and where its people are, seen at once on the page
  for (const [there, path] of [['.poster .photo', 'poster.image'], ['.studio .hl', 'studio.image'], ['.prints .ph >> nth=2', 'steps.2.image'], ['.who h2', 'who.image']]) {
    await inFrame.locator(there).click();
    await expect(page.locator(`#panel [data-velg="${path}"]`)).toBeFocused();
  }
  const photo = page.locator('#panel [data-sikte="who.focus"] .flate'), box = (await photo.boundingBox())!;
  await photo.click({ position: { x: box.width * .75, y: box.height / 2 } });
  await settled(page);
  const { x, y } = JSON.parse(sent.at(-1)!).who.focus;
  expect(Math.abs(x - 75)).toBeLessThan(2);
  await expect(inFrame.locator('.who img')).toHaveCSS('object-position', `${x}% ${y}%`);
  expect(errors).toEqual([]);
});

test('Kontaktinfo: says it is no page of its own and where it is seen, and leads down to the footer it fills', async ({ page }) => {
  await given(page, d => { d.saving = true; });
  await open(page, 'kontakt');
  await expect(page.locator('#hvor')).toHaveText('Kontaktinfo vises for alle på filmlabung.no, nederst på alle sider');
  const inFrame = page.frameLocator('#siden');
  await expect(inFrame.locator('h1')).toHaveText('Kontaktinfo');
  // At Mobil, where the footer is a scroll away
  await page.locator('#bredde').getByText('Mobil').click();
  await expect(inFrame.locator('body > footer')).not.toBeInViewport();
  await inFrame.getByRole('link', { name: 'Se dem nederst her' }).click();
  await expect(inFrame.locator('body > footer')).toBeInViewport();
  await expect(page.locator('#side')).toHaveValue('kontakt');
});

// The site's own menu, in the frame (Christopher, 2026-12-15): a link opens its page in the room, as the list in the bar does
test('the menu on the page opens its pages in the room, which opens on PC; a link it can\'t follow only says so', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await open(page, 'om-oss');
  await expect(page.locator('.stage')).toHaveAttribute('data-bredde', 'pc');
  await expect(page.locator('#bredde input[value="pc"]')).toBeChecked();
  const inFrame = page.frameLocator('#siden'), menu = inFrame.locator('body > header');
  for (const [name, side] of [['Kalender', 'kalender'], ['Om oss', 'om-oss'], ['Hjem', 'forsiden']]) {
    await menu.getByRole('link', { name, exact: true }).click();
    await expect(page.locator('#side'), name).toHaveValue(side);
    await settled(page);
  }
  // Kurs: the course page /kurs/ shows, or, while it shows none, Hjem's Kurs section
  await page.locator('#side').selectOption('om-oss');
  await settled(page);
  const kurs = menu.getByRole('link', { name: 'Kurs', exact: true });
  if (await kurs.getAttribute('href') === '/#kurs') {
    await kurs.click();
    await expect(page.locator('#side')).toHaveValue('forsiden');
    await settled(page);
    await expect(inFrame.locator('#kurs')).toBeInViewport();
    // The logo, on the page it leads to: back to its top
    await menu.getByRole('link', { name: 'FilmLab Ung, til forsiden' }).click();
    await expect.poll(async () => (await frame(page)).evaluate(() => scrollY)).toBe(0);
  } else {
    await kurs.click();
    await expect(page.locator('#side')).toHaveValue(await page.evaluate(() => JSON.parse(document.getElementById('sidene')!.textContent!).start));
    await settled(page);
  }
  const side = await page.locator('#side').inputValue();
  await menu.locator('a.btn').evaluate(a => a.setAttribute('href', '/personvern/'));
  await menu.locator('a.btn').click();
  await expect(page.locator('#melding')).toHaveText('Denne siden endres ikke i Klipperommet.');
  await menu.locator('.social a').first().dispatchEvent('click');
  await expect(page.locator('#melding')).toHaveText('Lenker ut av nettsiden åpnes ikke i Klipperommet.');
  await expect(page.locator('#side')).toHaveValue(side);
  expect(errors).toEqual([]);
});

test('Forsiden: what it shows from the other pages leads to them', async ({ page }) => {
  await open(page, 'forsiden');
  const inFrame = page.frameLocator('#siden');
  for (const [there, side] of [['.studio .times li', 'kalender'], ['.studio .meta', 'kontakt'], ['.cal h3', 'kalender'], ['.facts .place a', 'kontakt'], ['.band a', 'stotte']]) {
    await inFrame.locator(there).first().click();
    await expect(page.locator('#side'), there).toHaveValue(side);
    await settled(page);
    await page.locator('#side').selectOption('forsiden');
    await settled(page);
  }
});

// Om oss in the room (README, "Om oss in the room"): a page without parts, always shown on the site
test('Om oss: picked in the list of pages, loaded as its file, drawn as it is written, with nothing about parts', async ({ page }) => {
  const sent: Buffer[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postDataBuffer()!); });
  await given(page, d => { d.saving = true; });
  await open(page);
  expect(await page.locator('#side option').allTextContents()).toEqual(['Kurset', 'Mellom kursene', 'Forsiden', 'Om oss', 'Kalender', 'Støttespillere', 'Kontaktinfo']);
  await page.locator('#side').selectOption('om-oss');
  await settled(page);
  expect(sent.at(-1)!.equals(readFileSync(FILES['om-oss'])), 'as loaded').toBe(true);
  await expect(page.locator('#hvor')).toHaveText('Om oss vises for alle på filmlabung.no/om-oss/');
  await expect(page.locator('#publiser')).toBeVisible();
  await expect(page.locator('#delene'), 'no parts to list').toBeHidden();
  const inFrame = page.frameLocator('#siden');
  await expect(inFrame.locator('.km-merke, main > .strip')).toHaveCount(0);
  await expect(inFrame.locator('.person h3')).toHaveText(['Øve Prøvesen', 'Prøve Maria Øvingsdal']);

  // A click on the page opens its fields, the form's own; a change is drawn, and only the section it is in is put in anew
  await inFrame.locator('.person h3').first().click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#panel-title')).toHaveText('Hele siden');
  const f = await frame(page);
  await f.evaluate(() => document.querySelectorAll<HTMLElement & { kept?: boolean }>('main > *').forEach(el => { el.kept = true; }));
  await field(page, ['mission']).fill('Et nytt oppdrag.');
  await settled(page);
  await expect(inFrame.locator('.scr p').first()).toHaveText('Et nytt oppdrag.');
  expect(await f.evaluate(() => [...document.querySelectorAll<HTMLElement & { kept?: boolean }>('main > *')].map(el => !!el.kept))).toEqual([false, true, true, true]);
  await page.locator('#angre').click();
  await settled(page);
  expect(sent.at(-1)!.equals(readFileSync(FILES['om-oss'])), 'and back').toBe(true);

  // A course page again: Delene is back
  await page.locator('#side').selectOption('kurset');
  await settled(page);
  await expect(page.locator('#delene')).toBeVisible();
});

// The pages without parts, on PC: "Hele siden" rests in the panel's column whenever nothing else is open (Christopher, 2026-12-16).
// Nobody chose it: the keyboard stays where it was, its button in the bar isn't lit, and it has no "Ferdig". The course pages keep the
// column's line until a part is clicked.
test('on PC the pages without parts show "Hele siden" in the column, resting; the course pages wait for a click', async ({ page }) => {
  const whole = page.locator('#hele'), panel = page.locator('#panel'), done = panel.locator('[data-close]');
  const rests = async (why: string) => {
    await expect(panel, why).toBeVisible();
    await expect(page.locator('#panel-title'), why).toHaveText('Hele siden');
    await expect(whole, why).toHaveAttribute('aria-expanded', 'false');
    await expect(done, why).toHaveCount(0);
  };
  await open(page);
  await expect(panel, 'a course page').toBeHidden();
  for (const side of ['forsiden', 'om-oss', 'kalender', 'stotte', 'kontakt', 'om-oss']) {
    await page.locator('#side').selectOption(side);
    await settled(page);
    await rests(side);
    expect(await page.evaluate(() => !!document.activeElement?.closest('#panel')), `${side}: the keyboard not taken`).toBe(false);
  }
  // Chosen in the bar: lit, with Ferdig, the keyboard on its title. Pressed again, or Ferdig: resting, the keyboard back on the button
  await whole.click();
  await expect(whole).toHaveAttribute('aria-expanded', 'true');
  await expect(done).toBeVisible();
  await expect(page.locator('#panel-title')).toBeFocused();
  await whole.click();
  await rests('pressed again');
  await expect(whole).toBeFocused();
  await whole.click();
  await done.click();
  await rests('Ferdig');
  await expect(whole).toBeFocused();
  await page.keyboard.press('Escape');
  await rests('Esc');
  // A change made in it, and Angre: still resting. Chosen, Angre leaves it chosen
  await field(page, ['mission']).fill('Et nytt oppdrag.');
  await settled(page);
  await page.locator('#angre').click();
  await settled(page);
  await rests('Angre');
  await whole.click();
  await field(page, ['mission']).fill('Et nytt oppdrag.');
  await page.locator('#angre').click();
  await expect(whole, 'chosen, Angre').toHaveAttribute('aria-expanded', 'true');
  // Another panel closed: resting again
  await page.locator('#hjelp').click();
  await expect(page.locator('#panel-title')).toHaveText('Slik bruker du Klipperommet');
  await page.locator('#hjelp').click();
  await rests('the guide closed');
  // At Mobil, or narrower than the column, the column isn't kept: nothing open. Back at PC, resting
  await page.locator('#bredde').getByText('Mobil').click();
  await expect(panel).toBeHidden();
  await page.locator('#bredde').getByText('PC').click();
  await rests('PC again');
  await page.setViewportSize({ width: 800, height: 800 });
  await expect(panel).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await rests('wide again');
  await page.locator('#side').selectOption('kurset');
  await settled(page);
  await expect(panel, 'a course page again').toBeHidden();
});

test('Om oss: a person added is on the page at once, with empty frames until the portrait is chosen; the draft can be saved meanwhile, and Publiser asks for what is missing', async ({ page }) => {
  const saves: { til: string; text: string }[] = [];
  await given(page, d => { d.saving = true; });
  await page.route('**/klipperommet/lagre', async route => {
    saves.push(route.request().postDataJSON());
    await route.fulfill({ json: { commit: 'a'.repeat(40), version: 'b'.repeat(40), base: blob(readFileSync(FILES['om-oss'], 'utf8')), by: 'Bilge', saved: '2026-12-11T08:00:00Z' } });
  });
  await open(page, 'om-oss');
  const inFrame = page.frameLocator('#siden');
  await page.locator('#hele').click();
  await page.locator('#panel [data-add="team"]').click();
  await expect(field(page, ['team', 2, 'name'])).toBeFocused();
  await settled(page);
  await expect(inFrame.locator('.person h3').nth(2)).toHaveText('Navnet mangler');
  await page.keyboard.type('Solo');   // one name alone stands as it is
  await settled(page);
  await expect(inFrame.locator('.person h3')).toHaveText(['Øve Prøvesen', 'Prøve Maria Øvingsdal', 'Solo']);
  await expect(inFrame.locator('.person').nth(2)).toBeInViewport();
  await expect(inFrame.locator('.person').nth(2).locator('.strip')).toContainText('Portrettet mangler');
  await expect(page.locator('#status')).toBeEmpty();
  await field(page, ['team', 2, 'phone']).fill('12 34');
  await expect(page.locator('#panel .fld', { has: page.locator('[data-path="team.2.phone"]') })).toContainText('Åtte sifre, uten +47 (mellomrom går fint).');
  await page.locator('#lagre').click();
  await expect(page.locator('#lagring'), 'a phone number that is wrong is asked for also in a draft').toHaveText('Ikke lagret: ett felt må rettes først. Teamet, Solo: «Telefon» Åtte sifre, uten +47 (mellomrom går fint).');
  await field(page, ['team', 2, 'phone']).fill('');
  await page.locator('#publiser').click();
  await expect(page.locator('#lagring')).toContainText('Ikke lagret: 4 felt må rettes først. Teamet, Solo: «Rolle» Må fylles ut.');
  await page.locator('#lagre').click();
  await expect(page.locator('#lagring')).toContainText('Utkastet er lagret');
  expect(saves.map(({ til, text }) => [til, JSON.parse(text).team[2]])).toEqual([['utkast', { lit: 'medium', name: 'Solo', phone: '' }]]);
});

test('Om oss: words are typed on the page where she clicks, a text with a limit counting its letters; a click on the film strip opens the portrait', async ({ page }) => {
  await open(page, 'om-oss');
  const inFrame = page.frameLocator('#siden');
  for (const [words, path, name] of [
    [inFrame.locator('.scr p').nth(1), ['vision'], 'Hele siden · Visjon'],
    [inFrame.locator('.person h3').nth(1), ['team', 1, 'name'], 'Hele siden · Navn'],
    [inFrame.locator('.person .role').first(), ['team', 0, 'role'], 'Hele siden · Rolle'],
    [inFrame.locator('.person .bio').first(), ['team', 0, 'text'], 'Hele siden · Kort om personen · 63 av 160 tegn'],
    [inFrame.locator('.board li').nth(1).locator('span').last(), ['board', 1, 'name'], 'Hele siden · Navn'],
  ] as const) {
    const was = (await words.textContent())!;
    await words.click();
    await expect(page.locator('#panel-title')).toHaveText('Hele siden');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.type(' Ny');
    await expect(inFrame.locator('.km-navn')).toHaveText(name);
    await expect(field(page, [...path])).toHaveValue(`${was} Ny`);
    await page.keyboard.press('Escape');
    await settled(page);
    await expect(words).toHaveText(`${was} Ny`);
  }
  await expect(page.locator('[data-teller="team.0.text"]')).toHaveText('63 av 160 tegn');
  await field(page, ['team', 0, 'text']).fill('a'.repeat(161));
  await expect(page.locator('[data-msg="team.0.text"]')).toHaveText('Høyst 160 tegn (nå 161).');

  // An address on the page is a link there, so it is changed in the panel; the strip leads to the portrait
  await inFrame.locator('.person .contact a').first().click();
  await expect(field(page, ['team', 0, 'email'])).toBeFocused();
  await inFrame.locator('.person .strip').nth(1).click();
  await expect(page.locator('[data-velg="team.1.photo"]')).toBeFocused();
  await expect(page.locator('#panel details[data-at="team.1"]')).toHaveAttribute('open', '');
});

test('Om oss: people are moved with the buttons and by their grip, and removed; the items open stay open, and Angre gives back the file', async ({ page }) => {
  const sent: Buffer[] = [];
  page.on('request', r => { if (drawing(r)) sent.push(r.postDataBuffer()!); });
  await open(page, 'om-oss');
  const names = page.frameLocator('#siden').locator('.person h3'), item = (n: number) => page.locator(`#panel details[data-at="team.${n}"]`);
  await page.locator('#hele').click();
  await item(0).locator('summary .t').click();
  await page.locator('[data-flytt="team.0 1"]').click();
  await settled(page);
  await expect(names).toHaveText(['Prøve Maria Øvingsdal', 'Øve Prøvesen']);
  await expect(item(1)).toHaveAttribute('open', '');
  await expect(item(0)).not.toHaveAttribute('open', '');
  await expect(page.locator('[data-flytt="team.1 -1"]'), 'last now: the other way is left').toBeFocused();
  await expect(page.locator('#melding')).toHaveText('Flyttet Øve Prøvesen til plass 2.');

  await item(1).locator('summary .t').click();
  const grips = page.locator('#panel .list[data-at="team"] > .item > summary > .grip');
  await grips.first().evaluate(el => el.scrollIntoView({ block: 'center' }));
  const [a, b] = [(await grips.nth(1).boundingBox())!, (await grips.first().boundingBox())!];
  await page.mouse.move(a.x + 8, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 8, b.y + 4, { steps: 8 });
  await page.mouse.up();
  await settled(page);
  await expect(names).toHaveText(['Øve Prøvesen', 'Prøve Maria Øvingsdal']);
  expect(sent.at(-1)!.equals(readFileSync(FILES['om-oss'])), 'moved back: the file as it was').toBe(true);

  await item(0).locator('summary .t').click();
  await page.locator('[data-remove="team.0"]').click();
  await settled(page);
  await expect(names).toHaveText(['Prøve Maria Øvingsdal']);
  for (let i = 0; i < 3; i++) await page.locator('#angre').click();
  await settled(page);
  expect(sent.at(-1)!.equals(readFileSync(FILES['om-oss'])), 'and Angre').toBe(true);
});

test('Om oss: the face in a portrait is placed with two taps, the film strip cut at once, there and on the page; another portrait needs it anew', async ({ page }) => {
  await open(page, 'om-oss');
  const inFrame = page.frameLocator('#siden'), box = page.locator('[data-ansikt="team.0.face"]'), step = page.locator('#panel details[data-at="team.0"] .steg');
  const strip = () => box.locator('.stripe img').evaluateAll(l => l.map(i => i.getAttribute('style')));
  await inFrame.locator('.person .strip').first().click();
  await expect(step).toHaveText('Slik klippes filmstripen. Ble det feil? Trykk midt mellom øynene på nytt.');
  const tap = async (x: number, y: number) => {
    await box.locator('.flate').scrollIntoViewIfNeeded();
    const r = (await box.locator('.flate').boundingBox())!;
    await page.mouse.click(r.x + r.width * x / 100, r.y + r.height * y / 100);
  };
  const was = await strip();
  await tap(50, 60);
  await expect(step).toHaveText('2. Trykk på haka.');
  expect(await strip(), 'nothing changed by the first tap').toEqual(was);
  await tap(50, 40);
  await expect(step).toHaveText('Haka må være under øynene. Prøv igjen: trykk midt mellom øynene.');
  await tap(60, 30);
  await tap(60, 60);
  await expect(step).toHaveText('Slik klippes filmstripen. Ble det feil? Trykk midt mellom øynene på nytt.');
  const [x, y, d] = await Promise.all(['x', 'y', 'd'].map(async k => Number(await field(page, ['team', 0, 'face', k]).inputValue())));
  for (const [got, meant] of [[x, 60], [y, 45], [d, 30]]) expect(Math.abs(got - meant), `${got}, tapped ${meant}`).toBeLessThan(1);
  await settled(page);
  const drawn = await inFrame.locator('.person').first().locator('.fr img').evaluateAll(l => l.map(i => i.getAttribute('style'))), now = await strip();
  expect(now).not.toEqual(was);
  const numbers = (styles: (string | null)[]) => styles.flatMap(s => s!.match(/-?[\d.]+(?=;|$)/g)!.map(Number));
  numbers(now).forEach((v, i) => expect(Math.abs(v - numbers(drawn)[i]), 'the strip in the panel is the page\'s').toBeLessThan(.02));

  // One step for Angre; then another portrait: the face is gone, asked for, and Publiser waits for it
  await page.locator('#angre').click();
  await settled(page);
  expect(await strip()).toEqual(was);
  await page.locator('[data-velg="team.0.photo"]').click();
  await page.locator('[data-bilde="/src/assets/kursside/jente_kamera.jpg"]').waitFor();
  await page.locator('#bilder [data-bilde]:not([aria-current])').first().click();
  await settled(page);
  await expect(step).toHaveText('1. Trykk midt mellom øynene.');
  await expect(box.locator('.stripe')).toBeHidden();
  await expect(page.locator('[data-msg="team.0.face"]')).toHaveText('Må fylles ut.');
  await expect(inFrame.locator('.person').first().locator('.fr img')).toHaveCount(5);
  await page.locator('#publiser').click();
  await expect(page.locator('#lagring')).toHaveText('Ikke lagret: ett felt må rettes først. Teamet, Øve Prøvesen: «Ansiktet i portrettet» Må fylles ut.');
});

test('Om oss: stray spaces and " . " for " · " are tidied as she saves, and the page she sees is the one saved', async ({ page }) => {
  let text = '';
  await given(page, d => { d.saving = true; });
  await page.route('**/klipperommet/lagre', async route => {
    text = route.request().postDataJSON().text;
    await route.fulfill({ json: { commit: 'a'.repeat(40), version: 'b'.repeat(40), base: blob(readFileSync(FILES['om-oss'], 'utf8')), by: 'Bilge', saved: '2026-12-11T08:00:00Z' } });
  });
  await open(page, 'om-oss');
  await page.locator('#hele').click();
  const role = field(page, ['team', 0, 'role']);
  await page.locator('#panel details[data-at="team.0"] summary .t').click();
  await role.fill(' Øver på roller . Kamera  ');
  await page.locator('#lagre').click();
  await expect(page.locator('#melding'), 'nothing but a stray mark: the page as saved').toHaveText('Ingenting nytt å lagre.');
  await expect(role).toHaveValue('Øver på roller · Kamera');
  await role.fill('Øver  på roller . Lyd');
  await page.locator('#lagre').click();
  await expect(page.locator('#lagring')).toContainText('Utkastet er lagret');
  expect(JSON.parse(text).team[0].role).toBe('Øver på roller · Lyd');
  await expect(role).toHaveValue('Øver på roller · Lyd');
  await expect(page.frameLocator('#siden').locator('.person .role').first()).toHaveText('Øver på roller · Lyd');
  await expect(page.locator('#lagre'), 'nothing left to save').toHaveAttribute('aria-disabled', 'true');
});

test('Om oss: Lagre keeps a draft, Publiser shows the overview first and then puts it on the page, each said with its own address', async ({ page }) => {
  const saves: { til: string; side: string }[] = [];
  await given(page, d => { d.saving = true; });
  await page.route('**/klipperommet/lagre', async route => {
    const { til, side } = route.request().postDataJSON();
    saves.push({ til, side });
    await route.fulfill({ json: { commit: String(saves.length).repeat(40), version: 'ab'[saves.length - 1].repeat(40), ...til === 'utkast' && { base: blob(readFileSync(FILES['om-oss'], 'utf8')), by: 'Bilge', saved: '2026-12-10T21:00:00Z' } } });
  });
  await page.route('**/klipperommet/sjekk?*', route => route.fulfill({ json: { sjekk: 'ferdig' } }));
  await page.clock.install();
  await open(page, 'om-oss');
  await page.locator('#hele').click();
  await field(page, ['vision']).fill('En ny visjon.');
  await page.clock.runFor(500);
  await settled(page);
  await page.locator('#lagre').click();
  await expect(page.locator('#lagring')).toContainText('Utkastet er lagret, og vises ikke for alle før du trykker Publiser');
  await page.clock.runFor(10_000);
  await expect(page.locator('#lagring')).toHaveText('Lagret ✓ Utkastet er sjekket, og ligger på forhåndsvisningen: filmlabung.no/om-oss/forhandsvisning/');
  await page.locator('#publiser').click();
  await expect(page.locator('#ov-om')).toContainText('Slik blir Om oss på filmlabung.no/om-oss/, på en telefon.');
  await expect(page.locator('#ov-kal'), 'no calendar picture').toBeHidden();
  await page.locator('[data-godkjenn]').click();
  await expect(page.locator('#lagring')).toContainText('Om oss er lagret. De automatiske sjekkene går nå');
  await page.clock.runFor(10_000);
  await expect(page.locator('#lagring')).toHaveText('Publisert ✓ Om oss er ute på filmlabung.no/om-oss/.');
  expect(saves).toEqual([{ til: 'utkast', side: 'om-oss' }, { til: 'siden', side: 'om-oss' }]);
});
