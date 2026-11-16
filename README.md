# filmlabung.no

The website for FilmLab Ung, a free film programme for young people (13–20) at Kulturkammeret in Arendal.

Built with [Astro](https://astro.build): every page is plain HTML made once when the site is built. Hosted on Cloudflare Workers as static files (no server code).

## Run it

Needs Node 22.23.4 or newer.

| Command | What it does |
|---|---|
| `npm install` | Fetch the tools (once) |
| `npm run dev` | Work on the site locally, at `localhost:4321` |
| `npm run build` | Build the finished site into `dist/` |
| `npm run preview` | Build, then serve `dist/` the way Cloudflare will |
| `npm run deploy` | Build and upload to Cloudflare (needs `npx wrangler login` once) |

## Where things live

| Path | What |
|---|---|
| `src/data/site.json` | Address, opening hours, contact, menu. Stored once, used everywhere |
| `src/styles/global.css` | Colours, type, links, buttons |
| `src/layouts/Base.astro` | The frame around every page: `<head>`, header, footer |
| `src/components/` | Header (with the phone menu), footer, and the sections of each page |
| `src/pages/` | One file per page |
| `src/assets/` | Photos and the logo. The build makes several sizes in modern formats |
| `public/` | Files copied as they are (`_headers`, the icon) |
| `astro.config.mjs` | Site address and the two fonts (served from our own address) |
| `wrangler.jsonc` | Cloudflare settings |

## Rules of the house

- Phone first. Every page must work without JavaScript; scripts only add to it.
- Nothing is stored in the visitor's browser, and nothing is fetched from other companies' servers.
- Solid orange with a cut corner means "press me". Nothing else looks like that.
- Keep it lean: remove code when it stops being used.

## On launch day

The preview is hidden from search engines in two places. Remove both:

1. the `X-Robots-Tag` rule in `public/_headers`
2. the `robots` line in `src/layouts/Base.astro`
