// Settings for the automatic checks in checks/ (run with `npm run check`).
// They open the built site (dist/) in the Chrome that is already installed. Cloudflare's own tool serves it, so the pages
// are answered the way the real site answers them, on a port of its own so a running `npm run dev` is never tested by mistake.
import { defineConfig } from '@playwright/test';

const address = 'http://localhost:4399';

export default defineConfig({
  testDir: 'checks',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // On GitHub, a check that fails is run once more before the run stops: GitHub's machines are slower and busier than the Mac, and a
  // long check of the room can now and then fail there on timing alone, which stopped a push on 2026-12-06 and would stop a save the
  // same way. A check that passes only the second time is listed as "flaky" in the run, so a check that wobbles is still seen; one that
  // fails twice stops the run, and the notice, as before. On the Mac none: a check that fails there fails at once.
  retries: process.env.CI ? 1 : 0,
  // The list on screen; and the same results in a file, which tells the notice which check stopped a save (.github/varsel.ts)
  reporter: [['list'], ['json', { outputFile: 'test-results/sjekk.json' }]],
  // Klipperommet's welcome (module E7b) opens by itself the first time the room opens in a browser, over everything: here it is
  // marked as seen already, as in her browser after the first time, so the checks find the room as she does every day after. The
  // checks of the welcome itself (checks/rommet.spec.ts) start from a browser that has seen nothing.
  use: { baseURL: address, channel: 'chrome',
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:4398', localStorage: [{ name: 'klipperommet:velkommen', value: '1' }] }] } },
  // The notice's key here is only for the checks (checks/varsel.spec.ts); the real one is a secret on Cloudflare and GitHub.
  // Klipperommet (checks/klipperommet.spec.ts, rommet.spec.ts) in three copies of the same site: the first has it as on Cloudflare
  // before it is switched on, off; the second as on the Mac, "local", open and saving nothing; the third switched on, behind its
  // door, with a door made up for the checks (a team, an application and an editor that don't exist), which lets nobody in.
  webServer: [
    { command: 'npx wrangler dev --port 4399 --var VARSEL_NOKKEL:bare-for-sjekkene', url: address, reuseExistingServer: false },
    { command: 'npx wrangler dev --port 4398 --inspector-port 9228 --var KLIPPEROMMET:local', url: 'http://localhost:4398', reuseExistingServer: false },
    { command: 'npx wrangler dev --port 4397 --inspector-port 9227 --var KLIPPEROMMET:on --var ACCESS_TEAM:filmlabung-sjekk --var ACCESS_AUD:sjekk'
      + " --var 'REDAKTORER:Sjekk <sjekk@example.com>'", url: 'http://localhost:4397', reuseExistingServer: false },
  ],
});
