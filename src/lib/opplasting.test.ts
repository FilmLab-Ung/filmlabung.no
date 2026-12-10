// Run with: npm test
// A photo uploaded in Klipperommet (opplasting.ts): what the server refuses before anything goes to GitHub, and where and under what
// name a photo goes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { lastOpp, folders, plain, MOST, type Uploader } from './opplasting.ts';
import type { Config } from './regler.ts';

const config: Config = parse(readFileSync('.pages.yml', 'utf8'));
const FOLDER = 'src/assets/kursside', PHOTO = readFileSync('src/assets/kursside/jente_kamera.jpg').toString('base64');

// GitHub, played: the names already in the folder, and what was uploaded
function github(there: string[] = [], refuse = false) {
  const uploaded: { file: string; content: string }[] = [], asked: string[] = [];
  const uploader: Uploader = {
    names: async folder => { asked.push(folder); return there; },
    upload: async (file, content) => { uploaded.push({ file, content }); return refuse ? 'finnes' : { commit: 'd'.repeat(40) }; },
  };
  return { uploaded, asked, uploader };
}

test("photos go only where the photo fields of the pages Klipperommet saves upload to", () => {
  assert.deepEqual([...folders(config)], [FOLDER, 'src/assets', 'src/assets/team']);
});

test('a photo is uploaded under a plain name, in its folder, as it was sent', async () => {
  const { uploaded, asked, uploader } = github();
  const answer = await lastOpp({ mappe: FOLDER, navn: 'Premiere på Kulturkammeret.JPG', innhold: PHOTO }, config, uploader);
  assert.deepEqual(answer, { status: 200, body: { image: '/src/assets/kursside/premiere-pa-kulturkammeret.jpg', commit: 'd'.repeat(40) } });
  assert.deepEqual(asked, [FOLDER]);
  assert.deepEqual(uploaded, [{ file: 'src/assets/kursside/premiere-pa-kulturkammeret.jpg', content: PHOTO }]);
});

test('a name already taken gets a number; a photo is never written over', async () => {
  const { uploaded, uploader } = github(['image.jpg', 'image-2.jpg', 'jente_kamera.jpg']);
  await lastOpp({ mappe: FOLDER, navn: 'image.jpeg', innhold: PHOTO }, config, uploader);
  await lastOpp({ mappe: FOLDER, navn: 'jente_kamera.jpg', innhold: PHOTO }, config, uploader);
  assert.deepEqual(uploaded.map(u => u.file), ['src/assets/kursside/image-3.jpg', 'src/assets/kursside/jente_kamera-2.jpg']);
  // Taken between the two questions to GitHub: refused there, and said so
  assert.deepEqual(await lastOpp({ mappe: FOLDER, navn: 'x.jpg', innhold: PHOTO }, config, github([], true).uploader),
    { status: 409, body: { melding: 'Bildet ble ikke lastet opp. Prøv igjen.' } });
});

test('plain names, as the editing tool makes them: no spaces, no æøå, nothing but letters, numbers, _ and -', () => {
  const names: [string, string][] = [
    ['Ærlig øl på Åsen.heic', 'aerlig-ol-pa-asen'], ['Café Señor (1).png', 'cafe-senor-1'], ['IMG_1234.JPEG', 'img_1234'],
    ['../../src/data/kurs.json', 'src-data-kurs'], ['..\\..\\x.jpg', 'x'], ['', 'bilde'], ['🎬.jpg', 'bilde'], ['a'.repeat(60), 'a'.repeat(40)],
    ['Bilde tatt 4. desember 2026 kl. 12.30.jpg', 'bilde-tatt-4-desember-2026-kl-12-30'],
  ];
  for (const [name, made] of names) assert.equal(plain(name), made, name);
});

test('any other folder: refused, nothing uploaded', async () => {
  for (const mappe of ['src/assets/film', 'src/assets/stotte', 'src/data', 'src/assets/kursside/', 'src/assets/kursside/../../data', 'public', '', undefined, 3]) {
    const { uploaded, uploader } = github();
    assert.equal((await lastOpp({ mappe, navn: 'x.jpg', innhold: PHOTO }, config, uploader)).status, 404, String(mappe));
    assert.deepEqual(uploaded, []);
  }
  assert.equal((await lastOpp(null, config, github().uploader)).status, 404);
});

test('anything but a JPG, or one too big: refused, nothing uploaded', async () => {
  const png = readFileSync('public/favicon-192.png').toString('base64');
  for (const innhold of [png, PHOTO.slice(0, -1), `/9j/${'A'.repeat(MOST)}`, '', undefined, 42, ['/9j/']]) {
    const { uploaded, uploader } = github();
    assert.equal((await lastOpp({ mappe: FOLDER, navn: 'x.jpg', innhold }, config, uploader)).status, 400, String(innhold).slice(0, 20));
    assert.deepEqual(uploaded, []);
  }
});
