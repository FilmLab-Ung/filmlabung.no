// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
import { apply, FORMS, TEMPLATES, type Form } from './maler.ts';
import { readParts } from './deler.ts';
import { resolve, breaks, type Config } from './regler.ts';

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

// The editing tool's settings, and its rules: the same check Klipperommet and the server use (regler.ts)
const config: Config = parse(readFileSync('.pages.yml', 'utf8'));

test('every template keeps to the form, so the tool can save it', () => {
  const parts = resolve(config, config.components.delene);
  for (const [id, t] of Object.entries(TEMPLATES)) {
    const found = breaks(t.sections, parts).map(b => `${id}, part ${Number(b.path[0]) + 1} (${t.sections[Number(b.path[0])]?._block}) ${b.path.slice(1).join('.')}: ${b.en}`);
    assert.deepEqual(found, [], id);
  }
});

test('the button in each course form offers exactly the templates made for it, in their own words', () => {
  for (const form of Object.keys(FORMS) as Form[]) {
    // The form with its buttons (Config, regler.ts, has only what the fields need)
    const entry: Config['content'][number] & { actions?: { workflow: string; fields: { name: string; options: unknown }[] }[] } | undefined =
      config.content.find(e => e.name === form);
    assert.equal(entry?.path, FORMS[form]);
    const button = entry?.actions?.find(a => a.workflow === 'mal.yml');
    assert.ok(button, `${form}: the button`);
    const offered = button.fields.find(f => f.name === 'mal')?.options;
    assert.deepEqual(offered, Object.entries(TEMPLATES).filter(([, t]) => t.for === form).map(([value, t]) => ({ label: `${t.name}: ${t.about}`, value })), form);
  }
});
