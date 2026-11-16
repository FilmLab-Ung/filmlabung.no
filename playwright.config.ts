// Settings for the automatic checks in checks/ (run with `npm run check`).
// They open the built site (dist/) in the Chrome that is already installed. Cloudflare's own tool serves it, so the pages
// are answered the way the real site answers them, on a port of its own so a running `npm run dev` is never tested by mistake.
import { defineConfig } from '@playwright/test';

const address = 'http://localhost:4399';

export default defineConfig({
  testDir: 'checks',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: address, channel: 'chrome' },
  webServer: { command: 'npx wrangler dev --port 4399', url: address, reuseExistingServer: false },
});
