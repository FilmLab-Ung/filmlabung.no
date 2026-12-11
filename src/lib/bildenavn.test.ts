// Run with: npm test
// A photo's name, and a photo only in her browser so far (bildenavn.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plain, named, NAMED, photosIn, onlyHere, readOnlyHere, putBack, hasOnlyHere } from './bildenavn.ts';

test('plain names, as the editing tool makes them: no spaces, no æøå, nothing but letters, numbers, _ and -', () => {
  const names: [string, string][] = [
    ['Ærlig øl på Åsen.heic', 'aerlig-ol-pa-asen'], ['Café Señor (1).png', 'cafe-senor-1'], ['IMG_1234.JPEG', 'img_1234'],
    ['../../src/data/kurs.json', 'src-data-kurs'], ['..\\..\\x.jpg', 'x'], ['', 'bilde'], ['🎬.jpg', 'bilde'], ['a'.repeat(60), 'a'.repeat(40)],
    ['Bilde tatt 4. desember 2026 kl. 12.30.jpg', 'bilde-tatt-4-desember-2026-kl-12-30'],
  ];
  const sha = new Uint8Array([10, 27, 44, 99]).buffer;
  for (const [name, made] of names) {
    assert.equal(plain(name), made, name);
    assert.equal(named(name, sha), `${made}-0a1b2c.jpg`);
    for (const kind of ['jpg', 'png'] as const) assert.match(named(name, sha, kind), NAMED);
  }
});

const IMAGE = '/src/assets/team/kari-0a1b2c.jpg';
test('a photo only in her browser: its size goes with its name to be drawn, and her own copy comes back in its place, whatever size was asked for', () => {
  const sent = onlyHere(IMAGE, { width: 1600, height: 2000 });
  assert.deepEqual(readOnlyHere(sent), { width: 1600, height: 2000, image: IMAGE });
  const logo = '/src/assets/stotte/banken-0a1b2c.png';
  assert.deepEqual(readOnlyHere(onlyHere(logo, { width: 800, height: 200 })), { width: 800, height: 200, image: logo });
  for (const other of [IMAGE, '/klipperommet/lokalt/x/y.jpg', `/klipperommet/lokalt/1x1${IMAGE}"onload=`, '/klipperommet/lokalt/1x1/src/data/a.json']) assert.equal(readOnlyHere(other), null, other);
  const href = encodeURIComponent(sent), url = (i: string) => i === IMAGE ? 'blob:her' : undefined;
  assert.equal(putBack(`<source srcset="/klipperommet/bilde?href=${href}&amp;w=300&amp;f=avif 300w, /klipperommet/bilde?href=${href}&amp;w=600 600w"><img src="${sent}">`, url),
    '<source srcset="blob:her 300w, blob:her 600w"><img src="blob:her">');
  // Kalender hands its pictures to its script as data in the page (Calendar.astro): her copy is under the same name in both, and nothing after it is lost
  const data = JSON.stringify({ [sent]: { small: `/klipperommet/bilde?href=${href}&w=480`, big: sent, w: 480 } }).replaceAll('&', '&#38;').replaceAll('"', '&#34;');
  assert.equal(putBack(`<ol data-links="${data}">`, url).replaceAll('&#34;', '"'), '<ol data-links="{"blob:her":{"small":"blob:her","big":"blob:her","w":480}}">');
  const others = '<img src="/klipperommet/bilde?href=%2F_astro%2Frawad.abc.jpg&amp;w=300">';
  assert.equal(putBack(others, url), others);
  assert.ok(hasOnlyHere(`{"photo":"${sent}"}`) && !hasOnlyHere(`{"photo":"${IMAGE}"}`));
});

test('the photos a content file names, each once', () => {
  assert.deepEqual(photosIn(JSON.stringify({ photo: { image: IMAGE }, team: [{ photo: IMAGE }, { photo: '' }, { photo: '/src/assets/a.jpg' }], text: 'se /src/assets/b.jpg' })), [IMAGE, '/src/assets/a.jpg']);
});
