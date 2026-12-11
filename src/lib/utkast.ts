// Klipperommet's drafts of their own (module E10; src/lib/lagring.ts): a page's draft, saved from the room while visitors see the page,
// and seen only on its hidden page, /kurs/forhandsvisning/utkast-<page>/, /om-oss/, /stottespillere/, /kalender/, /kontakt/ or /forsiden/forhandsvisning/, until it is published. Found when the site is built, by
// Vite's import.meta.glob: for the build only, never in the browser or in a test run by Node.
import { readCourse, readBetween, type StoredCourse, type StoredBetween } from './kurs.ts';
import type { Draft } from './lagring.ts';
import type { About } from './om-oss.ts';
import type { Stored } from './aktiviteter.ts';
import type { Contact } from './site.ts';
import type { Home } from './hjem.ts';
import type { Supporter } from '../components/Supporters.astro';

const files = import.meta.glob<Draft>('../data/utkast/*.json', { eager: true, import: 'default' });
const NAMES = { kurset: { file: 'kurs', name: 'utkastet til kurset' }, 'mellom-kursene': { file: 'mellom-kursene', name: 'utkastet til siden mellom kursene' } };

// The course pages' drafts there are, by the room's name for each page: the draft read as its page (never published), and what its hidden page calls it
export const DRAFTS = Object.entries(NAMES).flatMap(([side, { file, name }]) => {
  const d = files[`../data/utkast/${file}.json`];
  if (!d) return [];
  return [{ side, name, page: side === 'kurset' ? readCourse(d.page as StoredCourse) : readBetween(d.page as StoredBetween) }];
});
// Om oss's draft, if there is one
export const aboutDraft = files['../data/utkast/om-oss.json']?.page as About | undefined;
// The supporters' draft, if there is one
export const supportersDraft = files['../data/utkast/stotte.json']?.page as { supporters?: Supporter[] } | undefined;
// The calendar's draft, if there is one
export const calendarDraft = files['../data/utkast/aktiviteter.json']?.page as Stored | undefined;
// The contact details' draft, if there is one
export const contactDraft = files['../data/utkast/site.json']?.page as Contact | undefined;
// Hjem's draft, if there is one
export const homeDraft = files['../data/utkast/hjem.json']?.page as Home | undefined;
