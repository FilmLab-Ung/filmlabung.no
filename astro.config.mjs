import { defineConfig, fontProviders } from 'astro/config';

// The two font families are downloaded once at build time and served from our own address (nothing is fetched from Google by visitors).
const font = (name, cssVariable, weights, fallbacks) => ({
  provider: fontProviders.fontsource(), name, cssVariable, weights, styles: ['normal'], subsets: ['latin'], fallbacks,
});

export default defineConfig({
  // The site's address. Until launch it is the test address; ON LAUNCH DAY change it to 'https://filmlabung.no' (README, "On launch day").
  // Link previews and each page's official address are built from it, and while it is the test address every page asks
  // search engines to stay away (src/layouts/Base.astro).
  site: 'https://filmlabung.filmlabung-no.workers.dev',
  fonts: [
    font('Archivo', '--body', [400, 600], ['Helvetica Neue', 'Arial', 'sans-serif']),
    font('Big Shoulders Display', '--display', [600, 800, 900], ['Arial Narrow', 'sans-serif']),
  ],
});
