// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
import { apply, FORMS, TEMPLATES, type Form } from './maler.ts';
import { readParts } from './deler.ts';

const payload = (mal: unknown, name: unknown = 'kurs', path: unknown = 'src/data/kurs.json') =>
  JSON.stringify({ source: 'pages-cms', inputs: { mal }, context: { type: 'file', name, path }, triggeredBy: { name: 'Bilge' } });
const files: Record<string, string> = {
  'src/data/kurs.json': JSON.stringify({ course: { name: 'Vinterkurs' }, top: { look: 'poster' }, sections: [{ _block: 'text', title: 'Gammel' }], look: { colour: 'red' } }),
  'src/data/mellom-kursene.json': JSON.stringify({ name: 'Neste kurs', top: { look: 'sign' } }),
};
const read = (file: string) => files[file];

test('a template replaces only the parts, in the form it was pressed in', () => {
  const { file, text, template } = apply(payload('ferieuke'), read);
  assert.equal(file, 'src/data/kurs.json');
  assert.equal(template.name, 'Ferieuke');
  const saved = JSON.parse(text);
  assert.deepEqual(saved.sections, TEMPLATES.ferieuke.sections);
  assert.deepEqual(Object.keys(saved), ['course', 'top', 'sections', 'look']);   // everything else stays, where it was
  assert.deepEqual([saved.course, saved.top, saved.look], [{ name: 'Vinterkurs' }, { look: 'poster' }, { colour: 'red' }]);
  // A file without parts yet gets them; the template itself is never changed by what is done with its copy
  const between = JSON.parse(apply(payload('mellom-kursene', 'mellom-kursene', 'src/data/mellom-kursene.json'), read).text);
  assert.deepEqual(between.sections, TEMPLATES['mellom-kursene'].sections);
  between.sections[0].title = 'Endret';
  assert.notEqual(TEMPLATES['mellom-kursene'].sections[0].title, 'Endret');
});

test('anything but a template from the list, in the form it is made for, is turned away', () => {
  for (const mal of ['finnes-ikke', 'constructor', '__proto__', 'toString', '', 3, null, undefined])
    assert.throws(() => apply(payload(mal), read), /No template/, String(mal));
  assert.throws(() => apply(payload('ferieuke', 'om-oss', 'src/data/om-oss.json'), read), /Not a course form/);
  assert.throws(() => apply(payload('ferieuke', 'kurs', '../.github/workflows/sjekk.yml'), read), /is not the file/);
  assert.throws(() => apply(payload('ferieuke', 'kurs', 'src/data/mellom-kursene.json'), read), /is not the file/);
  assert.throws(() => apply(payload('mellom-kursene'), read), /is for the form mellom-kursene/);
  assert.throws(() => apply(payload('ferieuke', 'mellom-kursene', 'src/data/mellom-kursene.json'), read), /is for the form kurs/);
  assert.throws(() => apply('not json', read));
  assert.equal(apply(payload('kort', 'kurs', undefined), read).file, 'src/data/kurs.json');   // a payload without the path is read by the form's name
});

test('every template is read in full, with its pictures there', () => {
  for (const [id, t] of Object.entries(TEMPLATES)) {
    assert.ok(t.name && t.about && t.sections.length, id);
    assert.ok(Object.hasOwn(FORMS, t.for), `${id}: for`);
    const { parts, problems, images } = readParts(t.sections);
    assert.deepEqual(problems, [], id);
    assert.equal(parts.length, t.sections.length, `${id}: every part is shown on the hidden pages (none unknown, empty or hidden)`);
    for (const image of images) assert.ok(existsSync(image.slice(1)), `${id}: ${image}`);
  }
  // The page between courses starts filled in where the site already knows: only what the editor alone can write waits
  const { parts } = readParts(TEMPLATES['mellom-kursene'].sections);
  assert.deepEqual(parts.filter(p => p.unfinished).map(p => p.kind), ['quote', 'faq']);
});

// The editing tool's settings, with each "component" put in place the way the tool does it (the field's own keys win)
const config = parse(readFileSync('.pages.yml', 'utf8'));
type Field = { name?: string; type?: string; component?: string; fields?: Field[]; blocks?: Field[]; list?: boolean | { min?: number; max?: number };
  required?: boolean; options?: { maxlength?: number; values?: ({ value: string } | string)[] } };
const resolve = (f: Field): Field => {
  const r = f.component ? { ...resolve(config.components[f.component]), ...f, type: config.components[f.component].type ?? 'object' } : { ...f };
  if (r.fields) { r.type ??= 'object'; r.fields = r.fields.map(resolve); }
  if (r.blocks) r.blocks = r.blocks.map(resolve);
  return r;
};

// What the tool would refuse to save: a value it doesn't offer, a word too long, a required field empty, too many or too few
// items, or a field it doesn't know (a typo in a template would be a field the form never shows)
function breaks(value: unknown, field: Field, at: string): string[] {
  if (field.list) {
    const { min = 0, max = Infinity } = typeof field.list === 'object' ? field.list : {};
    if (!Array.isArray(value)) return [`${at}: not a list`];
    return [...(value.length < min || value.length > max ? [`${at}: ${value.length} items`] : []),
      ...value.flatMap((v, i) => breaks(v, { ...field, list: false }, `${at}[${i}]`))];
  }
  if (field.type === 'object') {
    const v = value as Record<string, unknown>, known = new Set(['_block', ...field.fields!.map(f => f.name)]);
    return [...Object.keys(v).filter(k => !known.has(k)).map(k => `${at}.${k}: not in the form`),
      ...field.fields!.flatMap(f => v[f.name!] === undefined || v[f.name!] === ''
        ? (f.required ? [`${at}.${f.name}: required`] : []) : breaks(v[f.name!], f, `${at}.${f.name}`))];
  }
  if (field.type === 'select') return field.options!.values!.map(o => typeof o === 'string' ? o : o.value).includes(value as string) ? [] : [`${at}: ${value} is not offered`];
  if (field.type === 'boolean') return typeof value === 'boolean' ? [] : [`${at}: not true or false`];
  if (field.type === 'number') return typeof value === 'number' ? [] : [`${at}: not a number`];
  if (typeof value !== 'string') return [`${at}: not text`];
  return field.options?.maxlength && value.length > field.options.maxlength ? [`${at}: over ${field.options.maxlength} characters`] : [];
}

test('every template keeps to the form, so the tool can save it', () => {
  const blocks = resolve(config.components.delene).blocks!;
  for (const [id, t] of Object.entries(TEMPLATES)) {
    const found = t.sections.flatMap((part, i) => {
      const block = blocks.find(b => b.name === part._block);
      return block ? breaks(part, block, `${id}, part ${i + 1} (${part._block})`) : [`${id}, part ${i + 1}: no kind ${part._block}`];
    });
    assert.deepEqual(found, [], id);
  }
});

test('the button in each course form offers exactly the templates made for it, in their own words', () => {
  for (const form of Object.keys(FORMS) as Form[]) {
    const entry = config.content.find((e: { name: string }) => e.name === form);
    assert.equal(entry.path, FORMS[form]);
    const button = entry.actions?.find((a: { workflow: string }) => a.workflow === 'mal.yml');
    assert.ok(button, `${form}: the button`);
    const offered = button.fields.find((f: { name: string }) => f.name === 'mal').options;
    assert.deepEqual(offered, Object.entries(TEMPLATES).filter(([, t]) => t.for === form).map(([value, t]) => ({ label: `${t.name}: ${t.about}`, value })), form);
  }
});
