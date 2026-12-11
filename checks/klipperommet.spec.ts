// Klipperommet, the on-page editor (README, "Klipperommet"): its engine and its door. The server draws a course page from a draft
// (src/pages/klipperommet/[side].astro); the whole address is "not found" unless the KLIPPEROMMET setting says otherwise, and switched
// on it lets nobody in without Access's token (worker/index.ts). The usual test copy has it off, as on Cloudflare; a second copy of
// the same built site has it as on the Mac ("local"), a third switched on, behind a door made up for the checks (playwright.config.ts).
// The promises checked here: a draft drawn on request looks exactly as its hidden page under /kurs/forhandsvisning/ does once saved,
// photos aside (the editor shows them as their original files; the built pages make them smaller), and the fields its words say
// (checks/felt.spec.ts); and the door and the switch
// refuse what they should. Who Access lets in, and what a save must pass: src/lib/tilgang.test.ts and lagring.test.ts.
import { test, expect, type Browser, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { dist } from './pages';

const ON = 'http://localhost:4398', DOOR = 'http://localhost:4397';
const PAGES = [   // each page the editor draws, the content file its draft is a copy of, and its hidden page
  { side: 'kurset', draft: 'src/data/kurs.json', hidden: '/kurs/forhandsvisning/kurset/' },
  { side: 'mellom-kursene', draft: 'src/data/mellom-kursene.json', hidden: '/kurs/forhandsvisning/mellom-kursene/' },
  { side: 'alle-delene', draft: 'src/data/katalog.json', hidden: '/kurs/forhandsvisning/alle-delene/' },
  { side: 'om-oss', draft: 'src/data/om-oss.json', hidden: '/om-oss/' },   // the page visitors see: its hidden page is only its draft's
  { side: 'kalender', draft: 'src/data/aktiviteter.json', hidden: '/kalender/' },
  { side: 'forsiden', draft: 'src/data/hjem.json', hidden: '/' },
];
const json = { 'Content-Type': 'application/json' };
// Every address of Klipperommet's: the room (with and without the slash), its drawings, Lagre and the checks after it, its list of
// photos (a file made when the site is built, behind the door all the same), new photos, photos deleted, and its earlier versions
const EVERY = ['/klipperommet', '/klipperommet/', '/klipperommet/kurset/', '/klipperommet/alle-delene/', '/klipperommet/lagre', `/klipperommet/sjekk?lagring=${'d'.repeat(40)}`,
  '/klipperommet/bilder.json', '/klipperommet/last-opp', '/klipperommet/slett-bilde', '/klipperommet/versjoner?side=kurset'];
const draw = (side: string, draft: string) => fetch(`${ON}/klipperommet/${side}/`, { method: 'POST', headers: json, body: draft });

// A photo by its file, however it is asked for: made smaller at build ("/_astro/plakat_0521.V5pUf5d4_Z1abc.avif") or the original
// on request ("/klipperommet/bilde?href=%2F_astro%2Fplakat_0521.V5pUf5d4.jpg&w=800&…")
const ORIGINAL = /\/klipperommet\/bilde\?href=%2F_astro%2F([^"&\s,]+?\.[\w-]{8})\.\w+(?:&(?:amp;)?(?!quot;)[^"&\s,]*)*/g;
const photosAside = (html: string) => html.replace(ORIGINAL, 'foto:$1').replace(/\/_astro\/([^"/\s,]+?\.[\w-]{8})_[\w-]+\.\w+/g, 'foto:$1');
// The page's own address (also the menu's mark on the page she is on), how its styles are packed (the built pages share files; the page drawn on request has one of its own), and
// the field each word says it comes from, which only the room's drawing says (module E8a; src/lib/deler.ts, felt), and the draft handed to Kalender's script
const head = (html: string) => html
  .replace(/ data-felt="[^"]*"| data-side="(?:stotte|kalender|kurset|kontakt)"| data-utkast="[^"]*"| aria-current="page"/g, '')
  .replace(/(rel="canonical" href|property="og:url" content)="[^"]*"/g, '$1=""')
  .replace(/<link rel="stylesheet" href="\/_astro\/[^"]+\.css">|<style>[^<]*<\/style>/g, '');

test('Klipperommet is "not found" unless switched on', async ({ request }) => {
  const notFound = await (await request.get('/finnes-ikke/')).text();
  const photo = readdirSync(`${dist}/_astro`).find(f => /^plakat_0521\.[\w-]{8}\.jpg$/.test(f));
  expect(photo, 'an original photo to ask for').toBeTruthy();
  for (const path of [...EVERY, `/klipperommet/bilde?href=%2F_astro%2F${photo}`]) {
    for (const answer of [await request.get(path), await request.post(path, { headers: json, data: readFileSync('src/data/kurs.json') })]) {
      expect(answer.status(), path).toBe(404);
      expect(await answer.text(), path).toBe(notFound);
    }
  }
});

test('switched on, Klipperommet lets nobody in without Access\'s token, nor with one Access did not sign', async () => {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const claims = { aud: ['sjekk'], iss: 'https://filmlabung-sjekk.cloudflareaccess.com', email: 'sjekk@example.com', exp: Date.now() / 1000 + 3600 };
  const forged = [`${part({ alg: 'none' })}.${part(claims)}.`, `${part({ alg: 'HS256', kid: 'x' })}.${part(claims)}.c2lnbmVk`, 'ikke-et-token'];
  for (const path of [...EVERY, '/klipperommet/bilde?href=%2Ffavicon-192.png']) {
    for (const token of [undefined, ...forged]) {
      const headers = { ...json, Origin: DOOR, ...token && { 'Cf-Access-Jwt-Assertion': token } };
      for (const answer of [await fetch(`${DOOR}${path}`, { headers }), await fetch(`${DOOR}${path}`, { method: 'POST', headers, body: readFileSync('src/data/kurs.json') })]) {
        expect(answer.status, `${path} ${token ?? 'without a token'}`).toBe(403);
        expect(await answer.text()).toBe('Ingen tilgang til Klipperommet.');
      }
    }
  }
});

test('the copy on the Mac ("local") saves nothing, uploads nothing, follows no checks and reads no earlier versions', async () => {
  const save = await fetch(`${ON}/klipperommet/lagre`, { method: 'POST', headers: { ...json, Origin: ON },
    body: JSON.stringify({ side: 'kurset', text: readFileSync('src/data/kurs.json', 'utf8'), base: 'b'.repeat(40) }) });
  expect(save.status).toBe(403);
  expect((await save.json()).melding).toBe('Dette er en prøve på denne maskinen: herfra lagres ingenting.');
  const upload = await fetch(`${ON}/klipperommet/last-opp`, { method: 'POST', headers: { ...json, Origin: ON },
    body: JSON.stringify({ innhold: readFileSync('src/assets/kursside/jente_kamera.jpg').toString('base64') }) });
  expect(upload.status).toBe(403);
  expect((await upload.json()).melding).toBe('Dette er en prøve på denne maskinen: herfra lastes ingenting opp.');
  const gone = await fetch(`${ON}/klipperommet/slett-bilde`, { method: 'POST', headers: { ...json, Origin: ON }, body: JSON.stringify({ image: '/src/assets/team/rawad.jpg' }) });
  expect([gone.status, (await gone.json()).melding]).toEqual([403, 'Dette er en prøve på denne maskinen: herfra slettes ingenting.']);
  expect((await fetch(`${ON}/klipperommet/sjekk?lagring=${'d'.repeat(40)}`)).status).toBe(403);
  const versions = await fetch(`${ON}/klipperommet/versjoner?side=kurset`);
  expect(versions.status).toBe(403);
  expect((await versions.json()).melding).toBe('Dette er en prøve på denne maskinen: tidligere versjoner hentes bare på filmlabung.no.');
  for (const asked of ['side=katalog', 'side=kurset&etter=%3Cscript%3E']) expect((await fetch(`${ON}/klipperommet/versjoner?${asked}`)).status, asked).toBe(400);
});

test('Klipperommet is in no list of pages for search engines', () => {
  for (const file of readdirSync(dist).filter(f => /^sitemap.*\.xml$/.test(f))) expect(readFileSync(`${dist}/${file}`, 'utf8'), file).not.toContain('klipperommet');
});

for (const { side, draft, hidden } of PAGES) test(`${side}: a draft drawn on request is its hidden page`, async ({ browser, request }) => {
  test.setTimeout(90_000);   // the catalogue page has some 3,000 elements to compare, twice
  const drawn = await draw(side, readFileSync(draft, 'utf8'));
  expect(drawn.status).toBe(200);
  const html = await drawn.text(), built = readFileSync(`${dist}${hidden}index.html`, 'utf8');

  // The same page, word for word, with photos, its own address, the packing of its styles and the words' fields aside
  expect(head(photosAside(html))).toBe(head(photosAside(built)));

  // The styles, checked in the browser instead: every element looks the same, at phone and PC width. Scripts, photos and films are
  // off, as they are compared above and below: the parts' scripts change their parts as they run (a countdown, a ticker), an original
  // photo's shape differs from its smaller copies' by a fraction of a pixel, and a film's frame takes its size once the film is fetched.
  const [onRequest, saved] = await Promise.all([still(browser, readFileSync(draft)), still(browser)]);
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await Promise.all([onRequest.setViewportSize(viewport), saved.setViewportSize(viewport)]);
    await Promise.all([opened(onRequest, `${ON}/klipperommet/${side}/`), opened(saved, `${ON}${hidden}`)]);
    const [a, b] = await Promise.all([steady(onRequest), steady(saved)]);
    expect(a.length, `elements at ${viewport.width} px`).toBe(b.length);
    const i = a.findIndex((x, n) => x !== b[n]);
    expect(i < 0 ? '' : await whatDiffers(onRequest, saved, i), `at ${viewport.width} px`).toBe('');
  }
  await Promise.all([onRequest.close(), saved.close()]);

  // Every photo on it is the original file
  for (const url of new Set([...html.matchAll(ORIGINAL)].map(([url]) => url.replaceAll('&amp;', '&')))) {
    const photo = await request.get(`${ON}${url}`), file = new URL(url, ON).searchParams.get('href')!;
    expect(photo.status(), url).toBe(200);
    expect((await photo.body()).equals(readFileSync(`${dist}${file}`)), `${file} as it is`).toBe(true);
  }
});

test('a changed draft is what is drawn', async () => {
  const course = JSON.parse(readFileSync('src/data/kurs.json', 'utf8'));
  course.course.name = 'Klipperommet prøver';
  expect(await (await draw('kurset', JSON.stringify(course))).text()).toContain('<title>Klipperommet prøver | FilmLab Ung</title>');
});

// What its script starts from is handed over too, and no unfinished draft may stop the build
test('kalender: a draft not finished is drawn all the same; the footer shows its hours', async () => {
  const kal = JSON.parse(readFileSync('checks/ovingssider/aktiviteter.json', 'utf8'));
  for (const one of [{}, { title: 'Uten dato' }, { start: '2099-01-02' }, { start: '2099-01-02', end: '', title: ' ' }, { start: '2099-01-02', title: 'Fest', image: '/src/assets/kalender/finnes-ikke.jpg' }]) {
    const drawn = await draw('kalender', JSON.stringify({ ...kal, events: [...kal.events, one], closed: [{}, ...kal.closed] }));
    expect(drawn.status, JSON.stringify(one)).toBe(200);
    const html = await drawn.text();
    expect(html).not.toMatch(/undefined|NaN/);
    expect(html.match(/<li><a><span/g), JSON.stringify(one)).toHaveLength(one.start ? 3 : 2);
  }
  const html = await (await draw('kalender', JSON.stringify({ ...kal, studio: { days: ['mandag', 'fredag', 'onsdag'], from: 10, to: 12 } }))).text();
  expect(html).toContain('hver mandag, onsdag og fredag 10–12.');
  expect(html).toMatch(/<span data-felt="\/studio\.days"[^>]*>Åpent studio: man, ons og fre 10–12<\/span>/);
  for (const empty of ['{}', '{"studio":{}}']) expect((await draw('kalender', empty)).status, empty).toBe(200);
  // On the room's other pages the hours lead to Kalender; on the site they say nothing of it
  expect(await (await draw('om-oss', readFileSync('src/data/om-oss.json', 'utf8'))).text()).toMatch(/<span data-side="kalender"[^>]*>Åpent studio: /);
  expect(readFileSync(`${dist}/kalender/index.html`, 'utf8')).not.toMatch(/data-felt|data-side|data-utkast/);
});

test('forsiden: a draft not finished is drawn all the same, or says what is missing', async () => {
  const hjem = JSON.parse(readFileSync('checks/ovingssider/hjem.json', 'utf8')), film = hjem.films[0];
  for (const one of [{ ...film, title: '', text: '' }, { slug: film.slug }, { ...film, year: null, director: '' }]) {
    const drawn = await draw('forsiden', JSON.stringify({ ...hjem, films: [one], steps: hjem.steps.map((s: object) => ({ ...s, name: '', alt: '' })) }));
    expect(drawn.status, JSON.stringify(one)).toBe(200);
    const html = await drawn.text();
    expect(html).not.toMatch(/undefined|NaN|>null/);
    expect(html, 'an empty heading would stop the draft at the accessibility check').not.toMatch(/<h3[^>]*>\s*<\/h3>/);
  }
  const lacking = await (await draw('forsiden', JSON.stringify({ ...hjem, poster: {}, steps: [{ name: 'Først', image: '/src/assets/finnes-ikke.jpg' }] }))).text();
  expect(lacking).toContain('bildet på plakaten mangler');
  expect(lacking).toContain('bildet til steg 1 mangler');
  expect((await draw('forsiden', '{}')).status).toBe(200);
});

// The contact details stand in the footer of every page, which is drawn from the draft there
test('kontakt: the footer drawn from a draft is the one on every page, each word saying its field; one not finished is drawn all the same', async ({ page }) => {
  const saved = readFileSync('src/data/site.json', 'utf8'), drawn = await draw('kontakt', saved);
  expect(drawn.status).toBe(200);
  const foot = (html: string) => page.setContent(html, { waitUntil: 'commit' }).then(() => page.locator('body > footer').evaluate(f => ({ words: f.textContent,
    links: [...f.querySelectorAll('a')].map(a => a.getAttribute('href')), felt: [...f.querySelectorAll<HTMLElement>('[data-felt]')].map(el => el.dataset.felt) })));
  const here = await foot(await drawn.text()), social = JSON.parse(saved).social.map((_: object, i: number) => `/social.${i}.text`);
  expect(here.felt).toEqual([...social, '/place.name', '/place.address', '/phone', '/email', '/about']);
  expect(await foot(readFileSync(`${dist}/index.html`, 'utf8'))).toEqual({ ...here, felt: [] });
  expect((await foot(await (await draw('om-oss', readFileSync('src/data/om-oss.json', 'utf8'))).text())).felt, 'another page has none of them').toEqual([]);

  // The ages, written once
  const html = await (await draw('kontakt', JSON.stringify({ ...JSON.parse(saved), age: { from: 15, to: 25 } }))).text();
  expect(html).toContain('>15–25 år</p>');
  expect(html.match(/mellom 15 og 25 år/g)!.length).toBeGreaterThan(1);
  for (const one of ['{}', '{"age":{},"place":{},"social":[{}]}', '{"age":{"from":15},"social":[{"text":"Ny"}]}']) {
    const got = await draw('kontakt', one);
    expect(got.status, one).toBe(200);
    expect(await got.text()).not.toMatch(/undefined|NaN|>null/);
  }
});

test('the drawing address takes only a draft', async () => {
  expect((await fetch(`${ON}/klipperommet/kurset/`)).status).toBe(405);
  expect((await draw('kurset', 'ikke en kladd')).status).toBe(400);
  expect((await draw('noe-annet', '{}')).status).toBe(404);
});

// A page in a browser with scripts, photos and films off. draft: open the address by sending it the draft, as the editor will
async function still(browser: Browser, draft?: Buffer) {
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  await page.route('**/*', route => ['image', 'media'].includes(route.request().resourceType()) ? route.abort()
    : draft && route.request().isNavigationRequest() ? route.continue({ method: 'POST', headers: { ...route.request().headers(), ...json }, postData: draft })
    : route.continue());
  return page;
}
// A page opened with every part drawn, every answer open and every font in. A part far below the screen is drawn, and fetches its
// fonts, only when the browser gets to it (Section.astro), and what is folded away is worked out only when it opens; both vary.
async function opened(page: Page, url: string) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    for (const part of document.querySelectorAll<HTMLElement>('.s')) part.style.contentVisibility = 'visible';
    for (const folded of document.querySelectorAll('details')) folded.open = true;
    document.querySelector('[aria-current="page"]')?.removeAttribute('aria-current');   // its own address, as above
    return document.body.offsetHeight;   // laid out now, so the fonts it needs are asked for before the wait below
  });
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
}
// What each element on the page looks like, as one short fingerprint per element: every style the browser worked out for it, and
// where it lies and how big it is. Sizes and spacing are read off the box itself: Chrome reports some of them in the styles as
// worked out at one moment and as written at another. Left out: two empty variables that Astro's CSS tool adds to the page drawn
// on request, for older browsers.
const looks = (page: Page) => page.evaluate(() => [...document.querySelectorAll('body, body *')].map(el => {
  const style = getComputedStyle(el), box = el.getBoundingClientRect();
  const fromBox = /^(width|height|inline-size|block-size|margin|padding|top|right|bottom|left|inset|transform-origin|perspective-origin|grid-template-(rows|columns))\b|^--lightningcss-/;
  let hash = 2166136261;
  for (const c of [...[...style].filter(n => !fromBox.test(n)).map(n => `${n}:${style.getPropertyValue(n)}`).sort(), box.x, box.y, box.width, box.height].join(';')) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return `${el.tagName}:${hash >>> 0}`;
}));
// The same, once nothing on the page changes any more (the last fonts arriving, photos and films turned away)
async function steady(page: Page) {
  let last: string[] = [];
  await expect.poll(async () => { const now = await looks(page), same = now.join() === last.join(); last = now; return same; }, { intervals: [200], timeout: 30_000 }).toBe(true);
  return last;
}
// For the message when they differ: the element, and its styles that are not the same
async function whatDiffers(a: Page, b: Page, i: number) {
  const styles = (page: Page) => page.evaluate(i => {
    const el = document.querySelectorAll('body, body *')[i], style = getComputedStyle(el), { x, y, width, height } = el.getBoundingClientRect();
    return { el: `${el.tagName.toLowerCase()}.${el.className}`, all: [`box: ${[x, y, width, height].join(' ')}`, ...[...style].filter(n => !n.startsWith('--lightningcss-')).map(n => `${n}: ${style.getPropertyValue(n)}`)] };
  }, i);
  const [x, y] = await Promise.all([styles(a), styles(b)]);
  return `${x.el}: on request ${x.all.filter(s => !y.all.includes(s)).slice(0, 5).join('; ')}; saved ${y.all.filter(s => !x.all.includes(s)).slice(0, 5).join('; ')}`;
}

// Om oss's draft may be saved before it is finished (src/lib/lagring.ts), and its hidden page is drawn by the same file when the site is
// built: whatever isn't filled in yet, the drawing must go through, or the build would stop for everyone
test('om-oss: a draft with nothing filled in is drawn all the same, or says what is missing', async () => {
  const om = JSON.parse(readFileSync('checks/ovingssider/om-oss.json', 'utf8'));
  for (const person of [{}, { name: 'Solo' }, { name: ' ', photo: '' }, { ...om.team[0], face: {} }, { ...om.team[0], face: { x: 50 }, lit: '' }, { photo: '/src/assets/team/finnes-ikke.jpg' }]) {
    const drawn = await draw('om-oss', JSON.stringify({ team: [...om.team, person], board: [{}], photo: om.photo }));
    expect(drawn.status, JSON.stringify(person)).toBe(200);
    const html = await drawn.text();
    expect(html.match(/<article class="person"/g), JSON.stringify(person)).toHaveLength(3);
    expect(html).not.toMatch(/undefined|NaN/);
    expect(html, 'an empty heading would stop the draft at the accessibility check').not.toMatch(/<h3[^>]*>\s*<\/h3>/);
  }
  const lacking = await draw('om-oss', JSON.stringify({ team: [], board: [], photo: {} }));
  expect(await lacking.text()).toContain('bildet bak Oppdrag og Visjon mangler');
});

// The supporters' logos (README, "Støttespillere in the room"): drawn by themselves, as they stand at the foot of Hjem and Om oss
test('stotte: the logos drawn from a draft are the ones on Hjem and Om oss, each saying its field; one not finished is drawn all the same', async ({ page }) => {
  const saved = readFileSync('src/data/stotte.json', 'utf8'), drawn = await draw('stotte', saved);
  expect(drawn.status).toBe(200);
  // Each logo: where it leads, its words, its size and how it is shown; and the field it comes from
  const logos = (html: string) => page.setContent(html, { waitUntil: 'commit' }).then(() => page.locator('.band ul a').evaluateAll(as => as.map(a => {
    const img = a.querySelector('img')!;
    return { href: a.getAttribute('href'), style: a.getAttribute('style'), alt: img.alt, size: [img.getAttribute('width'), img.getAttribute('height')], look: img.className, felt: (a as HTMLElement).dataset.felt };
  })));
  const here = await logos(await drawn.text());
  expect(here.map(l => l.felt)).toEqual(JSON.parse(saved).supporters.map((_: object, i: number) => `/supporters.${i}.logo`));
  for (const at of ['index.html', 'om-oss/index.html']) expect(await logos(readFileSync(`${dist}/${at}`, 'utf8')), at).toEqual(here.map(l => ({ ...l, felt: undefined })));
  // Om oss in the room: the band leads to the page that has it
  const about = await (await draw('om-oss', readFileSync('src/data/om-oss.json', 'utf8'))).text();
  expect(about).toMatch(/<section class="band"[^>]* data-side="stotte"/);
  expect(about).not.toContain('data-felt="/supporters');

  for (const one of [{}, { name: 'Ny' }, { name: ' ', logo: '', url: '' }, { name: 'Ny', logo: '/src/assets/stotte/finnes-ikke.png', size: 80 }]) {
    const html = await (await draw('stotte', JSON.stringify({ supporters: [one] }))).text();
    expect(html, JSON.stringify(one)).toContain(one.name === 'Ny' ? 'Logoen til Ny mangler' : 'Logoen mangler');
    expect(html).not.toMatch(/undefined|NaN/);
  }
  expect(await (await draw('stotte', '{"supporters":[]}')).text()).toContain('Logoene står nederst på forsiden');
});
