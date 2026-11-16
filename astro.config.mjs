import { defineConfig, fontProviders } from 'astro/config';

// The two font families are downloaded once at build time and served from our own address (nothing is fetched from Google by visitors).
const font = (name, cssVariable, weights, fallbacks) => ({
  provider: fontProviders.fontsource(), name, cssVariable, weights, styles: ['normal'], subsets: ['latin'], fallbacks,
});

export default defineConfig({
  site: 'https://filmlabung.no',
  fonts: [
    font('Archivo', '--body', [400, 600], ['Helvetica Neue', 'Arial', 'sans-serif']),
    font('Big Shoulders Display', '--display', [600, 800, 900], ['Arial Narrow', 'sans-serif']),
  ],
});
