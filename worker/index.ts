// The site's only server code. Cloudflare serves the built pages (dist/) itself and runs this only for the addresses below
// (`run_worker_first` in wrangler.jsonc). Nothing is stored. Three jobs, each ending in an e-mail to post@ through Cloudflare (the
// notice also to whoever looks after the code):
//   /skjema/neste-kurs  the short form at /neste-kurs/ (README, "The short form")
//   /skjema/pamelding   the sign-up form for a course, /kurs/pamelding/ (README, "The sign-up form")
//   /varsel             a notice from GitHub when a check stops a save made in the editing tool (README, "The notice")
// And two that send nothing: /video/… answers with the part of a film a browser asks for, so a film can be jumped forward in
// (README, "The films"); /klipperommet… is the on-page editor, drawn by Astro on request, behind its door, and "not found" while
// it is switched off (README, "Klipperommet").
// Any other address goes on to the built pages, which answer with the "not found" page.
// And each night, with no address: is the course on /kurs/ over? Then the page between courses goes up (README, "When a course is over").
import { readForm, emailFor } from '../src/lib/skjema.ts';
import { readSignup, emailFor as signupEmail } from '../src/lib/pamelding.ts';
import { readReport, noticeFor } from '../src/lib/varsel.ts';
import { who } from '../src/lib/tilgang.ts';

type Email = ReturnType<typeof emailFor> | ReturnType<typeof signupEmail> | ReturnType<typeof noticeFor>;

// The two forms, by their sending address: the page each is on (its pages after Send are takk/ and ikke-sendt/ under it), and
// what a send becomes: the e-mail, 'trap' (a robot filled in the hidden field) or null (a rule is broken). A sign-up is for the
// course in the course form as this code was built with it (the site and this code are built and uploaded together); the course
// pages' code is loaded only then, as Astro is for the editor, so the other addresses here never carry it
type Sent = Email | 'trap' | null;
const then = <T extends object>(read: T | 'trap' | null, email: (filled: T) => Email): Sent => read === 'trap' || read === null ? read : email(read);
const FORMS: Record<string, { page: string; mail(data: FormData, now: Date): Sent | Promise<Sent> }> = {
  '/skjema/neste-kurs': { page: '/neste-kurs/', mail: (data, now) => then(readForm(data), f => emailFor(f, now)) },
  '/skjema/pamelding': { page: '/kurs/pamelding/', mail: async (data, now) => {
    const { signupCourse } = await import('../src/lib/kurs.ts');
    return then(readSignup(data, now, signupCourse), s => signupEmail(s, now));
  } },
};
// What Cloudflare hands this code (wrangler.jsonc)
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };                      // the built pages
  EPOST: { send(message: Email): Promise<unknown> };                           // e-mail, held to our senders and to post@
  GRENSE: { limit(options: { key: string }): Promise<{ success: boolean }> };  // how often one visitor may send the form
  VARSEL_NOKKEL?: string;   // the key GitHub must show to send a notice: a secret in Cloudflare and on GitHub, never in the code
  VARSEL: Env['EPOST'];     // e-mail for the notice's other reader, held to our sender and to the addresses confirmed in the account
  VARSEL_TIL?: string;      // who that is, whoever looks after the code: their address, a secret (the code is public). None: only post@
  // Klipperommet (README, "Klipperommet"). The switch: "on" switches the editor on, behind its door; "local" opens it without a door
  // and without saving, only where there is no list of editors (the Mac); anything else, or nothing (the standard), leaves it off.
  KLIPPEROMMET?: string;
  ACCESS_TEAM?: string;     // the door: our team at Cloudflare Access and its application's AUD tag (wrangler.jsonc),
  ACCESS_AUD?: string;
  REDAKTORER?: string;      // and who may come in, by address, with the name a save is signed with (a secret)
  GITHUB_APP?: string;      // the key Klipperommet saves with, which the nightly check uses too (src/lib/github.ts)
  GITHUB_NOKKEL?: string;
}
interface Context { waitUntil(promise: Promise<unknown>): void }   // what Cloudflare hands each request besides (for Astro)

export default {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (Object.hasOwn(FORMS, pathname)) return form(request, env, FORMS[pathname]);
    if (pathname === '/varsel') return notice(request, env);
    if (pathname.startsWith('/video/')) return film(request, env);
    if (pathname === '/klipperommet' || pathname.startsWith('/klipperommet/')) return editor(request, env, ctx);
    return site(request, env, ctx);
  },
  // Each night (wrangler.jsonc, "triggers"): src/lib/kursslutt.ts, with Klipperommet's key. A run that fails is marked failed in
  // Cloudflare's list of the Worker's runs, and the next one asks again.
  async scheduled(_: unknown, env: Env): Promise<void> {
    const [{ afterCourse, VIA, NAME }, { read, commit }] = await Promise.all([import('../src/lib/kursslutt.ts'), import('../src/lib/github.ts')]);
    const app = { id: env.GITHUB_APP, key: env.GITHUB_NOKKEL };
    console.log(`The nightly check: ${await afterCourse({ read: file => read(app, file), commit: (changes, note) => commit(app, { changes, name: NAME, via: VIA, note }) })}`);
  },
};

// Klipperommet, the on-page editor (src/pages/klipperommet/): Astro draws it on request, handed only this address. Off unless the
// KLIPPEROMMET setting says otherwise: until then the whole address, with or without the slash, is the "not found" page, as any
// address with no page. "on": every request must come through the door, Cloudflare Access, whose token is checked here again
// (src/lib/tilgang.ts), so a mistake in Access's settings can't open it. "local": the copy on the Mac, with no door, which saves
// nothing (src/pages/klipperommet/lagre.ts). It opens only where there is no list of editors (REDAKTORER): never on Cloudflare,
// where "on" needs one. (The copy on the Mac can't be told by its address: it hands this code every request as for filmlabung.no.)
// One exception, on the Mac only: `npm run dev` builds nothing, so every page's photos come through the editor's photo address
// there (astro.config.mjs), which stays open.
async function editor(request: Request, env: Env, ctx: Context): Promise<Response> {
  if (import.meta.env.DEV && new URL(request.url).pathname === '/klipperommet/bilde') return astro(request, env, ctx);
  if (env.KLIPPEROMMET === 'local' && !env.REDAKTORER) return astro(request, env, ctx);
  if (env.KLIPPEROMMET !== 'on') return site(new Request(new URL('/finnes-ikke/', request.url)), env, ctx);
  const door = { team: env.ACCESS_TEAM, aud: env.ACCESS_AUD, editors: env.REDAKTORER };
  if (await who(request.headers.get('Cf-Access-Jwt-Assertion'), door)) return astro(request, env, ctx);
  return new Response('Ingen tilgang til Klipperommet.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// The built pages and files. In `npm run dev` nothing is built: there Astro draws every page on request, with its photos and the
// "not found" page, as it did before this code ran there.
const site = (request: Request, env: Env, ctx: Context) => import.meta.env.DEV ? astro(request, env, ctx) : env.ASSETS.fetch(request);

// Astro's own server code, loaded only when a page is drawn on request, so the forms, the notice and the films never wait for it
async function astro(request: Request, env: Env, ctx: Context): Promise<Response> {
  const { handle } = await import('@astrojs/cloudflare/handler');
  return handle(request, env as never, ctx as never);
}

// A film, in the part asked for. To play a film from the middle (jumping forward, the door film's chapters), a browser asks
// for part of the file (a "Range"); Cloudflare's static files always send the whole file instead (seen 2026-12-02), and Chrome
// then can't jump at all (Safari copes). So the whole film is kept in Cloudflare's cache in this data centre, and the cache
// cuts out the part asked for: it answers a Range request with "206 Partial Content" by itself, so no bytes pass through
// this code. The copy is kept under the file's version (its ETag), so a film replaced under the same name is never served
// stale. Only /video/ comes here (`run_worker_first`): every other file is still served by Cloudflare directly, free and
// uncounted (Cloudflare's "Workers Caching" would also do this, but every request on the site would then count against
// the free plan's daily limit). If the cache can't be used, the whole film, as before.
const cache = (globalThis as unknown as { caches: { default: Cache } }).caches.default;
async function film(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') return env.ASSETS.fetch(request);
  const url = new URL(request.url);
  url.search = '';
  const head = await env.ASSETS.fetch(new Request(url, { method: 'HEAD' })), etag = head.headers.get('ETag');
  if (!head.ok || !etag) return env.ASSETS.fetch(request);
  const key = new URL(url);
  key.searchParams.set('v', etag);
  // The browser's own headers go along (Range, If-Range, If-None-Match): the cache answers them as a server would
  const ask = () => cache.match(new Request(key, { headers: request.headers }));
  let kept = await ask();
  if (!kept) {
    const whole = await env.ASSETS.fetch(new Request(url));
    if (!whole.ok) return whole;
    const copy = new Response(whole.body, whole);
    copy.headers.set('Cache-Control', 'public, max-age=31536000, immutable');   // safe to keep: a new version gets a new key
    await cache.put(key, copy).catch(() => undefined);
    kept = await ask();
    if (!kept) return env.ASSETS.fetch(request);
  }
  // To the browser, the same rules as every other file: check back each time (cheap: the ETag answers "unchanged")
  const answer = new Response(kept.body, kept);
  answer.headers.set('Cache-Control', head.headers.get('Cache-Control') ?? 'public, max-age=0, must-revalidate');
  answer.headers.set('Accept-Ranges', 'bytes');
  return answer;
}

async function form(request: Request, env: Env, { page, mail }: typeof FORMS[string]): Promise<Response> {
  const url = new URL(request.url);
  // 303: the browser fetches the page it is sent to, so reloading that page doesn't send the form again
  const go = (path: string) => Response.redirect(new URL(path, url).href, 303);
  const THANKS = `${page}takk/`, FAILED = `${page}ikke-sendt/`;
  if (request.method !== 'POST') return go(page);

  // Turned away: a form sent from another site; more than 10 sends a minute from one address (a whole school can share one);
  // anything far bigger than our form (formOf). The limit lets the form through if the counter can't be reached.
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return go(FAILED);
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  if (!await env.GRENSE.limit({ key: ip }).then(r => r.success, () => true)) return go(FAILED);

  const data = await formOf(request).catch(() => null);
  const sent = data && await mail(data, new Date());
  if (sent === 'trap') return go(THANKS);   // a robot: it is shown the thank-you page, and nothing is sent
  if (!sent) return go(FAILED);
  return go(await send(env.EPOST, sent) ? THANKS : FAILED);
}

// What a form sent, read only up to 20 kB, far more than either of ours ever is: null if there is more, or if it isn't a form.
// The bytes are counted as they arrive, as a request can leave out its size (Content-Length) or state a wrong one: the size it
// states was all that was checked until an outside review (2026-12-06) found that a request without one got through.
const MOST = 20_000;
async function formOf(request: Request): Promise<FormData | null> {
  const chunks: BlobPart[] = [], reader = request.body?.getReader();
  let size = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.byteLength) > MOST) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  return new Response(new Blob(chunks), { headers: { 'Content-Type': request.headers.get('Content-Type') ?? '' } }).formData().catch(() => null);
}

async function notice(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (!env.VARSEL_NOKKEL || !same(request.headers.get('Authorization') ?? '', `Bearer ${env.VARSEL_NOKKEL}`)) return new Response(null, { status: 401 });
  const report = await request.json().then(readReport, () => null);
  if (!report) return new Response(null, { status: 400 });
  const email = noticeFor(report), to = env.VARSEL_TIL?.trim();
  const sent = await Promise.all([send(env.EPOST, email), ...(to ? [send(env.VARSEL, { ...email, to })] : [])]);
  return new Response(null, { status: sent.every(Boolean) ? 204 : 502 });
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

async function send(through: Env['EPOST'], email: Email): Promise<boolean> {
  for (let attempt = 0; ; attempt++) {
    try {
      await through.send(email);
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
