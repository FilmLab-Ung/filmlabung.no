// Run with: npm test
// Klipperommet's key (github.ts), against a stand-in for GitHub: how it signs in as the app, and what it reads, saves and asks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { read, save, names, upload, checked, type App, type Fetch } from './github.ts';

// The private key in the file GitHub gives (RSA's own format, PKCS #1), as it is pasted into Cloudflare
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const NOW = Date.parse('2026-12-03T12:00:00Z');
const REPO = 'https://api.github.com/repos/FilmLab-Ung/filmlabung.no';

// GitHub, played by a list of answers to what is asked: [method and address, answer]. Each app its own Client ID, so the key the
// code keeps from one test is never used in another.
let apps = 0;
function github(answers: Record<string, (body: Record<string, unknown>) => Response>) {
  const app: App = { id: `Iv23li${++apps}`, key: privateKey }, asked: { what: string; auth: string; body: Record<string, unknown> }[] = [];
  const fetcher: Fetch = async (url, init = {}) => {
    const what = `${init.method ?? 'GET'} ${url}`, headers = init.headers as Record<string, string>;
    const body = init.body ? JSON.parse(String(init.body)) : {};
    asked.push({ what, auth: headers.Authorization, body });
    assert.ok(headers['User-Agent'], 'GitHub turns away a request without a User-Agent');
    const answer = answers[what] ?? SIGN_IN[what.replace(/installations\/\d+/, 'installations/7')];
    return answer ? answer(body) : new Response(null, { status: 404 });
  };
  return { app, asked, fetcher };
}
const SIGN_IN: Record<string, () => Response> = {
  [`GET ${REPO}/installation`]: () => Response.json({ id: 7 }),
  'POST https://api.github.com/app/installations/7/access_tokens': () => Response.json({ token: 'ghs_nokkel', expires_at: new Date(NOW + 3600_000).toISOString() }),
};
const base64 = (text: string) => Buffer.from(text).toString('base64').replace(/(.{60})/g, '$1\n');   // GitHub breaks its lines

test('signs in as the app with a token of its own, signed with its key, at most ten minutes long', async () => {
  const { app, asked, fetcher } = github({ [`GET ${REPO}/contents/src/data/kurs.json?ref=main`]: () => Response.json({ content: base64('{}'), sha: 'a'.repeat(40) }) });
  await read(app, 'src/data/kurs.json', fetcher, NOW);
  const jwt = asked[0].auth.replace('Bearer ', ''), [head, claims, signature] = jwt.split('.');
  const c = JSON.parse(Buffer.from(claims, 'base64url').toString());
  assert.deepEqual(JSON.parse(Buffer.from(head, 'base64url').toString()), { alg: 'RS256', typ: 'JWT' });
  assert.equal(c.iss, app.id);
  assert.ok(c.iat <= NOW / 1000 && c.exp - c.iat <= 600, 'ten minutes at most');
  assert.ok(createVerify('RSA-SHA256').update(`${head}.${claims}`).verify(publicKey, Buffer.from(signature, 'base64url')), "signed with the app's key");
  // The key to the repository: this repository only, with only what Klipperommet does
  assert.deepEqual(asked[1].body, { repositories: ['filmlabung.no'], permissions: { contents: 'write', checks: 'read' } });
  assert.equal(asked[2].auth, 'Bearer ghs_nokkel');
});

test("the key to the repository is kept while it lasts, and a new one is asked for before it ends", async () => {
  const { app, asked, fetcher } = github({ [`GET ${REPO}/contents/src/data/kurs.json?ref=main`]: () => Response.json({ content: base64('{}'), sha: 'a'.repeat(40) }) });
  await read(app, 'src/data/kurs.json', fetcher, NOW);
  await read(app, 'src/data/kurs.json', fetcher, NOW + 50 * 60_000);
  assert.equal(asked.filter(a => a.what.endsWith('/access_tokens')).length, 1, 'kept for 50 minutes');
  await read(app, 'src/data/kurs.json', fetcher, NOW + 56 * 60_000);
  assert.equal(asked.filter(a => a.what.endsWith('/access_tokens')).length, 2, 'a new one five minutes before the hour');
});

test('reads a content file as saved on main, letters and all, with its version', async () => {
  const text = '{\n  "name": "Vinterkurs på Kulturkammeret – æøå 🎬"\n}\n';
  const { app, fetcher } = github({ [`GET ${REPO}/contents/src/data/kurs.json?ref=main`]: () => Response.json({ content: base64(text), sha: 'b'.repeat(40) }) });
  assert.deepEqual(await read(app, 'src/data/kurs.json', fetcher, NOW), { text, version: 'b'.repeat(40) });
});

test('saves on main as one commit, named for the notice, signed with her name, in place of the version the draft began from', async () => {
  const text = '{\n  "name": "Sommerkurs – æøå"\n}\n';
  const { app, asked, fetcher } = github({ [`PUT ${REPO}/contents/src/data/kurs.json`]: () => Response.json({ content: { sha: 'c'.repeat(40) }, commit: { sha: 'd'.repeat(40) } }) });
  const saved = await save(app, { file: 'src/data/kurs.json', text, base: 'b'.repeat(40), name: 'Bilge' }, fetcher, NOW);
  assert.deepEqual(saved, { version: 'c'.repeat(40), commit: 'd'.repeat(40) });
  const { body } = asked.at(-1)!;
  assert.equal(Buffer.from(String(body.content), 'base64').toString(), text);
  assert.equal(String(body.message).split('\n')[0], 'Update src/data/kurs.json (via Klipperommet)');
  assert.deepEqual([body.sha, body.branch, body.author], ['b'.repeat(40), 'main', { name: 'Bilge', email: 'klipperommet@nettside.filmlabung.no' }]);
});

test('saved elsewhere since: GitHub refuses, and nothing is overwritten', async () => {
  const { app, fetcher } = github({ [`PUT ${REPO}/contents/src/data/kurs.json`]: () => Response.json({ message: 'does not match' }, { status: 409 }) });
  assert.equal(await save(app, { file: 'src/data/kurs.json', text: '{}\n', base: 'b'.repeat(40), name: 'Bilge' }, fetcher, NOW), 'utdatert');
});

test('anything else GitHub refuses is said, never taken for a save', async () => {
  const { app, fetcher } = github({ [`PUT ${REPO}/contents/src/data/kurs.json`]: () => new Response(null, { status: 422 }) });
  await assert.rejects(save(app, { file: 'src/data/kurs.json', text: '{}\n', base: 'b'.repeat(40), name: 'Bilge' }, fetcher, NOW), /could not be saved \(422\)/);
  const notInstalled = github({ [`GET ${REPO}/installation`]: () => new Response(null, { status: 404 }) });
  await assert.rejects(read(notInstalled.app, 'src/data/kurs.json', notInstalled.fetcher, NOW), /not installed/);
  await assert.rejects(read({ id: 'x' }, 'src/data/kurs.json', notInstalled.fetcher, NOW), /no GitHub App/);
});

test("a folder's names on main; none when it isn't there yet", async () => {
  const { app, fetcher } = github({ [`GET ${REPO}/contents/src/assets/kursside?ref=main`]: () => Response.json([{ name: 'jente_kamera.jpg', type: 'file' }, { name: 'eldre', type: 'dir' }]) });
  assert.deepEqual(await names(app, 'src/assets/kursside', fetcher, NOW), ['jente_kamera.jpg', 'eldre']);
  assert.deepEqual(await names(app, 'src/assets/ny', fetcher, NOW), []);
});

test('uploads a photo on main as one commit, named for the notice, signed with her name, never over a file that is there', async () => {
  const content = Buffer.from('foto').toString('base64');
  const { app, asked, fetcher } = github({ [`PUT ${REPO}/contents/src/assets/kursside/premiere.jpg`]: () => Response.json({ content: { sha: 'c'.repeat(40) }, commit: { sha: 'd'.repeat(40) } }) });
  assert.deepEqual(await upload(app, { file: 'src/assets/kursside/premiere.jpg', content, name: 'Bilge' }, fetcher, NOW), { commit: 'd'.repeat(40) });
  const { body } = asked.at(-1)!;
  assert.equal(body.content, content);
  assert.equal(String(body.message).split('\n')[0], 'Create src/assets/kursside/premiere.jpg (via Klipperommet)');
  assert.deepEqual([body.sha, body.branch, body.author], [undefined, 'main', { name: 'Bilge', email: 'klipperommet@nettside.filmlabung.no' }]);
  // The name taken meanwhile: GitHub refuses a new file where one is (422, as no version was sent to replace)
  const taken = github({ [`PUT ${REPO}/contents/src/assets/kursside/premiere.jpg`]: () => Response.json({ message: '"sha" wasn\'t supplied.' }, { status: 422 }) });
  assert.equal(await upload(taken.app, { file: 'src/assets/kursside/premiere.jpg', content, name: 'Bilge' }, taken.fetcher, NOW), 'finnes');
  const down = github({ [`PUT ${REPO}/contents/src/assets/kursside/premiere.jpg`]: () => new Response(null, { status: 500 }) });
  await assert.rejects(upload(down.app, { file: 'src/assets/kursside/premiere.jpg', content, name: 'Bilge' }, down.fetcher, NOW), /could not be uploaded \(500\)/);
});

test('what the checks said about a save', async () => {
  const states: [object | undefined, string][] = [
    [undefined, 'venter'], [{ status: 'queued' }, 'sjekkes'], [{ status: 'in_progress' }, 'sjekkes'],
    [{ status: 'completed', conclusion: 'success' }, 'ferdig'], [{ status: 'completed', conclusion: 'failure' }, 'stoppet'],
    [{ status: 'completed', conclusion: 'timed_out' }, 'stoppet'], [{ status: 'completed', conclusion: 'cancelled' }, 'erstattet'],
  ];
  for (const [run, said] of states) {
    const { app, fetcher } = github({ [`GET ${REPO}/commits/${'d'.repeat(40)}/check-runs?check_name=sjekk`]: () => Response.json({ check_runs: run ? [run] : [] }) });
    assert.equal(await checked(app, 'd'.repeat(40), fetcher, NOW), said, JSON.stringify(run));
  }
});
