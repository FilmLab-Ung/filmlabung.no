// Run with: npm test
// Klipperommet's door (tilgang.ts): only a token Access signed for us, in date, for an editor on our list, lets anyone in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { who, editors, type Door } from './tilgang.ts';

const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
const make = () => crypto.subtle.generateKey({ ...RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']);
const [access, stranger] = await Promise.all([make(), make()]);
const NOW = Date.parse('2026-12-03T12:00:00Z'), s = NOW / 1000;

// Each test its own team, so Access's keys kept by the door from one test are never used in another
let teams = 0;
function setup() {
  const team = `filmlabung${++teams}`, asked: string[] = [];
  const door: Door = { team, aud: 'aud-tag', editors: 'Bilge <Bilge.Test@example.com>, Christopher <christopher@example.com>' };
  const fetcher = async (url: string) => {
    asked.push(url);
    const jwk = await crypto.subtle.exportKey('jwk', access.publicKey);
    return Response.json({ keys: [{ ...jwk, kid: 'nokkel-1', alg: 'RS256' }] });
  };
  const claims = { aud: ['aud-tag'], iss: `https://${team}.cloudflareaccess.com`, email: 'bilge.test@example.com', exp: s + 3600, iat: s, nbf: s };
  return { team, door, asked, claims, at: (token: string | null, now = NOW) => who(token, door, now, fetcher) };
}
const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
async function token(claims: object, { key = access.privateKey, head = { alg: 'RS256', kid: 'nokkel-1', typ: 'JWT' } } = {}) {
  const unsigned = `${part(head)}.${part(claims)}`;
  return `${unsigned}.${Buffer.from(await crypto.subtle.sign(RSA, key, new TextEncoder().encode(unsigned))).toString('base64url')}`;
}

test('the editors are read as e-mail programs write them, the address in any letters', () => {
  assert.deepEqual([...editors(' Bilge <Bilge.Test@example.com>,Christopher Ånd <c@example.no> ')], [['bilge.test@example.com', 'Bilge'], ['c@example.no', 'Christopher Ånd']]);
  assert.equal(editors('').size, 0);
  assert.equal(editors(undefined).size, 0);
});

test("Access's token for an editor on the list lets her in, by her name; its keys are fetched once", async () => {
  const { at, claims, asked, team } = setup();
  assert.equal(await at(await token(claims)), 'Bilge');
  assert.equal(await at(await token({ ...claims, aud: 'aud-tag' })), 'Bilge');   // one audience may also be written alone
  assert.equal(await at(await token({ ...claims, email: 'christopher@example.com' })), 'Christopher');
  assert.deepEqual(asked, [`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`]);
});

test('no token, or something that is no token: no way in', async () => {
  const { at, asked } = setup();
  for (const t of [null, '', 'abc', 'a.b', 'a.b.c', 'a.b.c.d', '...']) assert.equal(await at(t), null, String(t));
  assert.deepEqual(asked, [], 'and nothing is fetched for it');
});

test('a token not signed by Access: no way in', async () => {
  const { at, claims } = setup();
  assert.equal(await at(await token(claims, { key: stranger.privateKey })), null, 'signed with another key');
  const good = await token(claims), [h, , sig] = good.split('.');
  assert.equal(await at(`${h}.${part({ ...claims, email: 'christopher@example.com' })}.${sig}`), null, 'its words changed after signing');
  assert.equal(await at(`${part({ alg: 'none', kid: 'nokkel-1' })}.${part(claims)}.`), null, 'unsigned ("none")');
  assert.equal(await at(`${part({ alg: 'none', kid: 'nokkel-1' })}.${part(claims)}.${sig}`), null, 'said to be unsigned, with a signature');
  assert.equal(await at(await token(claims, { head: { alg: 'RS256', kid: 'ukjent', typ: 'JWT' } })), null, 'a key Access does not have');
});

test('a token for another application, from another team, or out of date: no way in', async () => {
  const { at, claims } = setup();
  assert.equal(await at(await token({ ...claims, aud: ['another-app'] })), null, 'another application');
  assert.equal(await at(await token({ ...claims, iss: 'https://someone.cloudflareaccess.com' })), null, 'another team');
  assert.equal(await at(await token({ ...claims, exp: s - 1 })), null, 'expired');
  assert.equal(await at(await token({ ...claims, exp: undefined })), null, 'with no end');
  assert.equal(await at(await token({ ...claims, nbf: s + 600 })), null, 'not yet valid');
});

test('an address not on our list, or no address: no way in, even with a good token', async () => {
  const { at, claims } = setup();
  assert.equal(await at(await token({ ...claims, email: 'someone@example.com' })), null);
  assert.equal(await at(await token({ ...claims, email: undefined })), null);
});

test('without all its settings, the door stays shut', async () => {
  const { door, claims } = setup(), good = await token(claims);
  const fetcher = async () => Response.json({ keys: [{ ...await crypto.subtle.exportKey('jwk', access.publicKey), kid: 'nokkel-1' }] });
  for (const missing of ['team', 'aud', 'editors'] as const) assert.equal(await who(good, { ...door, [missing]: '' }, NOW, fetcher), null, missing);
  assert.equal(await who(good, { ...door, team: 'evil.example.com/x' }, NOW, fetcher), null, 'a team that is not a name');
});

test("Access's keys out of reach: the door stays shut", async () => {
  const { door, claims } = setup(), good = await token(claims);
  assert.equal(await who(good, door, NOW, async () => new Response(null, { status: 500 })), null);
  assert.equal(await who(good, door, NOW, async () => { throw new Error('offline'); }), null);
});

test("Access's new keys are fetched for a key not seen yet, but at most once a minute", async () => {
  const { at, claims, asked } = setup();
  const unknown = await token(claims, { head: { alg: 'RS256', kid: 'ny', typ: 'JWT' } });
  await at(unknown);
  await at(unknown);
  await at(unknown, NOW + 30_000);
  assert.equal(asked.length, 1, 'fetched once');
  await at(unknown, NOW + 61_000);
  assert.equal(asked.length, 2, 'and again after a minute');
});
