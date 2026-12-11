// Klipperommet, module E8a (README, "Klipperommet"): a click on a word in the room opens the panel at the field it comes from. For that,
// the room's drawing says each word's field (data-felt; src/lib/deler.ts, felt). The promises checked here, on the catalogue page
// (every kind of part in every look), on both course pages, and on the course page with each of its four tops:
// - every field a word says is a field of the form;
// - no word typed in a field is missed, and each says the very field it was typed in: every field for words is given a mark of its
//   own at the end of each line ("Idé ⁂12"), and every word on the page with a mark must say the field that holds it;
// The same on Om oss, which has no parts.
// - the pages the site builds say no field at all (and checks/uendret.ts compares the built pages with main, byte for byte).
// Clicking a word in the room, and where the panel then goes: checks/rommet.spec.ts.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { form, type Config, type Field, type Path } from '../src/lib/regler';
import { dist, PRACTICE } from './pages';

const ON = 'http://localhost:4398';
const config: Config = parse(readFileSync('.pages.yml', 'utf8'));
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const KURS = read(PRACTICE.kurset);   // the practice page, not the live file a real edit changes (checks/pages.ts)
// Each page as the room draws it: its side, the draft sent, the form its fields are in, and the page as a whole (the catalogue's parts
// are drawn on the course page's facts and top)
const PAGES = [
  { name: 'the catalogue page', side: 'alle-delene', form: 'kurs', whole: { ...KURS, sections: read('src/data/katalog.json').sections } },
  ...['poster', 'sign', 'frame', 'flyer'].map(look => ({ name: `the course page, top ${look}`, side: 'kurset', form: 'kurs', whole: { ...KURS, top: { ...KURS.top, look } } })),
  { name: 'the page between courses', side: 'mellom-kursene', form: 'mellom-kursene', whole: read(PRACTICE['mellom-kursene']) },
  { name: 'Om oss', side: 'om-oss', form: 'om-oss', whole: read(PRACTICE['om-oss']) },
];
const WORDS = ['string', 'text'];   // the fields for words; the others (dates, numbers, choices, photos) give words the page makes

// The form's field at a place in a page: by name in a group, by kind in "Delene på siden", an item in any other list
const inside = (f: Field | undefined, v: unknown) => f?.type === 'block' ? f.blocks!.find(b => b.name === (v as { _block?: string })?._block) : f && { ...f, list: false };
function fieldAt(f: Field | undefined, whole: object, path: Path) {
  let v: unknown = whole;
  for (const k of path) {
    v = (v as Record<string | number, unknown> | undefined)?.[k];
    f = typeof k === 'number' ? (f?.list ? inside(f, v) : undefined) : f?.fields?.find(x => x.name === k);
  }
  return f;
}

// The page with a mark at the end of each line of each field for words, and which field holds which mark. Not the film's title, which
// must match a film on the site, nor a person's name, which must match the team on Om oss: their words are the film's and the team's.
function marked(value: unknown, f: Field | undefined, at: Path, marks: Map<string, string>): unknown {
  if (Array.isArray(value)) return value.map((v, i) => marked(v, inside(f, v), [...at, i], marks));
  if (typeof value === 'string' && WORDS.includes(f?.type ?? '') && value.trim()) {
    const mark = `⁂${marks.size + 1}`;
    marks.set(mark, at.join('.'));
    return value.split('\n').map(line => line.trim() ? `${line} ${mark}` : line).join('\n');
  }
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, f?.name === 'film' && k === 'title' || f?.name === 'people' && k === 'name' ? v
    : marked(v, f?.fields?.find(x => x.name === k), [...at, k], marks)]));
}

// The page drawn by the room, and its words on the parts and the top, each with the field it says it comes from as the panel names it
// (none: null): a part's word says its place in the part, after which comes the part's number in the form's list (the drawing names them
// in order; on the catalogue page every part is shown); a word from the whole page says its place from the top, after a slash. Left
// aside: a part's mark for what visitors don't see yet, and words only screen readers get. Scripts don't run: the words are the drawing's.
async function drawn(page: Page, side: string, draft: object) {
  const answer = await fetch(`${ON}/klipperommet/${side}/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) });
  expect(answer.status).toBe(200);
  await page.setContent(await answer.text(), { waitUntil: 'commit' });
  const { parts, words } = await page.evaluate(() => {
    const parts = [...document.querySelectorAll('.s')], words: { text: string; felt: string | null; part: number }[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement!, text = n.textContent!.trim();
      if (!text || !el.closest('.s, .poster, .sign, section.top, .mv, .team, .board') || el.closest('.wait, .mark, .sr, script, style, template')) continue;
      words.push({ text, felt: el.closest<HTMLElement>('[data-felt]')?.dataset.felt ?? null, part: parts.indexOf(el.closest('.s')!) });
    }
    return { parts: parts.length, words };
  });
  const numbers = answer.headers.get('Klipperommet-Deler')?.split(' ').map(Number) ?? Array.from({ length: parts }, (_, i) => i + 1);
  expect(numbers.length, 'a number for each part').toBe(parts);
  return words.map(({ text, felt, part }) => ({ text, felt: !felt ? null : felt.startsWith('/') ? felt.slice(1) : `sections.${numbers[part] - 1}.${felt}` }));
}
test.use({ javaScriptEnabled: false });

for (const p of PAGES) test(`${p.name}: each word typed in a field says that field, and every field said is the form's`, async ({ page }) => {
  const f = form(config, p.form), draft = p.side === 'alle-delene' ? { sections: p.whole.sections } : p.whole;
  const said = (words: { felt: string | null }[], whole: object) => {
    for (const { felt } of words) if (felt) expect(fieldAt(f, whole, felt.split('.').map(k => /^\d+$/.test(k) ? Number(k) : k)), `${felt}: a field of the form`).toBeTruthy();
  };
  const plain = await drawn(page, p.side, draft);
  expect(plain.filter(w => w.felt).length, 'words that say their field').toBeGreaterThan(10);
  said(plain, p.whole);

  // Each mark on the page is inside the words of the field that holds it. A line that puts a date or a number first and words typed
  // beside it (Klippetidslinje's "mandag 22. februar · kl. 10–15") says the field of the date or number.
  const marks = new Map<string, string>(), whole = marked(p.whole, f, [], marks) as typeof p.whole;
  const words = await drawn(page, p.side, p.side === 'alle-delene' ? { sections: whole.sections } : whole);
  said(words, whole);
  const wrong = words.flatMap(({ text, felt }) => {
    const here = text.match(/⁂\d+/g) ?? [], field = felt && fieldAt(f, whole, felt.split('.').map(k => /^\d+$/.test(k) ? Number(k) : k));
    if (!here.length || field && !WORDS.includes(field.type ?? '')) return [];
    return here.some(m => marks.get(m) === felt) ? [] : [`«${text}» says ${felt ?? 'no field'}, typed in ${here.map(m => marks.get(m)).join(' and ')}`];
  });
  expect(wrong).toEqual([]);
  expect(new Set(words.flatMap(w => w.text.match(/⁂\d+/g) ?? [])).size, 'marks found on the page').toBeGreaterThan(10);
});

test('the pages the site builds say no field', () => {
  for (const hidden of ['kurset', 'mellom-kursene', 'alle-delene']) {
    expect(readFileSync(`${dist}/kurs/forhandsvisning/${hidden}/index.html`, 'utf8'), hidden).not.toContain('data-felt');
  }
  for (const page of ['.', 'om-oss', 'kalender', 'neste-kurs']) expect(readFileSync(`${dist}/${page}/index.html`, 'utf8'), page).not.toContain('data-felt');
});
