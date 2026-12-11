// What Klipperommet tidies in the words of Om oss as they are saved (README, "Om oss in the room"): spaces and empty lines round them,
// two spaces where one was meant, and " . " typed for the " · " that stands between a person's roles. Only fields for words, as the form
// has them; nothing she would miss. Her draft is tidied just before it is sent, so what she sees is what is saved. Tested in rydd.test.ts.
import type { Field } from './regler.ts';

const line = (s: string) => s.replace(/[ \t ]+/g, ' ').trim();
const words = (s: string, f: Field) => {
  const tidy = f.type === 'text' ? s.replace(/\r\n?/g, '\n').split('\n').map(line).join('\n').replace(/\n{3,}/g, '\n\n').trim() : line(s);
  return f.name === 'role' ? tidy.replace(/ \. (?=\S)/g, ' · ') : tidy;
};
export function tidied<T>(value: T, f: Field): T {
  if (f.list) return (Array.isArray(value) ? value.map(v => tidied(v, { ...f, list: false })) : value) as T;
  if (f.fields && value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => { const x = f.fields!.find(x => x.name === k); return [k, x ? tidied(v, x) : v]; })) as T;
  }
  return (typeof value === 'string' && (f.type === 'string' || f.type === 'text') ? words(value, f) : value) as T;
}
