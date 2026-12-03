// Klipperommet's room (README, "Klipperommet"): /klipperommet/, the course page in a frame with a panel made from the editing tool's
// form. On the test copy that has the switch on (playwright.config.ts). The promises checked here:
// - a page loaded and handed back with no changes is its content file byte for byte, and one change changes only that line;
// - the panel is the form: every field, in the form's words and order, with its choices, and what the form would refuse is said;
// - a change swaps only the part it is in: every other part stays the very same element, and a film playing in one plays on;
// - nothing is drawn while she types, and never more than one drawing at a time;
// - the parts (module E4): added, hidden, moved, removed, a template tried and taken, with Angre and Gjør om, the draft kept in the
//   browser and the warning when the page was saved elsewhere since; and the file is the file again once nothing is left changed.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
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
// The room given another saved file for the course page, as if it had been saved so: its text, and its version (git's id for it)
const saved = (page: Page, text: string) => page.route(ROOM, async route => {
  const html = await (await route.fetch()).text();
  await route.fulfill({ contentType: 'text/html', body: html.replace(/(<script type="application\/json" id="sidene">)(.*?)(<\/script>)/s, (_, a, data, b) => {
    const d = JSON.parse(data);
    Object.assign(d.sides[0], { text, version: blob(text) });
    return a + JSON.stringify(d).replaceAll('<', '\\u003c') + b;
  }) });
});
const blob = (text: string) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0`).update(text).digest('hex');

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
  page.on('request', r => { if (r.method() === 'POST' && r.url().startsWith(ROOM)) sent.push(r.postData()!); });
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

test('a draft from before the page was saved elsewhere is said so, and she can keep it or start from the page as saved', async ({ page }) => {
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
  expect(sent.at(-1), 'her draft is what the page shows').toBe(draft);
  await page.locator('#varsel button', { hasText: 'Behold utkastet' }).click();
  await expect(page.locator('#varsel')).toBeHidden();
  await page.reload();
  await settled(page);
  await expect(page.locator('#varsel'), 'said again, as long as the draft is from before').toBeVisible();
  await page.locator('#varsel [data-nytt]').click();
  await settled(page);
  expect(sent.at(-1), 'the page as saved now').toBe(elsewhere);
  await press(page, '#angre');
  expect(sent.at(-1), 'and Angre: her draft').toBe(draft);
});

test('without the browser keeping anything, the room works all the same', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const sent = posted(page);
  await open(page);
  await part(page, 1);
  await field(page, ['sections', 0, 'title']).fill('Lær å lage film');
  await settled(page);
  expect(parts(sent.at(-1)!)[0].title).toBe('Lær å lage film');
  await press(page, '#angre');
  expect(sent.at(-1)).toBe(KURS);
  expect(errors).toEqual([]);
});
