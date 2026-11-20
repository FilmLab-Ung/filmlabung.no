// robots.txt: tells search engines where the list of pages is. Built from `site` in astro.config.mjs, so the address lives in one place.
// Cloudflare puts its own lines (content signals) in front of this file; see README, "Search engines".
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => new Response(`Sitemap: ${new URL('sitemap-index.xml', site)}\n`);
