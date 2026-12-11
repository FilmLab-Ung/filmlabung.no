// Run with: npm test
// New photos in Klipperommet (opplasting.ts): what the server refuses before anything goes to GitHub, and which photos a save brings along;
// and photos deleted: only one nothing names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { lastOpp, brought, folders, slett, usedIn, MOST } from './opplasting.ts';
import type { Config } from './regler.ts';

const config: Config = parse(readFileSync('.pages.yml', 'utf8'));
const TEAM = 'src/assets/team', COURSE = 'src/assets/kursside', PHOTO = readFileSync('src/assets/kursside/jente_kamera.jpg').toString('base64');
const [A, B] = ['a', 'b'].map(c => c.repeat(40)), KARI = `/${TEAM}/kari-0a1b2c.jpg`;
const text = (...images: string[]) => JSON.stringify({ team: images.map(photo => ({ photo })) });
// GitHub, played: the photos already in each folder
const main = (there: Record<string, string> = {}) => { const asked: string[] = []; return { asked, contents: async (f: string) => { asked.push(f); return new Map(Object.entries(there)); } }; };

test("photos go only where the photo fields of the pages Klipperommet saves upload to", () => {
  assert.deepEqual([...folders(config)].sort(), ['src/assets', 'src/assets/kalender', 'src/assets/kurs', COURSE, 'src/assets/stotte', TEAM]);
});

test('a photo or a logo is handed to GitHub as it was sent; anything but a JPG or a PNG, or one too big, is refused, nothing handed over', async () => {
  const handed: string[] = [], blob = async (c: string) => { handed.push(c); return A; };
  assert.deepEqual(await lastOpp({ innhold: PHOTO }, blob), { status: 200, body: { sha: A } });
  assert.deepEqual(handed, [PHOTO]);
  const png = readFileSync('public/favicon-192.png').toString('base64'), svg = readFileSync('src/assets/stotte/ukm.svg').toString('base64');
  assert.equal((await lastOpp({ innhold: png }, blob)).status, 200);
  for (const innhold of [svg, PHOTO.slice(0, -1), `/9j/${'A'.repeat(MOST)}`, '', undefined, 42, ['/9j/']]) assert.equal((await lastOpp({ innhold }, blob)).status, 400, String(innhold).slice(0, 20));
  assert.equal((await lastOpp(null, blob)).status, 400);
  assert.equal(handed.length, 2);
});

test('a save brings along the photos its page uses: not one she left again, nor one already on main', async () => {
  const { asked, contents } = main({ 'ola-0a1b2c.jpg': B });
  const bilder = [{ image: KARI, sha: A }, { image: `/${TEAM}/ola-0a1b2c.jpg`, sha: B }, { image: `/${TEAM}/angret-0a1b2c.jpg`, sha: A }];
  assert.deepEqual(await brought({ text: text(KARI, `/${TEAM}/ola-0a1b2c.jpg`), bilder }, config, contents), { photos: [{ file: KARI.slice(1), sha: A }] });
  assert.deepEqual(asked, [TEAM], 'the folder asked for once');
  for (const none of [{ text: text() }, { text: text(), bilder: [] }]) assert.deepEqual(await brought(none, config, main().contents), { photos: [] });
});

test('never over another photo, never elsewhere, never under another kind of name', async () => {
  const save = async (bilder: unknown, there = {}) => {
    const answer = await brought({ text: text(KARI), bilder }, config, main(there).contents);
    return 'status' in answer ? answer.status : answer.photos.length;
  };
  assert.equal(await save([{ image: KARI, sha: A }], { 'kari-0a1b2c.jpg': B }), 409);
  for (const image of ['/src/data/kari-0a1b2c.jpg', '/src/assets/film/kari-0a1b2c.jpg', `/${TEAM}/../../data/kari-0a1b2c.jpg`, `/${TEAM}/rawad.jpg`, `/${TEAM}/kari-0a1b2c.svg`, '/src/assets/stotte/logo-0a1b2c.svg', `${TEAM}/kari-0a1b2c.jpg`, `/${TEAM}/Kari-0a1b2c.jpg`]) {
    assert.equal(await save([{ image, sha: A }]), 404, image);
  }
  for (const bilder of ['x', {}, [null], [{ image: KARI }], [{ image: KARI, sha: 'main' }], [{ image: 3, sha: A }], Array(41).fill({ image: KARI, sha: A })]) assert.equal(await save(bilder), 400);
});

const FILES = [
  { file: 'src/data/om-oss.json', text: text(`/${TEAM}/rawad.jpg`) }, { file: 'src/data/utkast/kurs.json', text: text(`/${COURSE}/premiere.jpg`) },
  { file: 'src/data/katalog.json', text: text(`/${COURSE}/jente_kamera.jpg`) }, { file: 'src/data/maler/kort.json', text: text() },
];
test('a photo is in use while a content file names it: a page, a draft, the examples; or while a file can not be read', () => {
  assert.deepEqual(usedIn(`/${TEAM}/rawad.jpg`, FILES, config), ['Om oss']);
  assert.deepEqual(usedIn(`/${COURSE}/premiere.jpg`, FILES, config), ['Kurssiden: kurset (utkastet)']);
  assert.deepEqual(usedIn(`/${COURSE}/jente_kamera.jpg`, FILES, config), ['eksemplene og malene']);
  assert.deepEqual(usedIn(KARI, FILES, config), []);
  assert.deepEqual(usedIn(KARI, [...FILES, { file: 'src/data/site.json', text: null }], config), ['Kontakt og adresse']);
});

test('a photo is deleted only when nothing uses it, and only where the room puts photos', async () => {
  const removed: string[] = [], github = { texts: async () => FILES, contents: async () => new Map([['kari-0a1b2c.jpg', A], ['rawad.jpg', B]]), remove: async (f: string) => { removed.push(f); } };
  const ask = async (image: unknown) => { const { status, body } = await slett({ image }, config, github); return [status, body.melding]; };
  assert.deepEqual(await ask(`/${TEAM}/rawad.jpg`), [409, 'Ikke slettet: rawad.jpg er i bruk: Om oss.']);
  assert.deepEqual(await ask(`/${TEAM}/borte.jpg`), [404, 'borte.jpg er alt slettet.']);
  for (const image of ['/src/data/om-oss.json', '/src/assets/film/intro.jpg', `/${TEAM}/../../data/om-oss.json`, `${TEAM}/kari-0a1b2c.jpg`, '', undefined, 3]) assert.equal((await ask(image))[0], 404, String(image));
  assert.equal((await slett(null, config, github)).status, 404);
  assert.deepEqual(removed, []);
  assert.deepEqual(await ask(KARI), [200, undefined]);
  assert.deepEqual(removed, [KARI.slice(1)]);
});
