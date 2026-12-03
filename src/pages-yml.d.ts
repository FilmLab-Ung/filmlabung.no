// .pages.yml, the editing tool's settings, as the build hands it to the code (astro.config.mjs)
declare module '*.pages.yml' {
  const config: import('./lib/regler').Config;
  export default config;
}
