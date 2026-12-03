// Settings for the automatic checks in checks/ (run with `npm run check`).
// They open the built site (dist/) in the Chrome that is already installed. Cloudflare's own tool serves it, so the pages
// are answered the way the real site answers them, on a port of its own so a running `npm run dev` is never tested by mistake.
import { defineConfig } from '@playwright/test';

const address = 'http://localhost:4399';

export default defineConfig({
  testDir: 'checks',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The list on screen; and the same results in a file, which tells the notice which check stopped a save (.github/varsel.ts)
  reporter: [['list'], ['json', { outputFile: 'test-results/sjekk.json' }]],
  use: { baseURL: address, channel: 'chrome' },
  // The notice's key here is only for the checks (checks/varsel.spec.ts); the real one is a secret on Cloudflare and GitHub.
  // A second copy of the same site has Klipperommet switched on, for its own check (checks/klipperommet.spec.ts); the first has
  // it as on Cloudflare: off, its standard.
  webServer: [
    { command: 'npx wrangler dev --port 4399 --var VARSEL_NOKKEL:bare-for-sjekkene', url: address, reuseExistingServer: false },
    { command: 'npx wrangler dev --port 4398 --var KLIPPEROMMET:on', url: 'http://localhost:4398', reuseExistingServer: false },
  ],
});
