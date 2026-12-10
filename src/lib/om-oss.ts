// Om oss, as its content file holds it (src/data/om-oss.json; the form "Om oss" in the editing tool). The page and its sections are
// drawn from the saved file, or from a draft of it that Klipperommet hands them (src/pages/om-oss.astro).
import type { Photo } from './bilder.ts';
import saved from '../data/om-oss.json' with { type: 'json' };

// What is empty can be left out: the editing tool does, and Klipperommet stores "" instead
export interface Person {
  name: string; role: string; email?: string; phone?: string; website?: string; text: string; photo: string;
  face: { x: number; y: number; d: number }; lit: string;
}
export interface About { mission: string; vision: string; photo: Photo; team: Person[]; board: { role: string; name: string }[] }
export const about: About = saved;
