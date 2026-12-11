// Hjem's photos and the films' texts, as their content file holds them (src/data/hjem.json; the form "Forsiden" in the editing tool).
// The page and its sections are drawn from the saved file, or from a draft of it that Klipperommet hands them (src/pages/index.astro).
// Its headlines are in the sections themselves: their size is set to fit those words.
import { exists, type Photo } from './bilder.ts';
import saved from '../data/hjem.json' with { type: 'json' };

export interface Step extends Photo { name: string }
// slug: what the film's files are called (README, "Adding a film"), so a film is added by whoever looks after the code
export interface Film { slug: string; title: string; kind: string; year: number; director?: string; text: string }
export interface Home { poster: Photo; studio: Photo; steps: Step[]; who: Photo; films: Film[] }
export const home: Home = saved;

// What keeps a draft from being drawn, in her words: a photo not there any more. Listed on the hidden page and in the room; on the page
// visitors see, the build stops at it (src/lib/bilder.ts, file)
export const missing = (h: Partial<Home>) => [
  ...([['poster', 'bildet på plakaten'], ['studio', 'bakgrunnsbildet i Åpent studio'], ['who', 'bildet i Hvem du møter her']] as const).flatMap(([k, name]) => exists(h[k]?.image ?? '') ? [] : [`${name} mangler`]),
  ...(h.steps ?? []).flatMap((s, i) => exists(s.image ?? '') ? [] : [`bildet til steg ${i + 1} mangler`]),
];
