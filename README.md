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
| `npm run check` | Build, then run every automatic check (below). About 10 seconds |
| `npm run deploy` | Run every check, then upload to Cloudflare. Nothing is uploaded if a check fails (needs `npx wrangler login` once) |
| `npm test` | Only the date logic (which days Åpent studio is open, what a calendar month shows) |

## Where things live

| Path | What |
|---|---|
| `src/data/site.json` | Address, contact, menu. Stored once, used everywhere |
| `src/data/aktiviteter.json` | Åpent studio's days and hours, special events, closed periods |
| `src/data/kurs.json` | Whether a course is open for sign-up, its name and date |
| `src/data/filmer.json` | The films shown on Hjem |
| `src/data/om-oss.json` | Om oss: mission, vision, the team and the board |
| `src/lib/aktiviteter.ts` | The date logic: the next things on, public holidays. Tested in `aktiviteter.test.ts` |
| `src/lib/kalender.ts` | The Kalender page: one month (what goes in the grid and in the list) and the events still to come, listed above it. Tested in `kalender.test.ts` |
| `src/styles/global.css` | Colours, type, links, buttons |
| `src/layouts/Base.astro` | The frame around every page: `<head>`, header, footer |
| `src/layouts/Text.astro` | The look of a page of plain text (Personvern, Tilgjengelighet) |
| `src/components/` | Header (with the phone menu), footer, and the sections of each page |
| `src/pages/` | One file per page. The `.md` ones are plain text (Markdown) |
| `src/pages/neste-kurs.astro` | The short form, "Gi meg beskjed om neste kurs". It opens the visitor's e-mail app; the site stores nothing |
| `src/assets/` | Photos and the logo (team portraits in `team/`, event pictures in `kalender/`). The build makes several sizes in modern formats |
| `public/` | Files copied as they are (`_headers`, the icon) |
| `public/delebilde.jpg` | The picture in the card that shows when a link to the site is shared (1200 × 630, made by hand from the poster). Replace the file to change it, and its description (`og:image:alt`) in `src/layouts/Base.astro` |
| `public/video/` | The film files. Cloudflare refuses any file over 25 MB |
| `checks/` | The automatic checks: links, accessibility, weight. Settings in `playwright.config.ts` |
| `.github/workflows/sjekk.yml` | Runs the same checks on GitHub at every push |
| `astro.config.mjs` | Site address and the two fonts (served from our own address) |
| `wrangler.jsonc` | Cloudflare settings |

## The effects

Each one is added on top of a page that works without it, and is switched off for visitors who ask their device for less motion.

| Effect | Where | How |
|---|---|---|
| Glow on text links | `src/styles/global.css` | CSS |
| Growing top film and "Har du en idé?" (wide screens) | `src/components/TopFilm.astro` | CSS scroll-driven animations |
| "Ut av laben" title sequence | `src/components/Films.astro` (and the curtain in `Kurs.astro`) | CSS scroll-driven animations |
| Films sliding over each other | `src/components/Films.astro` | CSS `position: sticky`, plus a small script |
| Iris and fade between pages | `src/styles/global.css` ("Changing page"), script in `src/layouts/Base.astro` | The browser's page transitions |

To see a page without the effects: switch on "Reduce motion" in the computer's or phone's accessibility settings.

## The automatic checks

`npm run check` builds the site and tests the built pages in Chrome (the one installed on the machine), served the way Cloudflare serves them. `npm run deploy` runs it first, and GitHub runs it at every push. A new page is checked without being added anywhere.

| Check | File | Fails when |
|---|---|---|
| The pages build | (the build itself) | A page, a picture or a data file has an error |
| The date logic | `src/lib/*.test.ts` | Opening days, public holidays or a calendar month come out wrong |
| Links | `checks/lenker.spec.ts` | A link, picture or film on our own site leads nowhere, or a link to a spot on a page (`/#kurs`) finds no such spot. Links to other sites are not followed |
| Accessibility | `checks/tilgjengelighet.spec.ts` | The axe scan finds a barrier (WCAG 2.2 AA) on any page, at phone or desktop size, or with the phone menu open |
| Weight | `checks/vekt.spec.ts` | A page makes a phone download more than 300 kB before scrolling, fetches a film before scrolling, or fetches anything from another company's server; or a film file is over its limit |

When one fails, the last lines say which page and what. Fix the page. The limits are the numbers at the top of `checks/vekt.spec.ts`; the one accepted accessibility finding is written down, with its reason, in `checks/tilgjengelighet.spec.ts`. The scan finds only the barriers a program can see: the keyboard and a screen reader still have to be tried by hand.

## Adding a film

1. Pick a short name without spaces, e.g. `min_film`.
2. Put four files in place: `public/video/min_film.mp4` (the whole film, under 25 MB), `public/video/min_film_loop.mp4` and `min_film_loop_mobil.mp4` (a few silent seconds, 720p and 540p, under 1 MB and 0.6 MB), and `src/assets/film/min_film.jpg` (a still picture).
3. Add the film to `src/data/filmer.json` with that name as its `slug`. `director` is optional.

## Adding an event or a closed period

Both go in `src/data/aktiviteter.json`. Dates are written year-month-day. Hjem's tickets and Kalender pick them up by themselves; an event also shows at the top of Kalender from the day it is entered until it is over, however far ahead it is.

- An event, in `events`: `{ "start": "2027-02-22", "end": "2027-02-26", "title": "Vinterferiekurs", "text": "Fem dager med manus, opptak og klipp.", "time": "10–15", "signup": true }`. Leave out `end` for a single day. `time`, `signup`, `replacesStudio` and `image` are optional. `replacesStudio: true` leaves Åpent studio out on the event's days (the event is there in its place). `image` is the name of a picture in `src/assets/kalender/`, shown in the event's row in Kalender and opened large on a tap; give it an `alt` too (what the picture shows, in words, for those who cannot see it). `signup` puts a "Meld deg på" button in Kalender; until the sign-up form is built it opens an e-mail to us with the event's name as its subject.
- Days Åpent studio is shut, in `closed`: `{ "start": "2026-12-21", "end": "2027-01-03", "why": "juleferie" }`. `why` is optional and shows as "Stengt: juleferie".
- Public holidays need no entry: the site works them out and shows Åpent studio as shut.

## Adding a person to the team

1. Put a portrait in `src/assets/team/` (face to the camera, at least 800 px wide).
2. Add the person to `team` in `src/data/om-oss.json`. `email` can be left empty; it shows on the page when filled in.
3. Measure the face, so the film-strip frames land on it. `face.x` and `face.y`: the point midway between the eyes and the chin, as shares of the photo's width and height (0.5 = the middle). `face.d`: the distance from eyes to chin, as a share of the height. `lit`: which framing the bright middle frame uses (0 wide, 1 medium, 2 close-up).

## Rules of the house

- Phone first. Every page must work without JavaScript; scripts only add to it.
- Nothing is stored in the visitor's browser, and nothing is fetched from other companies' servers.
- Solid orange with a cut corner means "press me". Nothing else looks like that.
- Keep it lean: remove code when it stops being used.

## On launch day

1. In `astro.config.mjs`, change `site` to `https://filmlabung.no`. Link previews and each page's official address then use the real address, and the pages stop asking search engines to stay away.
2. Remove the `X-Robots-Tag` rule in `public/_headers` (the other place the preview is hidden from search engines).
3. Share a link to the site in Messenger, Snapchat and iMessage and look at the card. Facebook keeps old cards: its Sharing Debugger (developers.facebook.com/tools/debug) fetches a fresh one.

Text that is still waiting for an answer is marked in yellow on the page. Search `src/pages/` for `<mark>` and `approved: false`; neither should be left at launch.
