// Om oss, as its content file holds it (src/data/om-oss.json; the form "Om oss" in the editing tool). The page and its sections are
// drawn from the saved file, or from a draft of it that Klipperommet hands them (src/pages/om-oss.astro).
import { exists, type Photo } from './bilder.ts';
import saved from '../data/om-oss.json' with { type: 'json' };

// What is empty can be left out: the editing tool does, and Klipperommet stores "" instead
export interface Person {
  name: string; role: string; email?: string; phone?: string; website?: string; text: string; photo: string;
  face: { x: number; y: number; d: number }; lit: string;
}
export interface About { mission: string; vision: string; photo: Photo; team: Person[]; board: { role: string; name: string }[] }
export const about: About = saved;

// What keeps a draft from being drawn, in her words: a portrait, or the photo behind the top, not chosen yet or no longer there. Listed
// on the hidden page and in the room; on the page visitors see, the build stops at it (src/lib/bilder.ts, file).
export const missing = (om: About) => [
  !exists(om.photo?.image) && 'bildet bak Oppdrag og Visjon mangler',
  ...(om.team ?? []).map(p => !exists(p.photo) && `portrettet til ${p.name?.trim() || 'en person uten navn'} mangler`),
].filter(m => m !== false);
