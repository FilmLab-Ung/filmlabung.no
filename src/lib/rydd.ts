// What Klipperommet tidies in the words of Om oss as they are saved (README, "Om oss in the room"): spaces and empty lines round them,
// two spaces where one was meant, and " . " typed for the " · " that stands between a person's roles. Only fields for words, as the form
// has them; nothing she would miss. Her fields come in the form's order, as the editing tool writes them, so a face placed anew isn't last. Her draft is tidied just before it is sent, so what she sees is what is saved. Tested in rydd.test.ts.
import type { Field } from './regler.ts';

const line = (s: string) => s.replace(/[ \t ]+/g, ' ').trim();
const words = (s: string, f: Field) => {
  const tidy = f.type === 'text' ? s.replace(/\r\n?/g, '\n').split('\n').map(line).join('\n').replace(/\n{3,}/g, '\n\n').trim() : line(s);
  return f.name === 'role' ? tidy.replace(/ \. (?=\S)/g, ' · ') : tidy;
};
export function tidied<T>(value: T, f: Field): T {
  if (f.list) return (Array.isArray(value) ? value.map(v => tidied(v, { ...f, list: false })) : value) as T;
  if (f.fields && value && typeof value === 'object') {
    const v = value as Record<string, unknown>, known = f.fields.filter(x => x.name! in v);
    return Object.fromEntries([...known.map(x => [x.name!, tidied(v[x.name!], x)]), ...Object.entries(v).filter(([k]) => !known.some(x => x.name === k))]) as T;
  }
  return (typeof value === 'string' && (f.type === 'string' || f.type === 'text') ? words(value, f) : value) as T;
}
