// The name of the build, set when the site is built (astro.config.mjs), for Klipperommet's fingerprints
interface ImportMetaEnv { readonly BYGG: string }
// Cloudflare's settings, as the pages drawn on request read them (import { env } from 'cloudflare:workers'): Klipperommet's, the
// same that worker/index.ts is handed (README, "Klipperommet")
declare module 'cloudflare:workers' {
  export const env: { KLIPPEROMMET?: string; ACCESS_TEAM?: string; ACCESS_AUD?: string; REDAKTORER?: string; GITHUB_APP?: string; GITHUB_NOKKEL?: string };
}
// What a page drawn on request tells the parts it draws: felt, that it is Klipperommet's drawing, whose words say their field
// (src/lib/deler.ts, felt). Unset on every page made when the site is built. kal: what is on, from a draft of the calendar, for the footer;
// site: the contact details from a draft of them
declare namespace App { interface Locals { felt?: boolean; kal?: import('./lib/aktiviteter').Activities; site?: import('./lib/site').Site } }
