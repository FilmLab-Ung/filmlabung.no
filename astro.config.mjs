import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The two font families are downloaded once at build time and served from our own address (nothing is fetched from Google by visitors).
const font = (name, cssVariable, weights, fallbacks) => ({
  provider: fontProviders.fontsource(), name, cssVariable, weights, styles: ['normal'], subsets: ['latin'], fallbacks,
});

export default defineConfig({
  // The site's address. Link previews and each page's official address are built from it. Set to any other address
  // (a test copy), every page asks search engines to stay away (src/layouts/Base.astro).
  site: 'https://filmlabung.no',
  // The list of pages for search engines (sitemap-index.xml), written at every build, so a new page is listed by itself.
  // Left out: the two pages shown after the short form is sent, and the course page's hidden preview, which have no place in search results.
  integrations: [sitemap({ filter: page => !/\/(neste-kurs\/(takk|ikke-sendt)|kurs\/forhandsvisning)\/$/.test(page) })],
  // The last two are the course page's other heading styles (src/data/kurs.json, "look"); only the course page loads them, and only the one chosen.
  fonts: [
    font('Archivo', '--body', [400, 600], ['Helvetica Neue', 'Arial', 'sans-serif']),
    font('Big Shoulders Display', '--display', [600, 800, 900], ['Arial Narrow', 'sans-serif']),
    font('Sedgwick Ave Display', '--spray', [400], ['Arial Narrow', 'sans-serif']),
    font('Courier Prime', '--type', [700], ['Courier New', 'monospace']),
  ],
});
