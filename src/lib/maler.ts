// The templates ("maler"): ready-made pages an editor starts from, with the button "Start fra en mal" on the two course pages in
// Klipperommet (until 2026-12-16 also in the two course forms, .pages.yml: README, "The templates"). A template is a list of parts ("Delene på siden"), stored exactly as the editing tool stores them, one file per
// template in src/data/maler/. Words only the editor can write are in [square brackets], as in a new part, so a template never
// puts half-written words in front of visitors (deler.ts).
//   name, about:  what the button's list says, "Ferieuke: hele uka, dag for dag" (and the hidden page /kurs/forhandsvisning/)
//   for:          the form it is offered in, by its name in .pages.yml: "kurs" or "mellom-kursene"
// The forms' button ran .github/workflows/mal.yml, which replaces the parts in that form's file with the template's (apply, through
// .github/mal.ts) and saves; the top, the look and the course's facts stay. Each template can be seen first on its own hidden
// page, on the page it is made for (src/pages/kurs/forhandsvisning/[side].astro).
// A new template: its file in src/data/maler/ and one line in TEMPLATES; with the forms' button back, one option under it in
// .pages.yml too, in the same words ("<name>: <about>"). Tested in maler.test.ts.
import between from '../data/maler/mellom-kursene.json' with { type: 'json' };
import holiday from '../data/maler/ferieuke.json' with { type: 'json' };
import short from '../data/maler/kort.json' with { type: 'json' };
import type { StoredPart } from './deler.ts';

// The forms the button is on, by their names in .pages.yml, and their files
export const FORMS = { kurs: 'src/data/kurs.json', 'mellom-kursene': 'src/data/mellom-kursene.json' } as const;
export type Form = keyof typeof FORMS;
export interface Template { name: string; about: string; for: Form; sections: StoredPart[] }

// By the names the button sends (its options' values in .pages.yml), which are also the hidden pages' addresses: /mal-<id>/
export const TEMPLATES: Record<string, Template> = {
  'mellom-kursene': between as Template,
  ferieuke: holiday as Template,
  kort: short as Template,
};

// What the button sends is Pages CMS's payload, all of it typed or chosen by whoever pressed it, so only the two things needed
// are read, and only fixed values are accepted: a template from TEMPLATES, and the form it is made for.
// read: a file's text. Gives the file to change, its new text, and the template; a mistake throws (it ends up in GitHub's log).
export function apply(payload: string, read: (file: string) => string) {
  const p = JSON.parse(payload) as { inputs?: { mal?: unknown }; context?: { name?: unknown; path?: unknown } };
  const form = p.context?.name, id = p.inputs?.mal;
  if (typeof form !== 'string' || !Object.hasOwn(FORMS, form)) throw new Error(`Not a course form: ${JSON.stringify(form)}.`);
  const file = FORMS[form as Form];
  if (p.context?.path != null && p.context.path !== file) throw new Error(`The form ${form} is not the file ${JSON.stringify(p.context.path)}.`);
  if (typeof id !== 'string' || !Object.hasOwn(TEMPLATES, id)) throw new Error(`No template called ${JSON.stringify(id)}.`);
  const template = TEMPLATES[id];
  if (template.for !== form) throw new Error(`The template ${id} is for the form ${template.for}, not ${form}.`);
  // Only the parts change; whatever else the file holds stays where it was
  const data = JSON.parse(read(file));
  data.sections = structuredClone(template.sections);
  return { file, text: JSON.stringify(data, null, 2) + '\n', template };
}
