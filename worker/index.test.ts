// Run with: npm test
// The server code itself, handed a sign-up as a browser sends it, with the page's hidden fields changed the way anyone who
// knows how can change them, or far bigger than ours (outside review, 2026-12-06). Cloudflare's parts are stood in for: e-mail
// (kept here, not sent), the limit per visitor (always allowed) and the films' cache (read when the code loads, not used here).
// The rules themselves are tested in src/lib/pamelding.test.ts; this holds the server to the course form and the size limit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signupCourse } from '../src/lib/kurs.ts';

Object.assign(globalThis, { caches: { default: null } });
const { default: worker } = await import('./index.ts');

const mail: { subject: string; text: string }[] = [];
const env = { EPOST: { send: async (m: (typeof mail)[number]) => { mail.push(m); } }, GRENSE: { limit: async () => ({ success: true }) } };
const ola = (fields: Record<string, string> = {}) => new URLSearchParams({ fornavn: 'Ola', etternavn: 'Nordmann', dag: '27', mnd: '3',
  aar: '2000', adresse: 'Storgata 1, 4836 Arendal', tlf: '900 00 000', epost: 'ola@eksempel.no', regler: 'ja', bilder: 'Ja', ...fields }).toString();
const send = (body: BodyInit, headers: Record<string, string> = {}) => worker.fetch(new Request('https://filmlabung.no/skjema/pamelding', {
  method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers }, duplex: 'half',
} as RequestInit), env as never, { waitUntil() {} });
const signUp = (fields: Record<string, string>) => send(ola(fields));
const SENT = 'https://filmlabung.no/kurs/pamelding/takk/', FAILED = 'https://filmlabung.no/kurs/pamelding/ikke-sendt/';

// The course form may say anything when this runs (published or not, open, full or closed): the e-mail must say the same
test('a sign-up is for the course in the course form, whatever the page sends', async () => {
  const sent = await signUp({ kurs: 'Gratis iPhone til alle', liste: signupCourse.waiting ? 'nei' : 'venteliste' });
  assert.equal(sent.headers.get('Location'), SENT);
  const { subject, text } = mail.at(-1)!;
  assert.ok(subject.endsWith(`${signupCourse.waiting ? 'Venteliste' : 'Påmelding'}: ${signupCourse.name}: Ola Nordmann`), subject);
  assert.doesNotMatch(subject + text, /iPhone/);
  // No TEST mark sent: while the course can't be joined, the e-mail says so anyway
  assert.equal(subject.startsWith('OBS, kurset er ikke åpent – '), !signupCourse.open, subject);
});

// A browser always states a form's size; a script needn't, or can state a wrong one. Only the size stated was once checked.
test('a form far bigger than ours is turned away, whatever size it says it is, and nothing is sent', async () => {
  const big = ola({ x: 'a'.repeat(30_000) }), before = mail.length;
  assert.equal((await send(new Blob([big]).stream())).headers.get('Location'), FAILED);      // no size stated
  assert.equal((await send(big, { 'Content-Length': '500' })).headers.get('Location'), FAILED);   // a wrong size stated
  assert.equal(mail.length, before);
  assert.equal((await send(ola({ x: 'a'.repeat(15_000) }))).headers.get('Location'), SENT);   // under 20 kB: sent
});

// The nightly run (README, "When a course is over"), with a course that ended yesterday: the server code reads the files from GitHub
// with Klipperommet's key and saves the switch and the course's place among the events as one commit, named for the notice. GitHub
// is played (as in src/lib/github.test.ts), with what the code asks for; the rules are tested in src/lib/kursslutt.test.ts.
test('each night, a course that ended yesterday: /kurs/ switched to the page between courses, through GitHub', async () => {
  const { generateKeyPairSync } = await import('node:crypto'), { readFileSync } = await import('node:fs'), { today } = await import('../src/lib/kursslutt.ts');
  const key = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } }).privateKey;
  const [y, m, d] = today(new Date()).split('-').map(Number), yesterday = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  const course = JSON.parse(readFileSync('checks/ovingssider/kurs.json', 'utf8'));
  course.course = { ...course.course, start: yesterday, end: '' };
  const files: Record<string, object> = { 'src/data/kurssiden.json': { show: 'course' }, 'src/data/kurs.json': course,
    'src/data/mellom-kursene.json': JSON.parse(readFileSync('checks/ovingssider/mellom-kursene.json', 'utf8')),
    'src/data/aktiviteter.json': { studio: { days: ['tirsdag'], from: 14, to: 18 }, events: [] } };
  const REPO = 'https://api.github.com/repos/FilmLab-Ung/filmlabung.no', asked: { what: string; body: Record<string, unknown> }[] = [];
  const sha = (file: string) => file.length.toString(16).padStart(40, '0');
  const answers: Record<string, (url: string) => Response> = {
    [`GET ${REPO}/installation`]: () => Response.json({ id: 7 }),
    'POST https://api.github.com/app/installations/7/access_tokens': () => Response.json({ token: 'ghs_nokkel', expires_at: new Date(Date.now() + 3600_000).toISOString() }),
    [`GET ${REPO}/branches/main`]: () => Response.json({ commit: { sha: 'h'.repeat(40), commit: { tree: { sha: 't'.repeat(40) } } } }),
    [`POST ${REPO}/git/trees`]: () => Response.json({ sha: 'n'.repeat(40) }),
    [`POST ${REPO}/git/commits`]: () => Response.json({ sha: 'm'.repeat(40) }),
    [`PATCH ${REPO}/git/refs/heads/main`]: () => Response.json({}),
  };
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const what = `${init.method ?? 'GET'} ${url}`, file = url.match(/\/contents\/(.+)\?ref=/)?.[1];
    asked.push({ what, body: init.body ? JSON.parse(String(init.body)) : {} });
    if (file) return Response.json({ content: Buffer.from(`${JSON.stringify(files[file], null, 2)}\n`).toString('base64'), sha: sha(file) });
    return answers[what]?.(url) ?? new Response(null, { status: 404 });
  }) as typeof fetch;
  try {
    await worker.scheduled({}, { ...env, GITHUB_APP: 'Iv23litest', GITHUB_NOKKEL: key } as never);
  } finally { globalThis.fetch = real; }
  const tree = asked.find(a => a.what === `POST ${REPO}/git/trees`)!.body.tree as { path: string; content: string }[];
  const made = asked.find(a => a.what === `POST ${REPO}/git/commits`)!.body;
  assert.deepEqual(tree.map(t => t.path), ['src/data/kurssiden.json', 'src/data/aktiviteter.json']);
  assert.deepEqual(JSON.parse(tree[0].content), { show: 'between' });
  assert.deepEqual(JSON.parse(tree[1].content).events.map((e: { title: string; start: string }) => [e.title, e.start]), [['Vinterkurs 2027', yesterday]]);
  assert.match(String(made.message), /^Update src\/data\/kurssiden\.json \(via the nightly check\)\n\nKurset «Vinterkurs 2027» \(.+\) er over\./);
  assert.deepEqual(made.author, { name: 'FilmLab Ung nettside', email: 'klipperommet@nettside.filmlabung.no' });
});

test('each night, without the key (the copy on the Mac): nothing is saved, and the run is marked failed', async () => {
  await assert.rejects(worker.scheduled({}, env as never), /no GitHub App/);
});

// The notice goes to post@, and to whoever looks after the code, by an address that is only ever a secret on Cloudflare. Both are
// tried, and GitHub is told if one fails.
test('the notice goes to post@ and to whoever looks after the code, if that is set', async () => {
  const report = { kind: 'annet', form: 'Om oss', who: 'Bilge', when: '2026-11-24T15:52:00+01:00', pages: [], picture: '', aside: true, run: 'https://github.com/FilmLab-Ung/filmlabung.no/actions/runs/1', to: 'noen@example.com' };
  const told = async (extra: object) => {
    const got: string[][] = [], box = (name: string) => ({ send: async (m: { to: string; subject: string }) => { got.push([name, m.to, m.subject]); } });
    const answer = await worker.fetch(new Request('https://filmlabung.no/varsel', { method: 'POST', headers: { Authorization: 'Bearer nokkel' }, body: JSON.stringify(report) }),
      { ...env, EPOST: box('EPOST'), VARSEL: box('VARSEL'), VARSEL_NOKKEL: 'nokkel', ...extra } as never, { waitUntil() {} });
    return { status: answer.status, got };
  };
  // Node has no timingSafeEqual on crypto.subtle, which is Cloudflare's own
  Object.assign(crypto.subtle, { timingSafeEqual: (a: Uint8Array, b: Uint8Array) => Buffer.compare(a, b) === 0 });
  const subject = 'Endringen i «Om oss» er ikke publisert';
  assert.deepEqual(await told({}), { status: 204, got: [['EPOST', 'post@filmlabung.no', subject]] });
  assert.deepEqual(await told({ VARSEL_TIL: 'kode@example.com\n' }), { status: 204, got: [['EPOST', 'post@filmlabung.no', subject], ['VARSEL', 'kode@example.com', subject]] });
  const refused = { send: async () => { throw Object.assign(new Error(), { code: 'E_RECIPIENT_NOT_ALLOWED' }); } };
  assert.deepEqual(await told({ VARSEL_TIL: 'kode@example.com', VARSEL: refused }), { status: 502, got: [['EPOST', 'post@filmlabung.no', subject]] });
});
