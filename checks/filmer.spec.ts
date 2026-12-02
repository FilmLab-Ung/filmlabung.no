// Films: to play a film from the middle (jumping forward, the door film's chapters), a browser asks for part of the file.
// The site's server code answers with that part (worker/index.ts, film()); Cloudflare's static files alone always send the
// whole file, and Chrome then can't jump in any film (found 2026-12-02). The small loop is used: the rule is the same for every film.
import { test, expect } from '@playwright/test';

const film = '/video/fordomt_liv_loop_liten.mp4';

test('a film is answered in the part asked for, so it can be jumped forward in', async ({ request }) => {
  const whole = await request.get(film);
  expect(whole.status()).toBe(200);
  expect(whole.headers()['accept-ranges']).toBe('bytes');
  const bytes = await whole.body(), size = bytes.length;

  const part = await request.get(film, { headers: { Range: 'bytes=1000-1999' } });
  expect(part.status()).toBe(206);
  expect(part.headers()['content-range']).toBe(`bytes 1000-1999/${size}`);
  expect((await part.body()).equals(bytes.subarray(1000, 2000))).toBe(true);

  const end = await request.get(film, { headers: { Range: 'bytes=-500' } });
  expect([end.status(), (await end.body()).equals(bytes.subarray(size - 500))]).toEqual([206, true]);

  // A part past the end: "not satisfiable", as any server answers
  expect((await request.get(film, { headers: { Range: `bytes=${size + 10}-` } })).status()).toBe(416);
});
