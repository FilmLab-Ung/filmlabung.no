// The notice's address in the site's server code (/varsel), which GitHub uses when a check stops a save in the editing tool.
// Cloudflare's tool on the Mac (and on GitHub) only pretends to send. The key here, "bare-for-sjekkene", is given to the test
// server in playwright.config.ts; the real one is a secret on Cloudflare and GitHub. The e-mail's text is tested in
// src/lib/varsel.test.ts.
import { test, expect } from '@playwright/test';

const report = { kind: 'vekt', form: 'Om oss', who: '', when: '2026-11-24T15:52:00+01:00', pages: ['/om-oss/'], picture: '',
  run: 'https://github.com/FilmLab-Ung/filmlabung.no/actions/runs/1' };
const key = { Authorization: 'Bearer bare-for-sjekkene' };

test('a notice with the right key is sent', async ({ request }) => {
  expect((await request.post('/varsel', { headers: key, data: report })).status()).toBe(204);
});

test('without the right key, nothing is sent', async ({ request }) => {
  expect((await request.post('/varsel', { data: report })).status()).toBe(401);
  expect((await request.post('/varsel', { headers: { Authorization: 'Bearer feil' }, data: report })).status()).toBe(401);
});

test('a report that is not ours is turned away', async ({ request }) => {
  expect((await request.post('/varsel', { headers: key, data: { ...report, kind: 'noe annet' } })).status()).toBe(400);
});

test('the address does nothing in a browser', async ({ request }) => {
  expect((await request.get('/varsel')).status()).toBe(405);
});
