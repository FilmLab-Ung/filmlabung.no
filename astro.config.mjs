import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';
import { parse } from 'yaml';

// The two font families are downloaded once at build time and served from our own address (nothing is fetched from Google by visitors).
const font = (name, cssVariable, weights, fallbacks) => ({
  provider: fontProviders.fontsource(), name, cssVariable, weights, styles: ['normal'], subsets: ['latin'], fallbacks,
});

// .pages.yml, the editing tool's settings, read once when the site is built: Klipperommet makes its panel from the same form, and
// checks a draft by its rules (src/lib/regler.ts). Vite reads no YAML by itself. No public page imports it.
const pagesYml = {
  name: 'pages-yml',
  transform: (code, id) => id.endsWith('/.pages.yml') ? { code: `export default ${JSON.stringify(parse(code))};`, map: null } : undefined,
};

export default defineConfig({
  // Every page is made once, when the site is built, except Klipperommet's (src/pages/klipperommet/), which Astro draws on
  // request on Cloudflare: the adapter. The pages are still made in Node (prerenderEnvironment), photos and all, exactly as
  // before it (imageService 'compile'); only the code in worker/index.ts decides which addresses reach Astro.
  adapter: cloudflare({ prerenderEnvironment: 'node', imageService: 'compile' }),
  // A page drawn on request shows its photos as their original files, through this address, behind Klipperommet's switch
  image: { endpoint: { route: '/klipperommet/bilde' } },
  // No visitor sessions: nothing is stored, and the adapter would otherwise ask Cloudflare for storage to keep them in
  session: false,
  // BYGG names this build: Klipperommet's fingerprints hold it, so a part drawn before an update of the site is drawn again after it
  // (src/pages/klipperommet/[side].astro). Only that file reads it.
  vite: { plugins: [pagesYml], define: { 'import.meta.env.BYGG': JSON.stringify(Date.now().toString(36)) } },
  // The site's address. Link previews and each page's official address are built from it. Set to any other address
  // (a test copy), every page asks search engines to stay away (src/layouts/Base.astro).
  site: 'https://filmlabung.no',
  // The list of pages for search engines (sitemap-index.xml), written at every build, so a new page is listed by itself.
  // Left out: the two pages shown after the short form is sent, the hidden pages of the course page, Om oss, the supporters, the calendar, the contact details and Hjem, the sign-up form and the pages
  // after it, which have no place in search results, and Klipperommet, the editor (drawn on request, so the list would name it).
  integrations: [sitemap({ filter: page => !/\/neste-kurs\/(takk|ikke-sendt)\/$|\/kurs\/(forhandsvisning|pamelding)\/|\/(om-oss|stottespillere|kalender|kontakt|forsiden)\/forhandsvisning\/|\/klipperommet\//.test(page) })],
  // The others belong to the course page: its other heading styles (spray, typewriter) and the looks of its parts that need a font
  // of their own (Spraytekst, Sjablong, Castingbilder, Dagsplan, Manus, Hva du får prøve, VHS). A page loads only the ones it uses (src/components/course/CoursePage.astro).
  fonts: [
    font('Archivo', '--body', [400, 600], ['Helvetica Neue', 'Arial', 'sans-serif']),
    font('Big Shoulders Display', '--display', [600, 800, 900], ['Arial Narrow', 'sans-serif']),
    font('Sedgwick Ave Display', '--spray', [400], ['Arial Narrow', 'sans-serif']),
    font('Courier Prime', '--type', [400, 700], ['Courier New', 'monospace']),
    font('Big Shoulders Stencil Display', '--stencil', [900], ['Arial Narrow', 'sans-serif']),
    font('Caveat', '--hand', [700], ['Bradley Hand', 'cursive']),   // one weight: each is 51 kB
    font('Permanent Marker', '--marker', [400], ['Comic Sans MS', 'cursive']),   // marker pen on gaffer tape (Gaffateip)
    font('VT323', '--vcr', [400], ['Courier New', 'monospace']),                 // a video recorder's screen letters (VHS)
  ],
});
