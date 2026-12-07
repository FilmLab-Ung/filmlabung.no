// The course page's parts start by themselves (README, "The parts' scripts"): each part's script is a custom element, which starts
// whenever its part appears on a page and ends everything it started when the part is removed. Klipperommet relies on this: it
// swaps single parts into a page that is already running. Checked on the catalogue page, which has every look, at phone size:
// every part starts; and one part of each kind, taken out, leaves nothing of its own running (no timer, animation frame, observer or
// listener), and starts again when put back, both as a fresh copy from the page's HTML (as Klipperommet will draw it) and as itself.
import { test, expect, type Locator, type Page } from '@playwright/test';

const CATALOGUE = '/kurs/forhandsvisning/alle-delene/';
// The catalogue page, every kind's fold opened by its "Åpne alle" (Fold.astro), at its top
async function catalogue(page: Page) {
  await page.goto(CATALOGUE);
  await page.getByRole('button', { name: 'Åpne alle' }).click();
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
}

// A phone the size of a Samsung Galaxy S23
test.use({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

// Each script: its element; the part taken out to test it, when not the first with the element (a look that moves); how to see in
// the page that it has started (el: the element); and what to try on it, for what only shows when used. Its buttons and links are
// tried with the keyboard (Enter), which every one must answer: this checks the scripts, not what lies over a button.
// In this order, so a movement that plays once when scrolled to (the playhead, the typing) is seen when its own part is brought on
// screen, before the entrances, last, have scrolled past every part.
type Script = { tag: string; part?: string; started?: (el: HTMLElement) => boolean; tried?: (el: Locator) => Promise<void> };
const SCRIPTS: Script[] = [
  { tag: 'loop-control', started: el => !el.querySelector('button')!.hidden && el.closest('[data-loop]')!.hasAttribute('data-playing'),
    tried: async el => {
      const playing = () => el.evaluate(e => e.closest('[data-loop]')!.hasAttribute('data-playing'));
      await el.locator('button').press('Enter');
      await expect.poll(playing, 'paused').toBe(false);
      await el.locator('button').press('Enter');
      await expect.poll(playing, 'playing again').toBe(true);
    } },
  { tag: 'part-film', tried: async el => {
    await el.locator('.watch').press('Enter');
    await expect(el.locator('video.full')).toHaveCount(1);
    await el.locator('.close').press('Enter');
    await expect(el.locator('video.full')).toHaveCount(0);
  } },
  { tag: 'part-photos', tried: async el => {
    const dialog = el.page().locator('dialog.zoom');
    await el.locator('a[data-zoom]').first().press('Enter');
    await expect(dialog).toBeVisible();
    await el.page().keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  } },
  { tag: 'part-call-to-action', started: el => !el.querySelector<HTMLElement>('[data-share]')?.hidden },
  // The time left; or, once the moment has passed, only the moment in words. Filmstart counts 5-4-3-2-1 when scrolled to.
  { tag: 'part-countdown', part: '.s:has(part-countdown[data-look="leader"])', started: el => {
    const box = el.querySelector<HTMLElement>('[data-left]');
    if (!el.dataset.at || !box) return true;
    if (new Date(el.dataset.at) <= new Date()) return box.hidden === true;
    return el.dataset.look === 'leader' ? !!el.querySelector('.leader.run') : !box.hidden && /^\d+$/.test(el.querySelector('[data-d]')!.textContent!);
  } },
  { tag: 'part-spray-drips', started: el => !!el.querySelector('.drips path') },
  { tag: 'part-ticker', started: el => el.matches('.runs:not(.away)') && !!el.querySelector('.track > [aria-hidden="true"]'),
    tried: el => stops(el, '[data-tick-pause]') },
  { tag: 'part-credits', started: el => el.matches('.rolls:not(.away)'), tried: el => stops(el, '[data-roll-pause]') },
  { tag: 'part-gear-list', started: el => el.classList.contains('ticks') },
  { tag: 'part-passes', started: el => !!el.querySelector('.passes.turns'), tried: async el => {
    const flip = el.locator('.flip').first();
    await flip.press('Enter');
    await expect(flip).toHaveAttribute('aria-pressed', 'true');
    await flip.press('Enter');
    await expect(flip).toHaveAttribute('aria-pressed', 'false');
  } },
  { tag: 'part-door-video', started: el => !el.querySelector<HTMLElement>('.chap')!.hidden && !!el.querySelector('video')!.poster },
  { tag: 'part-call-sheet', started: el => [...el.querySelectorAll<HTMLElement>('.cs-day')].filter(d => !d.hidden).length === 1,
    tried: async el => {
      await el.locator('.cs-day:not([hidden]) [data-go="1"]').press('Enter');
      await expect(el.locator('.cs-day').nth(1)).toBeVisible();
    } },
  // The playhead runs across the week once (4 s) when scrolled to
  { tag: 'part-timeline', started: el => el.querySelector('.tl-head')!.classList.contains('sweep'), tried: async el => {
    await el.locator('.tl-clip').nth(1).press('Enter');
    await expect(el.locator('.tl-clip').nth(1)).toHaveAttribute('aria-pressed', 'true');
  } },
  { tag: 'part-typing', started: el => [...el.querySelectorAll('.tx > :first-child')].some(typed => typed.textContent), tried: async el => {
    await el.getByRole('button', { name: 'Vis hele manuset' }).press('Enter');
    await expect(el.locator('.todo')).toHaveCount(0);
  } },
  // The next line after a few seconds on screen; a single line has nothing to step through
  { tag: 'part-subtitles', part: '.s:has(part-subtitles .ctls)',
    started: el => el.querySelector('.ctls') ? !el.querySelector('li')!.classList.contains('on') : el.classList.contains('runs') },
  // Inngang: a part below the first screen waits (checked when the page opens, and when a part is put back), and comes in when
  // scrolled to
  { tag: 'part-inngang', part: '.s[data-in]:not([data-in="none"])', started: el => !el.parentElement!.classList.contains('pre') },
];

test('every part starts by itself', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = mistakes(page);
  await catalogue(page);
  // Parts with an entrance wait, hidden, below the first screen, and only those (near its edge either is right: the fonts can move
  // a part a little after the scripts start)
  expect(await page.locator('.s').evaluateAll(parts => parts.filter(p => {
    const entrance = p.matches('[data-in]:not([data-in="none"])'), top = p.getBoundingClientRect().top;
    return p.classList.contains('pre') ? !entrance || top < innerHeight / 2 : entrance && top > innerHeight * 1.5;
  }).length), 'parts that wait for their entrance, or don\'t, wrongly').toBe(0);
  expect(await page.locator('.s.pre').count(), 'parts waiting below the first screen').toBeGreaterThan(10);
  for (const { tag, started, tried } of SCRIPTS) {
    const all = page.locator(tag), n = await all.count();
    expect(n, `${tag} on the catalogue page`).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      if (started) await expect.poll(async () => { await bring(all.nth(i)); return all.nth(i).evaluate(started); }, { message: `${tag} ${i + 1} of ${n}`, timeout: 10_000 }).toBe(true);
      await tried?.(all.nth(i));
    }
  }
  expect(errors).toEqual([]);
});

for (const { tag, part = `.s:has(${tag})`, started, tried } of SCRIPTS) {
  test(`${tag}: taken out, nothing of it runs; put back, it starts again`, async ({ page }) => {
    const errors = mistakes(page);
    await page.addInitScript(meter);
    await catalogue(page);
    // The part, as a fresh copy from the page's HTML; then every part taken out, and a screen's height of room left where they were,
    // so a part put back there is below the first screen, as most parts are. The copy leaves out its kind's script, which Astro puts
    // in the first part of each kind and which has run already.
    const kept = await page.evaluateHandle(async selector => {
      const parts = [...document.querySelectorAll('.s')], i = parts.findIndex(p => p.matches(selector));
      if (i < 0) return null;
      const html = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html');
      const copy = document.adoptNode(html.querySelectorAll('.s')[i]);
      copy.querySelectorAll('script').forEach(s => s.remove());
      const place = Object.assign(document.createElement('div'), { style: 'height: 100svh' });
      parts[0].before(place);
      parts.forEach(p => p.remove());
      return { copy, place };
    }, part);
    expect(await kept.evaluate(k => !!k), `a part with ${tag} on the catalogue page`).toBe(true);
    await page.locator('body').evaluate(() => 0);   // Playwright's own listeners, set up in the page the first time it reaches in
    const none = await running(page);
    expect(none, 'every part taken out').toMatchObject({ timers: 0, frames: 0, watched: 0, left: 0 });

    for (const round of ['a fresh copy', 'put back again']) {
      await kept.evaluate(k => { scrollTo(0, 0); k!.place.after(k!.copy); });   // k: found, checked above
      expect(await kept.evaluate(k => k!.copy.classList.contains('pre') === k!.copy.matches('[data-in]:not([data-in="none"])')),
        `${tag}, ${round}: waits below the first screen if it has an entrance`).toBe(true);
      const el = page.locator(tag).first();
      if (started) await expect.poll(async () => { await bring(el); return el.evaluate(started); }, { message: `${tag}, ${round}`, timeout: 10_000 }).toBe(true);
      await tried?.(el);
      await kept.evaluate(k => k!.copy.remove());
      expect(await running(page), `${tag}, ${round}, taken out`).toEqual(none);
    }
    expect(errors).toEqual([]);
  });
}

// A film's pause button can be tapped: nothing lies over its middle or its corners (on phones the VHS look's tape sleeve, leaning on
// the TV, covered the whole button until 2026-12-07)
test("nothing lies over a film's pause button", async ({ page }) => {
  await catalogue(page);
  const buttons = page.locator('loop-control button'), n = await buttons.count();
  expect(n, 'pause buttons on the catalogue page').toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const button = buttons.nth(i);
    await bring(button);
    await expect(button).toBeVisible();
    const over = await button.evaluate(b => {
      const r = b.getBoundingClientRect(), spots = [[.5, .5], [.15, .15], [.85, .15], [.15, .85], [.85, .85]];
      return spots.map(([x, y]) => document.elementFromPoint(r.x + r.width * x, r.y + r.height * y)).filter(el => !b.contains(el)).map(el => el?.className);
    });
    expect(over, `pause button ${i + 1} of ${n} (${await button.evaluate(b => b.closest<HTMLElement>('[data-look]')?.dataset.look)})`).toEqual([]);
  }
});

// A pause button stops the movement, and starts it again
async function stops(el: Locator, button: string) {
  await el.locator(button).press('Enter');
  await expect(el).toHaveClass(/\bstopped\b/);
  await el.locator(button).press('Enter');
  await expect(el).not.toHaveClass(/\bstopped\b/);
}

// Scrolls an element to the middle of the screen, as a visitor would: a film's box, or what an element taking no place wraps
const bring = (el: Locator) => el.evaluate(e => {
  const box = e.closest('[data-loop]') ?? (getComputedStyle(e).display === 'contents' ? e.firstElementChild! : e);
  box.scrollIntoView({ block: 'center', behavior: 'instant' });
});

// Every error a script throws in the page
function mistakes(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  return errors;
}

// What the page has running (meter, below), once it has drawn two more frames: anything started just now has had its turn
const running = (page: Page) => page.evaluate(() => new Promise(done =>
  requestAnimationFrame(() => requestAnimationFrame(() => done((window as unknown as { running: () => unknown }).running())))));

// Counts, from before the page's first script, what its scripts have running: timers and animation frames still to come, the
// elements observers watch, and event listeners, both on the page as a whole (window, document, anything that is not an element:
// global) and on elements no longer on the page (left: what a removed part forgot to end). Listeners on a signal (how listeners are
// ended) and those added with "once" (no part uses it) are not counted.
function meter() {
  const w = window as unknown as Record<string, unknown>;
  const timers = new Set<number>(), frames = new Set<number>(), watching = new Map<object, Set<unknown>>();
  const { setTimeout, setInterval, clearTimeout, requestAnimationFrame, cancelAnimationFrame } = window;
  w.setTimeout = (fn: (...a: unknown[]) => void, ms?: number, ...a: unknown[]) => {
    const id = setTimeout(() => { timers.delete(id); fn(...a); }, ms);
    timers.add(id); return id;
  };
  w.setInterval = (fn: (...a: unknown[]) => void, ms?: number, ...a: unknown[]) => { const id = setInterval(fn, ms, ...a); timers.add(id); return id; };
  w.clearTimeout = w.clearInterval = (id: number) => { timers.delete(id); clearTimeout(id); };   // the two share one list of ids
  w.requestAnimationFrame = (fn: FrameRequestCallback) => { const id = requestAnimationFrame(t => { frames.delete(id); fn(t); }); frames.add(id); return id; };
  w.cancelAnimationFrame = (id: number) => { frames.delete(id); cancelAnimationFrame(id); };

  for (const name of ['IntersectionObserver', 'ResizeObserver', 'MutationObserver']) {
    const Observer = w[name] as new (...a: unknown[]) => { observe(...a: unknown[]): void; unobserve(t: unknown): void; disconnect(): void };
    w[name] = class extends Observer {
      observe(target: unknown, ...a: unknown[]) { if (!watching.has(this)) watching.set(this, new Set()); watching.get(this)!.add(target); super.observe(target, ...a); }
      unobserve(target: unknown) { watching.get(this)?.delete(target); super.unobserve(target); }
      disconnect() { watching.delete(this); super.disconnect(); }
    };
  }

  type Listener = { target: EventTarget; type: string; fn: unknown; capture: boolean };
  const listeners = new Set<Listener>(), { addEventListener, removeEventListener } = EventTarget.prototype;
  const capture = (o?: boolean | EventListenerOptions) => typeof o === 'boolean' ? o : !!o?.capture;
  const find = (target: EventTarget, type: string, fn: unknown, c: boolean) => [...listeners].find(l => l.target === target && l.type === type && l.fn === fn && l.capture === c);
  EventTarget.prototype.addEventListener = function (type: string, fn: EventListenerOrEventListenerObject | null, o?: boolean | AddEventListenerOptions) {
    const signal = typeof o === 'object' ? o.signal : undefined;
    if (fn && !(this instanceof AbortSignal) && !(typeof o === 'object' && o.once) && !signal?.aborted && !find(this, type, fn, capture(o))) {
      const l = { target: this, type, fn, capture: capture(o) };
      listeners.add(l);
      signal?.addEventListener('abort', () => listeners.delete(l));
    }
    addEventListener.call(this, type, fn, o);
  };
  EventTarget.prototype.removeEventListener = function (type: string, fn: EventListenerOrEventListenerObject | null, o?: boolean | EventListenerOptions) {
    const l = find(this, type, fn, capture(o));
    if (l) listeners.delete(l);
    removeEventListener.call(this, type, fn, o);
  };

  w.running = () => ({
    timers: timers.size, frames: frames.size, watched: [...watching.values()].flatMap(targets => [...targets]).filter(t => t instanceof Element).length,
    global: [...listeners].filter(l => !(l.target instanceof Node) || l.target === document).length,
    left: [...listeners].filter(l => l.target instanceof Node && !l.target.isConnected).length,
  });
}
