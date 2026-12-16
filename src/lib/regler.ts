// The editing tool's rules: what a form in .pages.yml would refuse to save. One check, used three times (Klipperommet's plan,
// choice 3): by the tests (maler.test.ts holds every template to it), by Klipperommet while Bilge types (its panel is made from
// the same fields), and, from module E5, by the server before a save, as the browser is never trusted on its own.
// It takes .pages.yml as read from YAML: the tests read the file themselves; the site's code gets it from the build
// (astro.config.mjs). Tested in regler.test.ts.

// A field as .pages.yml writes it. A "component" is a field written once and used in several places (`components:` there).
export interface Field {
  name?: string; label?: string; description?: string; type?: string; component?: string; default?: unknown; required?: boolean; readonly?: boolean;
  fields?: Field[]; blocks?: Field[];
  list?: boolean | { min?: number; max?: number; collapsible?: { collapsed?: boolean; summary?: string } };
  pattern?: { regex: string; message?: string };
  options?: { maxlength?: number; min?: number; max?: number; path?: string; media?: string; multiple?: boolean; values?: ({ value: string; label?: string } | string)[] };
}
export interface Config { components: Record<string, Field>; content: (Field & { path?: string })[]; media?: { name: string; input: string }[] }

// A field with each component put in place the way the tool does it (the field's own keys win), all the way down; and a photo field with
// the folder its photos go into: its own (options.path), or its media folder's, the first one when it names none
export function resolve(config: Config, f: Field): Field {
  const c = f.component ? config.components[f.component] : undefined;
  const r: Field = c ? { ...resolve(config, c), ...f, type: c.type ?? 'object' } : { ...f };
  if (r.fields) { r.type ??= 'object'; r.fields = r.fields.map(x => resolve(config, x)); }
  if (r.blocks) r.blocks = r.blocks.map(x => resolve(config, x));
  if (r.type === 'image') r.options = { ...r.options, path: r.options?.path ?? (config.media?.find(m => m.name === r.options?.media) ?? config.media?.[0])?.input };
  return r;
}

// A whole form, by its name in .pages.yml ("kurs"): one group of fields, as its content file is one object.
// "readonly" on the form's own fields closes the form in the editing tool, as the pages are changed in Klipperommet (2026-12-16),
// so it is left out here; deeper down it is kept, for a field nobody changes anywhere (a film's files)
export function form(config: Config, name: string): Field {
  const entry = config.content.find(e => e.name === name);
  if (!entry?.fields) throw new Error(`No form called ${name} in .pages.yml.`);
  return resolve(config, { name, label: entry.label, type: 'object', fields: entry.fields.map(({ readonly: _closed, ...f }) => f) });
}

// The choices a select offers, in the form's order and words
export const choices = (f: Field) => (f.options?.values ?? []).map(o => typeof o === 'string' ? { value: o, label: o } : { value: o.value, label: o.label ?? o.value });

// Where in a content file: its keys and places in lists from the top ("sections", 2, "items", 0, "question")
export type Path = (string | number)[];
// One thing the tool would refuse: where, and why, in English (the tests' and the server's messages) and in Norwegian (the editor's)
export interface Break { path: Path; en: string; no: string }

// Only not filled in yet: what Om oss's draft may be saved without, and Publiser asks for (lagring.ts)
export const unfilled = (b: Break) => b.en === 'required';

// The tool leaves an empty field out, and sometimes stores it empty: both are "not filled in"
const empty = (v: unknown) => v === undefined || v === null || v === '';

// Everything the tool would refuse to save in a value of this field: a choice it doesn't offer, a word or number past its limits,
// words not written as the form asks (a phone number, a web address),
// a required field empty, too many or too few items in a list, a kind of part it doesn't have, or a field it doesn't know (a typo
// in a template would be a field the form never shows). An empty list means the form would save it.
export function breaks(value: unknown, field: Field, path: Path = []): Break[] {
  const no = (en: string, no: string): Break[] => [{ path, en, no }];
  if (field.list) {
    const { min = 0, max = Infinity } = typeof field.list === 'object' ? field.list : {};
    if (!Array.isArray(value)) return no('not a list', 'Skal være en liste.');
    return [
      ...(value.length < min ? no(`${value.length} items, at least ${min}`, `Minst ${min}.`)
        : value.length > max ? no(`${value.length} items, at most ${max}`, `Høyst ${max}.`) : []),
      ...value.flatMap((v, i) => breaks(v, { ...field, list: false }, [...path, i])),
    ];
  }
  if (field.type === 'block') {   // one of the parts in "Delene på siden": its kind is under "_block"
    const kind = (value as { _block?: unknown } | null)?._block, block = field.blocks?.find(b => b.name === kind);
    return block ? breaks(value, block, path) : no(`no kind ${String(kind)}`, 'En del skjemaet ikke har.');
  }
  if (field.type === 'object') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return no('not a group of fields', 'Skal være en gruppe felt.');
    const v = value as Record<string, unknown>, known = new Set(['_block', ...field.fields!.map(f => f.name)]);
    return [
      ...Object.keys(v).filter(k => !known.has(k)).map(k => ({ path: [...path, k], en: 'not in the form', no: 'Feltet finnes ikke i skjemaet.' })),
      ...field.fields!.flatMap(f => empty(v[f.name!])
        ? f.required ? [{ path: [...path, f.name!], en: 'required', no: 'Må fylles ut.' }] : []
        : breaks(v[f.name!], f, [...path, f.name!])),
    ];
  }
  if (field.type === 'select' && field.options?.multiple) {
    if (!Array.isArray(value)) return no('not a list', 'Skal være en liste.');
    if (!value.length && field.required) return no('required', 'Velg minst én.');
    return value.every(v => choices(field).some(c => c.value === v)) ? [] : no(`${value.join(', ')} are not all offered`, 'Ikke et av valgene.');
  }
  if (field.type === 'select') return choices(field).some(c => c.value === value) ? [] : no(`${String(value)} is not offered`, 'Ikke et av valgene.');
  if (field.type === 'boolean') return typeof value === 'boolean' ? [] : no('not true or false', 'Skal være på eller av.');
  if (field.type === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) return no('not a number', 'Skal være et tall.');
    const { min, max } = field.options ?? {};
    if ((min === undefined || value >= min) && (max === undefined || value <= max)) return [];
    return no(`${value} is outside ${min ?? ''}–${max ?? ''}`, min !== undefined && max !== undefined ? `Fra ${min} til ${max}.` : min !== undefined ? `Minst ${min}.` : `Høyst ${max}.`);
  }
  if (typeof value !== 'string') return no('not text', 'Skal være tekst.');
  const most = field.options?.maxlength;
  if (most && value.length > most) return no(`over ${most} characters`, `Høyst ${most} tegn (nå ${value.length}).`);
  return field.pattern && !new RegExp(field.pattern.regex).test(value) ? no(`not ${field.pattern.regex}`, `${field.pattern.message ?? 'Ikke skrevet slik det skal'}.`) : [];
}

// What a form only asks for in its words, as the tool has no rule across two fields: a picture's description, where a group has both; and a
// last day that isn't before the first. For Klipperommet alone, in the room and at the save: a save from the form is never stopped by it.
// Not for the course pages, which have a check of their own for what can't be shown (kurs.ts, deler.ts), and may be saved without it.
function pairs(value: unknown, field: Field, path: Path = []): Break[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => pairs(v, field, [...path, i]));
  if (!field.fields || typeof value !== 'object' || value === null) return [];
  const v = value as Record<string, unknown>, is = (name: string, type: string) => field.fields!.some(f => f.name === name && f.type === type && !f.required);
  return [
    ...is('image', 'image') && is('alt', 'text') && !empty(v.image) && empty(v.alt) ? [{ path: [...path, 'alt'], en: 'required', no: 'Må fylles ut når det er et bilde.' }] : [],
    ...is('end', 'date') && !empty(v.end) && !empty(v.start) && String(v.end) < String(v.start) ? [{ path: [...path, 'end'], en: 'before the first day', no: 'Kan ikke være før den første dagen.' }] : [],
    ...field.fields.flatMap(f => pairs(v[f.name!], f, [...path, f.name!])),
  ];
}
export const refused = (value: unknown, field: Field): Break[] => [...breaks(value, field), ...field.fields?.some(f => f.type === 'block') ? [] : pairs(value, field)];
