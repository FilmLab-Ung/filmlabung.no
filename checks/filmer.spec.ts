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

// Subtitles (README, "Subtitles"): a film with a subtitle file beside its still (src/assets/film/slug.vtt) shows them from the start
// when played whole, on Hjem and in a course page's Film fra oss (seen here on the page with every part); a film without one gets none.
// Safari leaves a track added by script off unless told: the script sets it on (checked by hand in Safari's engine, 2026-12-07).
for (const [where, address, box] of [
  ['Hjem', '/', '.strip:has(#h-ukm_reklame)'],
  ['Film fra oss', '/kurs/forhandsvisning/alle-delene/', 'part-film[data-title="UKM-reklame"]'],
]) {
  test(`a film with subtitles shows them when played whole (${where})`, async ({ page }) => {
    await page.goto(address);
    const part = page.locator(box);
    await part.evaluate(b => { for (let d = b.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true; });
    await part.locator('.watch').press('Enter');
    const film = part.locator('video.full');
    await expect(film.locator('track[kind="subtitles"]')).toHaveCount(1);
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.textTracks[0]?.mode)).toBe('showing');
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.textTracks[0]?.cues?.length ?? 0), 'the file read').toBeGreaterThan(0);
  });
}

test('a film without subtitles gets none', async ({ page }) => {
  await page.goto('/');
  const part = page.locator('.strip:has(#h-fiskebolle)');
  await part.locator('.watch').press('Enter');   // the keyboard brings a film under another to the front (Films.astro); a click would hit the one on top
  await expect(part.locator('video.full')).toHaveCount(1);
  await expect(part.locator('video.full track')).toHaveCount(0);
});

// "Se hele filmen" pressed when the film's screen is partly off the top (the last film scrolls on up the page): the page first glides
// to where the screen stands whole, so the film doesn't start half out of view (Christopher, 2026-12-09). On a computer and a phone.
for (const [size, viewport] of [['computer', { width: 1280, height: 720 }], ['phone', { width: 390, height: 844 }]] as const) {
  test(`a film opened partly off the screen is brought wholly into view first (${size})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const part = page.locator('.strip:has(#h-ukm_reklame)');
    // Scroll until the line after the films stands 60% down the screen: the last film's top has then left the screen, its button not
    await page.locator('.elsewhere').evaluate(el => scrollBy(0, el.getBoundingClientRect().top - innerHeight * .6));
    const bar = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
    expect((await part.boundingBox())!.y).toBeLessThan(bar - 100);
    await part.locator('.watch').click();
    const film = part.locator('video.full');
    await expect.poll(async () => { const b = (await film.boundingBox())!; return [Math.round(b.y - bar), Math.round(b.y + b.height) <= viewport.height]; })
      .toEqual([0, true]);
  });
}
