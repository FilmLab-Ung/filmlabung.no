// The site's only server code. Cloudflare serves the built pages (dist/) itself and runs this only for an address that is not
// a file. It has one job: the short form at /neste-kurs/ is sent to /skjema/neste-kurs, and this e-mails it to post@ through
// Cloudflare (README, "The short form"). Nothing is stored. Any other address goes on to the built pages, which answer
// with the "not found" page.
import { readForm, emailFor } from '../src/lib/skjema.ts';

// What Cloudflare hands this code (wrangler.jsonc)
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };                      // the built pages
  EPOST: { send(message: ReturnType<typeof emailFor>): Promise<unknown> };     // e-mail, held to one sender and to post@
  GRENSE: { limit(options: { key: string }): Promise<{ success: boolean }> };  // how often one visitor may send
}

const THANKS = '/neste-kurs/takk/', FAILED = '/neste-kurs/ikke-sendt/';
// Worth another try: post@'s mail server often says "not now" to a sender it hasn't seen for a while (seen 2026-11-24)
const TRY_AGAIN = new Set(['E_DELIVERY_FAILED', 'E_INTERNAL_SERVER_ERROR', 'E_RATE_LIMIT_EXCEEDED', 'E_EMAIL_SENDING_NOT_READY']);
const WAITS = [1, 2, 4];   // seconds before the second, third and fourth try

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== '/skjema/neste-kurs') return env.ASSETS.fetch(request);
    // 303: the browser fetches the page it is sent to, so reloading that page doesn't send the form again
    const go = (path: string) => Response.redirect(new URL(path, url).href, 303);
    if (request.method !== 'POST') return go('/neste-kurs/');

    // Turned away: a form sent from another site; more than 10 sends a minute from one address (a whole school can share one);
    // anything far bigger than our form. The limit lets the form through if the counter can't be reached.
    const origin = request.headers.get('Origin');
    if (origin && origin !== url.origin) return go(FAILED);
    const ip = request.headers.get('CF-Connecting-IP') ?? '';
    if (!await env.GRENSE.limit({ key: ip }).then(r => r.success, () => true)) return go(FAILED);
    if (Number(request.headers.get('Content-Length')) > 20_000) return go(FAILED);

    const form = await request.formData().then(readForm, () => null);
    if (form === 'trap') return go(THANKS);   // a robot: it is shown the thank-you page, and nothing is sent
    if (!form) return go(FAILED);

    const email = emailFor(form, new Date());
    for (let attempt = 0; ; attempt++) {
      try {
        await env.EPOST.send(email);
        return go(THANKS);
      } catch (error) {
        const code = (error as { code?: string }).code ?? 'no code';
        if (attempt === WAITS.length || !TRY_AGAIN.has(code)) {
          console.error(`The short form could not be sent (${code}), after ${attempt + 1} tries`);   // no names or addresses
          return go(FAILED);
        }
        await new Promise(resolve => setTimeout(resolve, WAITS[attempt] * 1000));
      }
    }
  },
};
