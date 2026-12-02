// The site's only server code. Cloudflare serves the built pages (dist/) itself and runs this only for the addresses below
// (`run_worker_first` in wrangler.jsonc). Nothing is stored. Three jobs, each ending in an e-mail to post@ through Cloudflare:
//   /skjema/neste-kurs  the short form at /neste-kurs/ (README, "The short form")
//   /skjema/pamelding   the sign-up form for a course, /kurs/pamelding/ (README, "The sign-up form")
//   /varsel             a notice from GitHub when a check stops a save made in the editing tool (README, "The notice")
// Any other address goes on to the built pages, which answer with the "not found" page.
import { readForm, emailFor } from '../src/lib/skjema.ts';
import { readSignup, emailFor as signupEmail } from '../src/lib/pamelding.ts';
import { readReport, noticeFor } from '../src/lib/varsel.ts';

type Email = ReturnType<typeof emailFor> | ReturnType<typeof signupEmail> | ReturnType<typeof noticeFor>;

// The two forms, by their sending address: the page each is on (its pages after Send are takk/ and ikke-sendt/ under it), and
// what a send becomes: the e-mail, 'trap' (a robot filled in the hidden field) or null (a rule is broken)
type Sent = Email | 'trap' | null;
const then = <T>(read: T | 'trap' | null, email: (filled: T) => Email): Sent => read === 'trap' || read === null ? read : email(read);
const FORMS: Record<string, { page: string; mail(data: FormData, now: Date): Sent }> = {
  '/skjema/neste-kurs': { page: '/neste-kurs/', mail: (data, now) => then(readForm(data), f => emailFor(f, now)) },
  '/skjema/pamelding': { page: '/kurs/pamelding/', mail: (data, now) => then(readSignup(data, now), s => signupEmail(s, now)) },
};
// What Cloudflare hands this code (wrangler.jsonc)
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };                      // the built pages
  EPOST: { send(message: Email): Promise<unknown> };                           // e-mail, held to our senders and to post@
  GRENSE: { limit(options: { key: string }): Promise<{ success: boolean }> };  // how often one visitor may send the form
  VARSEL_NOKKEL?: string;   // the key GitHub must show to send a notice: a secret in Cloudflare and on GitHub, never in the code
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (Object.hasOwn(FORMS, pathname)) return form(request, env, FORMS[pathname]);
    if (pathname === '/varsel') return notice(request, env);
    return env.ASSETS.fetch(request);
  },
};

async function form(request: Request, env: Env, { page, mail }: typeof FORMS[string]): Promise<Response> {
  const url = new URL(request.url);
  // 303: the browser fetches the page it is sent to, so reloading that page doesn't send the form again
  const go = (path: string) => Response.redirect(new URL(path, url).href, 303);
  const THANKS = `${page}takk/`, FAILED = `${page}ikke-sendt/`;
  if (request.method !== 'POST') return go(page);

  // Turned away: a form sent from another site; more than 10 sends a minute from one address (a whole school can share one);
  // anything far bigger than our form. The limit lets the form through if the counter can't be reached.
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return go(FAILED);
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  if (!await env.GRENSE.limit({ key: ip }).then(r => r.success, () => true)) return go(FAILED);
  if (Number(request.headers.get('Content-Length')) > 20_000) return go(FAILED);

  const sent = await request.formData().then(data => mail(data, new Date()), () => null);
  if (sent === 'trap') return go(THANKS);   // a robot: it is shown the thank-you page, and nothing is sent
  if (!sent) return go(FAILED);
  return go(await send(env, sent) ? THANKS : FAILED);
}

async function notice(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (!env.VARSEL_NOKKEL || !same(request.headers.get('Authorization') ?? '', `Bearer ${env.VARSEL_NOKKEL}`)) return new Response(null, { status: 401 });
  const report = await request.json().then(readReport, () => null);
  if (!report) return new Response(null, { status: 400 });
  return new Response(null, { status: await send(env, noticeFor(report)) ? 204 : 502 });
}

// Compared in constant time (Cloudflare's own function, not in the browser's types), so the key can't be worked out
// from how long a "no" takes
const same = (a: string, b: string) => {
  const [x, y] = [a, b].map(s => new TextEncoder().encode(s));
  return x.byteLength === y.byteLength && (crypto.subtle as SubtleCrypto & { timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean }).timingSafeEqual(x, y);
};

// Worth another try: post@'s mail server often says "not now" to a sender it hasn't seen for a while (seen 2026-11-24)
const TRY_AGAIN = new Set(['E_DELIVERY_FAILED', 'E_INTERNAL_SERVER_ERROR', 'E_RATE_LIMIT_EXCEEDED', 'E_EMAIL_SENDING_NOT_READY']);
const WAITS = [1, 2, 4];   // seconds before the second, third and fourth try

async function send(env: Env, email: Email): Promise<boolean> {
  for (let attempt = 0; ; attempt++) {
    try {
      await env.EPOST.send(email);
      return true;
    } catch (error) {
      const code = (error as { code?: string }).code ?? 'no code';
      if (attempt === WAITS.length || !TRY_AGAIN.has(code)) {
        console.error(`An e-mail could not be sent (${code}), after ${attempt + 1} tries`);   // no names or addresses
        return false;
      }
      await new Promise(resolve => setTimeout(resolve, WAITS[attempt] * 1000));
    }
  }
}
