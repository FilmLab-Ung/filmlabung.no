// The name of the build, set when the site is built (astro.config.mjs), for Klipperommet's fingerprints
interface ImportMetaEnv { readonly BYGG: string }
// Cloudflare's settings, as the pages drawn on request read them (import { env } from 'cloudflare:workers'): Klipperommet's, the
// same that worker/index.ts is handed (README, "Klipperommet")
declare module 'cloudflare:workers' {
  export const env: { KLIPPEROMMET?: string; ACCESS_TEAM?: string; ACCESS_AUD?: string; REDAKTORER?: string; GITHUB_APP?: string; GITHUB_NOKKEL?: string };
}
