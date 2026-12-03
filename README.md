# filmlabung.no

The website for FilmLab Ung, a free film programme for young people (13–20) at Kulturkammeret in Arendal.

Built with [Astro](https://astro.build): every page is plain HTML made once when the site is built. Hosted on Cloudflare Workers: static files, plus one small piece of server code that sends the short form and the notice (`worker/index.ts`, "The short form" and "The notice" below), and that hands the on-page editor to Astro, behind its door ("Klipperommet" below).

The site was built with Claude Code (Anthropic's AI coding tool). Why things are as they are: [DECISIONS.md](DECISIONS.md).

## Run it

Needs Node 22.23.4 or newer.

| Command | What it does |
|---|---|
| `npm install` | Fetch the tools (once) |
| `npm run dev` | Work on the site locally, at `localhost:4321`. The forms only pretend to send, as in `npm run preview` |
| `npm run build` | Build the finished site: the files into `dist/client/`, the server code into `dist/server/` |
| `npm run preview` | Build, then serve it the way Cloudflare will, server code included. The short form only pretends to send: the e-mail is printed in the terminal |
| `npm run preview -- --ip 0.0.0.0` | The same, reachable from a phone on the same wifi, at the address printed under "Ready on" (`http://<the Mac's address>:8787`). Over plain http the phone hides "Send til en venn", which needs a secure address |
| `npm run check` | Build, then run every automatic check (below). About a minute and a half |
| `npm run deploy` | Run every check, then upload to Cloudflare. Nothing is uploaded if a check fails (needs `npx wrangler login` once). GitHub does the same by itself at every push to `main`, once it has been given the keys ("The editing tool") |
| `npm test` | Only the date logic (which days Åpent studio is open, what a calendar month shows) and the short form's rules |
| `node checks/uendret.ts` | Build main and this version, each from scratch, and compare every file the two put online. A few minutes. For a change that should leave the public site as it is ("Klipperommet" below) |

## Where things live

| Path | What |
|---|---|
| `src/data/` | The content files: everything an editor may change. Each has a form in the editing tool (below) |
| `src/data/site.json` | Address, contact, menu, the one sentence that says what FilmLab Ung is, the organisation number. Stored once, used everywhere |
| `src/data/aktiviteter.json` | Åpent studio's days and hours, special events, closed periods |
| `src/data/kurssiden.json` | What `/kurs/` shows: nothing yet, the page between courses, or the course (below, "The course page") |
| `src/data/mellom-kursene.json` | The page between courses: its headline, short line and facts, the first screen's look and words, its colour and heading style, and the parts under the first screen |
| `src/data/kurs.json` | The course page: the course's facts, the first screen's look and words, the course colour and heading style, and the parts under the first screen |
| `src/data/katalog.json` | Example content for the catalogue page `/kurs/forhandsvisning/alle-delene/`: every part in every look. Not in the editing tool |
| `src/data/maler/` | The templates for the course pages' button "Start fra en mal", one file each (below, "The templates"). Not in the editing tool |
| `src/data/hjem.json` | The photos on Hjem: the poster, Åpent studio, the five course steps, Hvem du møter her |
| `src/data/filmer.json` | The films shown on Hjem |
| `src/data/om-oss.json` | Om oss: mission, vision and the photo behind them, the team and the board |
| `src/data/stotte.json` | The supporters' logos, shown on Hjem and Om oss, in order |
| `.pages.yml` | The editing tool's settings: which content files it may change, and the form for each. Also read by the build, for Klipperommet (below) |
| `src/lib/bilder.ts` | Finds a photo named in a content file, and turns its focus point into a crop |
| `src/lib/aktiviteter.ts` | The date logic: the next things on, public holidays. Tested in `aktiviteter.test.ts` |
| `src/lib/innhold.ts` | Reads `aktiviteter.json` once and tidies it for the rest of the code |
| `src/lib/kurs.ts` | Reads the three course files, checks the page `/kurs/` shows, and works out the course's dates, its sign-up button and line, and what the rest of the site shows of it, down to where the menu's "Kurs" leads. Tested in `kurs.test.ts` |
| `src/lib/deler.ts` | Reads the parts of a course page (both course forms, and the catalogue): the kinds, their looks and switches, the placeholders. Tested in `deler.test.ts` |
| `src/lib/maler.ts` | The templates: the list of them, and what the button does with one (`apply`). Tested in `maler.test.ts`, which also checks every template against the form's own rules in `.pages.yml` |
| `src/lib/regler.ts` | The form's rules: what a form in `.pages.yml` would refuse to save (a choice it doesn't offer, too long, too many, empty but required, a field it doesn't know). One check for the tests, Klipperommet's panel and its server before a save. Tested in `regler.test.ts` |
| `src/lib/kalender.ts` | The Kalender page: one month (what goes in the grid and in the list) and the events still to come, listed above it. Tested in `kalender.test.ts` |
| `src/lib/skjema.ts` | The short form: the rules for its fields (used by the page and by the server code) and the e-mail it becomes. Tested in `skjema.test.ts` |
| `src/lib/pamelding.ts` | The sign-up form for a course: its rules (a guardian under 18), and the e-mail it becomes, laid out to be printed and signed. Tested in `pamelding.test.ts` |
| `src/lib/varsel.ts` | The notice: why a save was stopped, and the e-mail that says so. Tested in `varsel.test.ts` |
| `src/lib/tilgang.ts` | Klipperommet's door: checks Access's token and finds the editor's name. Tested in `tilgang.test.ts` |
| `src/lib/github.ts` | Klipperommet's key: signs in as the GitHub App, reads and saves a content file, and asks what the checks said. Tested in `github.test.ts` |
| `src/lib/lagring.ts` | What a save from Klipperommet must pass before it goes to GitHub. Tested in `lagring.test.ts` |
| `src/styles/global.css` | Colours, type, links, buttons |
| `src/layouts/Base.astro` | The frame around every page: `<head>`, header, footer |
| `src/layouts/Text.astro` | The look of a page of plain text (Personvern, Tilgjengelighet) |
| `src/components/` | Header (with the phone menu), footer, and the sections of each page |
| `src/components/course/` | The two course pages: their four first screens, the sign-up under them, and the parts under those (`parts/`) |
| `src/pages/` | One file per page. The `.md` ones are plain text (Markdown) |
| `src/pages/neste-kurs.astro` | The short form, "Vil du bli med?" ("Bli med" in the header; "Gi meg beskjed om neste kurs" in the Kurs section). It sends itself (below, "The short form"); the site stores nothing |
| `src/pages/kurs/` | `/kurs/` (`[...rest].astro`, built only while the switch shows a page) and the hidden pages: `/kurs/forhandsvisning/` (`index.astro`), `/kurs/forhandsvisning/mellom-kursene/` and `/kurs/forhandsvisning/kurset/` and one per template, `/kurs/forhandsvisning/mal-<name>/` (`[side].astro`), the catalogue `/kurs/forhandsvisning/alle-delene/` (`alle-delene.astro`), and the sign-up form: `/kurs/pamelding/` (`[skjema].astro`, built only while the course can be joined), its hidden copy `/kurs/forhandsvisning/pamelding/` and the two pages after Send (`pamelding/`) |
| `src/pages/neste-kurs/` | The two pages after Send: `takk.md` ("Takk!") and `ikke-sendt.md`. Kept out of search results and the sitemap |
| `worker/index.ts` | The site's only server code: sends the short form, the sign-up form and the notice to post@ as e-mails, answers films in parts, and hands Klipperommet to Astro, behind its door. Runs only for `/skjema/…`, `/varsel`, `/video/…` and `/klipperommet…` |
| `src/pages/klipperommet/` | Klipperommet, the on-page editor: the room (`index.astro`), the drawing address (`[side].astro`), Lagre (`lagre.ts`) and the checks after it (`sjekk.ts`), the only pages Astro draws on request instead of at build ("Klipperommet" below) |
| `src/components/klipperommet/` | The room's script, in the browser: the room (`room.ts`), its panel (`panel.ts`), the list of parts, the gallery and the templates (`parts.ts`), Angre and Gjør om (`history.ts`), the draft kept in the browser (`draft.ts`), the one call to the server (`draw.ts`), the swapping of parts (`swap.ts`), the marks on the page (`marks.css`) |
| `src/assets/` | Photos and the logo (team portraits in `team/`, event pictures in `kalender/`, the course page's photo or flyer in `kursside/`). The content files name a photo by its place here, `/src/assets/...`. The build makes several sizes in modern formats |
| `public/` | Files copied as they are |
| `public/_headers` | Read by Cloudflare, never served: how long browsers may keep the files in `/_astro/` (as every other file: they check back each time). Without it, Astro's Cloudflare adapter would have them kept for a year |
| `public/favicon-192.png` and the icons beside it | The site's icon. `favicon-192.png` (the only icon the page lists, for browser tabs and Google's results, which take neither SVG nor a non-square icon), `apple-touch-icon.png` (iPhone home screens, 180 × 180) and `favicon.ico` (16, 32, 48) are the orange symbol centred on a black square, made from `src/assets/symbol.svg`. A new logo needs all three remade |
| `public/delebilde.jpg` | The picture in the card that shows when a link to the site is shared (1200 × 630, made by hand from the poster). Replace the file to change it, and its description (`og:image:alt`) in `src/layouts/Base.astro`. The course page makes its own (below, "The course page") |
| `public/video/` | The film files: the top film, the whole films, the loops behind the films' texts, and the way from the street to the studio (`hvordan-kommer-du-hit.mp4`, the course page's Sted og oppmøte). Cloudflare refuses any file over 25 MB |
| `checks/` | The automatic checks: links, accessibility, weight, the short form, the notice, the parts' scripts, Klipperommet and its room. Settings in `playwright.config.ts`. Also `uendret.ts`, the comparison with main (not an automatic check) |
| `.github/workflows/sjekk.yml` | Runs the same checks on GitHub at every push, and on `main` uploads the site when they pass, or sends the notice when a save is stopped. Also called by `mal.yml` |
| `.github/varsel.ts` | Run by GitHub after a failed run on `main`: works out why a save from the editing tool was stopped, and hands it to the server code |
| `.github/workflows/mal.yml`, `.github/mal.ts` | The button "Start fra en mal": puts a template's parts in a course form's file, saves, and calls `sjekk.yml` (below, "The templates") |
| `astro.config.mjs` | Site address, Astro's Cloudflare adapter (for the pages drawn on request), the fonts (served from our own address: two for every page; four more that only the course page loads, each only where it is used) and the list of pages for search engines |
| `wrangler.jsonc` | Cloudflare settings: the files to serve, the server code and what it may use (e-mail, the limit per visitor), and the site's address |

## The effects

Each one is added on top of a page that works without it, and is switched off for visitors who ask their device for less motion.

| Effect | Where | How |
|---|---|---|
| Glow on text links | `src/styles/global.css` | CSS |
| Growing top film and "Har du en idé?" (wide screens and screens held upright) | `src/components/TopFilm.astro` | CSS scroll-driven animations |
| "Ut av laben" title sequence | `src/components/Films.astro` (and the curtain in `Kurs.astro`) | CSS scroll-driven animations |
| Films sliding over each other | `src/components/Films.astro` | CSS `position: sticky`, plus a small script |
| Fade between pages, header kept still | `src/styles/global.css` ("Changing page"); a safety net in `src/layouts/Base.astro` | The browser's page transitions |

To see a page without the effects: switch on "Reduce motion" in the computer's or phone's accessibility settings.

## The automatic checks

`npm run check` builds the site and tests the built pages in Chrome (the one installed on the machine), served the way Cloudflare serves them. `npm run deploy` runs it first, and GitHub runs it at every push. A new page is checked without being added anywhere.

| Check | File | Fails when |
|---|---|---|
| The pages build | (the build itself) | A page, a picture or a data file has an error |
| The date logic, the course, the form's rules, the notice, the animation names | `src/lib/*.test.ts` | Opening days, public holidays or a calendar month come out wrong; the course's dates, sign-up or place in Kalender come out wrong, or a mistake in its form gets through; the short form lets through something it shouldn't, or turns away something it should take, or its e-mail comes out wrong; the notice gives the wrong reason or text; two files use the same animation name (`@keyframes`), so one part would play the other's |
| Links | `checks/lenker.spec.ts` | A link, picture or film on our own site leads nowhere, or a link to a spot on a page (`/#kurs`) finds no such spot. Links to other sites are not followed |
| Accessibility | `checks/tilgjengelighet.spec.ts` | The axe scan finds a barrier (WCAG 2.2 AA) on any page, at phone or desktop size, or with the phone menu open. A page with course-page parts is scanned once more with "less motion", because parts further down wait, invisible, until they are scrolled to, and the scan doesn't scroll. Also Klipperommet's room: the warning and a hidden part's band, a part's fields, the whole page's, the list of parts, the gallery and a template tried |
| The notice | `checks/varsel.spec.ts` | The notice's address sends without the key, or doesn't send with it. Nothing is really sent |
| The short form | `checks/skjema.spec.ts` | Filled in as a visitor would, with and without scripts: it doesn't reach "Takk!", an empty field gets no message, or the robot trap can be reached by people. Nothing is really sent |
| Weight | `checks/vekt.spec.ts` | A page makes a phone download more than 300 kB before scrolling, fetches a film before scrolling, or fetches anything from another company's server; or a film file is over its limit |
| The parts' scripts | `checks/delene.spec.ts` | On the catalogue page at phone size, a part's script doesn't start; or a part taken out of the page leaves a timer, an observer or a listener of its own behind, or doesn't start again when put back (below, "The parts' scripts") |
| Klipperommet | `checks/klipperommet.spec.ts` | An address under `/klipperommet` answers while the switch is off; switched on, one lets anyone in without Access's token, or with one Access didn't sign; the copy on the Mac saves; or a draft of the course page, the page between courses or the catalogue page, drawn on request, differs from its built hidden page (word for word, and each element's look in Chrome at phone and PC width; photos aside), or its photos are not the original files |
| Klipperommet's room | `checks/rommet.spec.ts` | A page loaded and handed back unchanged is not its content file byte for byte, or one change changes more than its line; a change swaps more than its own part, or restarts a film playing in another; a drawing is asked for while she types, or two at once; or the panel leaves out a field of the form, or shows it in other words, order or choices, for any kind of part or the whole page, or doesn't say what the form refuses. And the parts (module E4): the gallery isn't the form's kinds and looks, or a part added, hidden, moved (with the keyboard, or dragged with a mouse, a finger or a pen), removed or a template taken does something else to the file; a part moved draws more than itself anew, or a drawing is asked for while she drags; a template tried changes the draft; Angre and Gjør om don't take the file back and forth (once nothing is left changed, the file byte for byte), her typing in a field isn't one step, or Cmd+Z in a field isn't the field's own; the draft doesn't come back after a reload, the warning doesn't show for a draft from before a save elsewhere, or the room stops working when the browser keeps nothing. And Lagre (module E5): it is offered with nothing to save, sends something else than the draft and the version it began from, keeps the draft after a save, doesn't follow the checks to their end or say it, sends what the form refuses, or overwrites a page saved elsewhere without her choosing so |

When one fails, the last lines say which page and what. Fix the page. The limits are the numbers at the top of `checks/vekt.spec.ts`; the one accepted accessibility finding is written down, with its reason, in `checks/tilgjengelighet.spec.ts`. The scan finds only the barriers a program can see: the keyboard and a screen reader still have to be tried by hand.

## The short form

The form at `/neste-kurs/` ("Vil du bli med?") sends itself. Send hands it to `/skjema/neste-kurs`, where the server code (`worker/index.ts`) checks it, e-mails it to post@ through Cloudflare, and sends the visitor on to "Takk!" (`/neste-kurs/takk/`), or to "Ikke sendt" (`/neste-kurs/ikke-sendt/`) if it could not. Nothing is stored. "Svar" on the e-mail answers the person who wrote. Works with scripts off; the script only adds messages in Norwegian next to a field that is wrong, and "Sender …" on the button.

- **The rules and the e-mail's text:** `src/lib/skjema.ts`, used by both the page and the server code, so they can't disagree.
- **How it sends:** Cloudflare's own e-mail. On the free plan it may only write to an address confirmed in the account (post@ is: it is the account's own address), which is all the form needs. It sends from `skjema@nettside.filmlabung.no`: Email Routing is on for that name only, because switching it on for filmlabung.no itself would move post@'s mail away from Uniweb. `send_email` in `wrangler.jsonc` holds it to that one sender and to post@, so nobody can use the form to e-mail anyone else. No password is stored anywhere.
- **Spam, with no outside scripts:** a hidden field that only robots fill in (they are shown "Takk!", and nothing is sent); at most 10 sends a minute from one address (a whole school can share one); forms sent from other sites are turned away.
- **"Not now":** post@'s mail server sometimes turns a sender it hasn't seen for a while away for the moment. The code tries up to four times (waiting 1, 2 and 4 seconds in between) before it shows "Ikke sendt".
- **Trying it:** `npm run preview` and `npm run check` only pretend to send; the e-mail is printed in the terminal. Only the live site sends for real.
- **Another address:** confirm it in Cloudflare (Compute → Email Service → Email Routing → Destination addresses), then change `TO` in `src/lib/skjema.ts` and `send_email` in `wrangler.jsonc`.
- **What the free plan can't do:** send to the visitor (a copy, a receipt). That needs Workers Paid.
- The settings in Cloudflare's dashboard that it needs are in the table under "The address".

## The sign-up form

A course's "Meld deg på" (and "Sett meg på venteliste" when it is full) leads to the sign-up form: the form they have been using, Kulturkammeret's key-card contract, with its fields, guidelines and photo question as they were in the mockup (`MOCKUPS/pamelding.html`). It sends itself like the short form: Send hands it to `/skjema/pamelding`, the server code checks it and e-mails it to post@, laid out to be printed, and the young person is sent on to "Takk!" (`/kurs/pamelding/takk/`) or "Ikke sendt" (`/kurs/pamelding/ikke-sendt/`). It is finished at the office when they come: they sign it there, and so does a guardian for anyone under 18 (and, under 15, for the photo consent). Christopher, 2026-12-02. With no course, or with sign-up closed, the buttons lead to the short form instead.

- **Where it is:** `/kurs/pamelding/`, built only while the course is published and can be joined (`src/pages/kurs/[skjema].astro`), and always as a hidden copy, `/kurs/forhandsvisning/pamelding/`, which the hidden course page's buttons lead to and the automatic checks test (`checks/pamelding.spec.ts`). A send from the hidden copy reaches post@ marked TEST. Both are kept out of search results and the sitemap. One page for both: `src/components/course/SignupForm.astro`.
- **The rules and the e-mail:** `src/lib/pamelding.ts`, used by both the page and the server code. Under 18 (counted on the day it is sent, in Norway's calendar), a guardian's name, phone number and tick are needed; without scripts the guardian's tick is always shown, and the server turns away a minor without one ("Ikke sendt" says why). A guardian's details are not kept for anyone 18 or over. The e-mail prints only what applies, with lines to sign: the young person, a guardian (under 18), a guardian for photos and film (under 15), and whoever takes it in.
- **The course in the e-mail:** the page names it in a hidden field ("Vinterkurs 2027, 22.–26. februar"), as the course form has it when the site is built.
- **Not online:** the two documents the paper form also names, "reglement for utleie" and "branninstruks". They are read and signed at the office; the tick covers the guidelines shown in the form. With the documents as files, they can be linked and the tick can name them again.
- **Sending, spam, "not now", trying it:** as for the short form, above, with the same sender, the same limit per address and the same retries.

## The notice

When a save from the editing tool is stopped (a template from "Start fra en mal" included), by a check or by a failed upload, post@ gets an e-mail in Norwegian within a few minutes: which form, when, who saved it (when GitHub knows), why in plain words, and what to do, with a link to the run on GitHub at the bottom for whoever looks after the code. No e-mail means the save went live. Pushes of code get no notice: GitHub e-mails whoever pushed.

- **How:** after a failed run on `main`, GitHub's step "Varsle" (`.github/workflows/sjekk.yml`) runs `.github/varsel.ts`. It works out why: a picture that isn't there (the build's "No picture at …"), a page too heavy, an accessibility finding or a broken link (from the checks' results, `test-results/sjekk.json`), or a failed upload. Anything else is "annet": "send this e-mail to whoever looks after the code". It hands that short report to the server code at `/varsel`, which writes the e-mail and sends it the same way as the short form, from `varsel@nettside.filmlabung.no`. The reasons and the Norwegian text: `src/lib/varsel.ts`.
- **The key:** only GitHub can send a notice. It must show a key, `VARSEL_NOKKEL`, which is a secret in two places and never in the code: on Cloudflare (`npx wrangler secret put VARSEL_NOKKEL` in SITE/, which asks for it) and on GitHub (Settings → Secrets and variables → Actions → `VARSEL_NOKKEL`). A new key: make one (`openssl rand -hex 32`) and put the same one in both places. Without the key on GitHub, the step is skipped.
- **Trying it on the Mac:** break something on purpose (a photo name in a content file), run `set -o pipefail; npm run check 2>&1 | tee sjekk.log`, then `LAGRING='Update src/data/om-oss.json (via Pages CMS)' LAGRET=2026-01-01T12:00:00Z KJORING=https://github.com/ node .github/varsel.ts`. Without the key it prints the e-mail instead of sending it. Put the content file back afterwards.
- **Who gets it:** post@ only, the one address confirmed in Cloudflare. Anyone else needs their address confirmed there first (Compute → Email Service → Email Routing → Destination addresses), then added to `send_email` in `wrangler.jsonc` and to the code.

## The editing tool

Editors change the content in [Pages CMS](https://app.pagescms.org), a free service that shows each content file in `src/data/` as a form. Nothing of it runs on the site. Its settings are in `.pages.yml`.

What happens when an editor saves:

1. Pages CMS writes the content file and commits it to `main` on GitHub ("Update src/data/kurs.json (via Pages CMS)").
2. GitHub runs the automatic checks.
3. If they pass, GitHub uploads the site to Cloudflare, a couple of minutes after the save. If one fails, nothing is uploaded and the site stays as it was: look for the red cross next to the commit on github.com.

The forms cover: Åpent studio's days and hours, events and closed days, the course pages, the photos on Hjem, the films' texts, Om oss, the supporters, contact and address. Left out on purpose: the menu, the headlines and texts on Hjem, the film files, Personvern and Tilgjengelighet.

Setting it up (once):

1. Sign in at app.pagescms.org with a GitHub account that owns the repository, and install its GitHub App on this repository only.
2. Invite each editor by e-mail (the repository's "Collaborators" page in Pages CMS). An editor needs no GitHub account.
3. Give GitHub the keys to upload. In Cloudflare: My Profile → API Tokens → Create Token → the template "Edit Cloudflare Workers". On GitHub: the repository's Settings → Secrets and variables → Actions → New repository secret, twice: `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (shown by `npx wrangler whoami`). From then on every push to `main` that passes the checks is published, also a push from a Mac.

When changing `.pages.yml` or a content file, keep these in step:

- A form writes only the fields listed for it. In a list (events, team, films) a field that is not listed is lost on the next save. Outside lists, what a form does not mention is kept (`merge` is on).
- Pages CMS leaves out whatever is empty: an event without an end date has no `end`, a file without events has no `events`. The code must cope with a missing value; for what is on, `tidy()` in `src/lib/aktiviteter.ts` does.
- A new field needs three things: the field in `.pages.yml`, the value in the content file, and the code that shows it.

## The course page

Three forms in the editing tool decide `/kurs/`. "Kurssiden: hva vises" (`src/data/kurssiden.json`) is the switch; "Kurssiden: mellom kursene" (`src/data/mellom-kursene.json`) and "Kurssiden: kurset" (`src/data/kurs.json`) are the two pages it can show. The switch starts on "Ingenting ennå": until an editor picks a page, the site is as it was before the course page was built.

| The switch | `/kurs/` | The menu's "Kurs" | The rest of the site |
|---|---|---|---|
| Ingenting ennå (`none`) | Not built ("not found") | Hjem's Kurs section (`/#kurs`) | As without a course |
| Siden mellom kursene (`between`) | The page between courses | `/kurs/` | As without a course |
| Kurset (`course`) | The course page | `/kurs/` | The course is in Kalender and among Hjem's tickets; while its sign-up is open or full, Hjem's Kurs section, the top film's button and the header's "Bli med" lead to it |

Both pages can always be seen, whatever the switch says, at `/kurs/forhandsvisning/mellom-kursene/` and `/kurs/forhandsvisning/kurset/`, under a strip that says whether `/kurs/` shows it. `/kurs/forhandsvisning/` says what `/kurs/` shows now and leads to both. This is the editors' sandbox: not in the menu or the sitemap, and search engines are asked to leave it out. Anyone who has the address can open it; it is unlisted, not secret.

Both pages are built the same way (`src/components/course/CoursePage.astro`): the first screen in one of four looks, all from the course page preview of 2026-11-27: Filmplakat (`FilmPoster.astro`), Kinoskilt (`CinemaSign.astro`), Ramme and Flyer (`FrameTop.astro`, on `Frame.astro`). Under each sits `SignUp.astro`: the course's sign-up or, between courses, the button to the short form and Åpent studio's days. The page between courses has no dates and no sign-up, and its sign says "Kommer snart" where the course's says "Vises nå". The two forms share their top and look (the components `toppen` and `utseende` in `.pages.yml`). Under the first screen come the parts (below).

- **Course colour.** Five, each readable on black and each readable with black text on it (`COLOURS` in `src/lib/kurs.ts`). It is `--accent` on the course page: the buttons, the coloured line of each headline, the details. Everywhere else `--accent` is FilmLab orange, and the header and footer stay orange on the course page too.
- **Heading style.** Block letters, spray or typewriter. The two extra fonts (`astro.config.mjs`) are loaded by the course page only, and only the one chosen.
- **The name.** As big as the look allows, and smaller when its longest word would not fit across a phone (`--n`, the word's length, and `--cw`, the style's letter width). The form refuses names over 22 characters; no name can make the page wider than the screen.
- **Signing up.** "Meld deg på" and "Sett meg på venteliste" lead to the sign-up form (below, "The sign-up form"); on the hidden course page, to its hidden copy. "Stengt" leads to the short form.
- **The share card.** Made from the first screen's picture when the site is built, 1200 × 630: a photo cut around its focus point (to the nearest of nine positions), a flyer's top band. A picture smaller than that is not enlarged.
- **Mistakes.** One that would break a page (no name or headline, no first day, the last day before the first, no picture or no description at the top) stops the build, but only in the page `/kurs/` shows, with a message saying which: "The course form (src/data/kurs.json): …". A save with it never goes live, and post@ gets the notice. It can't name the mistake yet, so it asks for the e-mail to be passed on. A picture that isn't there stops it as anywhere else ("No picture at …"), and the notice names the picture. On the hidden pages the same mistakes are listed in Norwegian instead of the page, so a draft never stops anyone's save.
- **The draft stays out of the scripts.** Kalender and Hjem's tickets get the published course as data in the page (`data-kurs`); a script that runs in the browser never imports `src/lib/kurs.ts`.

To try a look on the Mac: change `src/data/mellom-kursene.json` or `src/data/kurs.json`, run `npm run dev` and open `/kurs/forhandsvisning/`. The automatic checks test both hidden pages at every save, and `/kurs/` when it is built, as the files have them; the other first screens were tried by hand when they were built (DECISIONS.md, 2026-11-27).

### The parts

Under the first screen, each course page is built of parts, "Delene på siden" in both forms: one list, the component `delene` in `.pages.yml`, so a kind of part added there is in both forms. Editors add, move, hide and remove parts; the page follows the list's order. The kinds (KURS_PLAN's K3, batches 1 to 4), each with its looks, all from the course page preview (K1):

| Kind | Looks | Worth knowing |
|---|---|---|
| Tekst | Vanlig, Stor ingress | |
| Fakta | Merkelapper, Filmklapper, Store tall | The facts come from the course form (the page between courses: its age and price), so they are typed once. Store tall shows only what has a number; with none, the labels |
| Program | Liste, Dagsplan, Klippetidslinje, Ukeplan | One list of days for all four looks; a day without a date is "Dag 1". Dagsplan shows one day at a time (the buttons); without scripts every day, one under the other |
| Bilder | Store bilder, Kontaktark, Tørkesnor, Plakatvegg, Stillbilder med tekst | One to twelve photos; a tap opens one large |
| Hvem leder kurset | Castingbilder, Kort, Rulletekst | Someone on Om oss is found by name (the first name is enough) and their portrait is cut around the face measured there (`aroundFace`, `src/lib/bilder.ts`); anyone else is a guest, with a photo of their own or an empty frame. Always the link to Om oss |
| Sitat | Enkel, Anmeldelse med stjerner | The page sets the quote marks; the big look takes the page's heading style |
| Spørsmål og svar | | |
| Oppfordring | Enkel, Kinobillett | The button and the line about the sign-up are the course's own. On the page's colour: the black button (A) or the outlined one (B) |
| Spraytekst | Sprayet, Sprayet med drypp, Sjablong | No frame of its own: it lies across the edge between the parts around it (`Spray.astro`), coloured by what it lies on so it can be read; side, tilt and size are its own switches |
| Sted og oppmøte | Med video, Med bilde av døra | The place and its map link come from the course form. The film shows the way to Kulturkammeret |
| Tittelkort | Blokkbokstaver, Sprayet | Big words, as at the start of a film or as a chapter card. Blokkbokstaver whatever the page's heading style; "Foto bak" puts a photo behind |
| Løpebånd | | Words gliding past (`Ticker.astro`): a band with no headline or height of its own, its own size switch. Moves only with scripts and on screen, can be stopped, still for "less motion" |
| Nedtelling | Store tall, Filmstart 5-4-3-2-1 | Counts to the first day, the deadline or the last day (the premiere, at the part's own time), from the course form (`target` in `deler.ts`), on the visitor's clock. Without scripts or once passed, the date in words. No date (the page between courses): it waits, marked |
| Side om side | | A photo beside the words; on phones the photo first. Waits until a photo is chosen |
| Manus | Manusside, Regissørens kopi, Skrives nå, Undertekster | One line per row, each of a kind (Scene, Handling, Rolle, Anvisning, Replikk, Overgang), laid out as a screenplay; scenes numbered by themselves. Regissørens kopi adds each line's pencil note and mark. Skrives nå types itself once when scrolled to (`script/Typing.astro`). Undertekster shows the lines said as subtitles over the part's own photos, or on black (`script/Subtitles.astro`) |
| Hva du får prøve | Rollekort, Crewpass, Utstyrsliste, Gaffateip | Two lists in every look's form: the jobs (Rollekort, Crewpass) and the gear (Utstyrsliste, Gaffateip). Crewpass turns over when tapped (`crew/Passes.astro`); Utstyrsliste ticks itself when scrolled to (`crew/GearList.astro`) |
| Film fra oss | Kinosal, VHS | One of the films in Filmer, typed by its title; one not found waits. Its silent loop plays on the screen (`LoopControl.astro`; phones get `slug_loop_liten.mp4`); "Se hele filmen" plays the whole film there, with sound. Its own dark hall: only Inngang |

- **How a kind is built.** `src/lib/deler.ts` reads what the tool stored (`readParts`): it fills in the standard choices, accepts missing fields and unknown values (old saves keep working), and names the kinds, looks and switches in Norwegian as the form does (`KINDS`, `VIEW`, `SPRAY`). Each part is drawn in one shared frame, `parts/Section.astro`, and its kind's own file (`Text.astro`, `Facts.astro`, `Programme.astro` …); a look with a script or a font of its own has a file of its own (`photos/`, `programme/`, `people/`, `place/`, `SprayDrips.astro`), so its script reaches only pages that use it. `parts/Parts.astro` lays them out in order and hands each the page it is on, for what the page already knows (facts, sign-up, place, the picture for "Foto bak").
- **Fonts.** Six extra fonts belong to the course page: spray and typewriter (also heading styles), stencil (Sjablong, Crewpass, Gaffateip), handwriting (Castingbilder, Regissørens kopi, Utstyrsliste), marker pen (Gaffateip) and a video recorder's letters (VHS). `fonts()` in `deler.ts` says which the parts need; the page lists only those (and fetches the heading style's first). A browser fetches a font as soon as any text it draws uses it, so each part is drawn only when the visitor scrolls near it (`content-visibility: auto` in `Section.astro`): a look's font then waits until its part is near, and only what is on the first screen counts towards its 300 kB. Measured 2026-12-02 on a phone: course pages 120–175 kB (the catalogue page, with every font, 175; before, 294). The accessibility check draws every part before it scans (`checks/tilgjengelighet.spec.ts`), as it can't read colours on a part not drawn yet. Keep fonts few and light all the same (the handwriting font has one weight: each is 51 kB).
- **The frame ("Visning" in the form).** Bakgrunn (black, darkroom red, the page's colour, white, a photo behind, darkened), each with text colours of its own so words stay readable (`--fg`, `--mut`, `--ln`, `--quiet`, `--a` and `--on-a`, in `Section.astro`); Størrelse på overskriften (three fixed steps); Høyde; Inngang (none, fade in, slide up, "fremkalles": photos come up out of blank paper); for Bilder also black-and-white or colour, and film grain. Each kind takes the switches the preview gave it (`KINDS[…].view`); one it doesn't take keeps its standard. Entrances move only opacity and position, play once when scrolled to, and nothing waits hidden without scripts or for visitors who ask for less motion.
- **The form.** Every part's form has the same order: Vis på siden, Utseende, the words and photos, then Visning. Folded, the list reads like a table of contents, "3. Vises · Lurer du på noe?", with a tag naming the kind: the tool prints stored values as they are, so "Vis på siden" stores the words Vises and Skjult, and every kind keeps its main line in `title`. The headline field takes one line per line on the page; the last line gets the colour.
- **Waiting for something else.** Side om side waits for its photo and Nedtelling for a date to count to, the same way: marked on the hidden pages with what they wait for, left off the page `/kurs/` shows.
- **Placeholders.** New parts and templates start with starting words in brackets, "[Skriv svaret her]": text still to be written, which visitors never see. What counts is the starting words themselves (`STARTING` in `deler.ts`), with or without their brackets, also with something typed beside them ("[Skriv teksten her]434"); anything else an editor writes is written, and the page takes the brackets off what it shows, so words typed inside the brackets ("[Bling bling blaow]") show without them. A new starting text must go into `STARTING` (a test reads every one in `.pages.yml` and the templates). In a list (questions, photos, days, people) only that item is left out, question and answer both (Christopher, 2026-12-01); anywhere else the whole part is; a list with nothing finished leaves the part out. On the hidden pages the waiting parts and items are shown with "Vises ikke ennå", and a list under the strip names them, numbered as in the form, with any hidden part.
- **Mistakes.** The form refuses what it can (a photo without a description, too many characters). A photo without a description or a picture, from a hand edit, stops the build only in the page `/kurs/` shows, as for the first screen; on the hidden pages it is listed instead, and so is any picture that isn't there (photos, a guest's portrait, a day's clip, the door). A name in Hvem leder kurset that isn't on Om oss is only listed: it shows as a guest.
- **What moves.** Only position and opacity, never sizes or filters (the Iris lesson); nothing runs off screen; anything that moves for over five seconds can be stopped (Rulletekst, Løpebånd, Undertekster, Skrives nå, Film fra oss's loop); everything stands still for "less motion", and without scripts the page shows it all at once (every day of Dagsplan and Klippetidslinje, the credits as a list).
- **The door film** (Sted og oppmøte): `public/video/hvordan-kommer-du-hit.mp4`, 540 × 960, 5.3 MB, made from the 37.7 MB original in VIDEO_FOTO; nothing is fetched until it plays, and its still (`src/assets/film/hvordan-kommer-du-hit.jpg`, 0:08) only when it comes near the screen. Its chapters are in `parts/place/DoorVideo.astro`, read off the film frame by frame: a new film needs new ones. The chapter buttons jump to the part asked for ("The films", below).
- **Photos open large.** Each photo is a link to a 1600 px copy of itself; a script opens it in the browser's own dialog (Esc, the keyboard kept inside, focus back to the photo afterwards). Without scripts the link shows the picture. Each look's `sizes` matches its frames, so a phone fetches the copy it needs.
- **The catalogue page**, `/kurs/forhandsvisning/alle-delene/` (`alle-delene.astro`, content in `src/data/katalog.json`): every part in every look, every background per kind, and the hard cases (one photo and twelve, a tall photo, the longest words the form allows, empty optional fields, placeholders, two parts with the same headline, a guest without a photo, a week without dates, Spraytekst over dark and light parts). Fakta, Oppfordring and Sted og oppmøte show the course from its form. A Spraytekst shares one block of captions with the parts either side of it, so it lies across the edge between parts here too. The automatic checks test it at every save, so every look is tried even when no page uses it; the build stops if the catalogue leaves a part out. It is also the address for phone checks, and where editors can browse the looks.

Adding a kind of part: its reader in `deler.ts` (and tests), its file in `parts/` (a look that needs a script or a font gets a file of its own, so they reach only pages that use it; a new font also goes in `astro.config.mjs` and in `fonts()`; a script is a custom element, below), one line in `Parts.astro`, its block and form in `.pages.yml` (same order and words as the others), an example of every look in `katalog.json`, and, with a script, a line in `checks/delene.spec.ts`.

### The parts' scripts

Every script on the course page is a custom element, the web's own self-starting component (as Astro recommends): `<part-ticker>` and the rest. It starts whenever its part appears on a page (`connectedCallback`), and when the part is removed it ends everything it started (`disconnectedCallback`): its listeners, observers and timers, and a film that plays. So Klipperommet can swap one part into a page that is already running, and take one out, without reloading it. For visitors nothing changed: on a page that loads, each starts where the old script did.

- **The pattern.** One class per file, named after it; the element is named `part-` and the file's name (`programme/Timeline.astro` is `<part-timeline>`), and the film's pause button is `<loop-control>` (`LoopControl.astro`, also on Hjem). Each holds one `AbortController` (`#off`): every listener is added with its signal, and observers and timers end on it; the three that only watch (the entrance, Utstyrsliste, the drips) disconnect their observer instead. A part put back on the page starts from the beginning.
- **Which element.** Where the script worked on a plain `<div>`, that `<div>` became the element (with `display: block`, which a `<div>` has by itself). Where it worked on something that means something to screen readers (a list, a figure, a paragraph), or on several things, the element wraps them and takes no place of its own (`display: contents`): `<part-photos>`, `<part-passes>`, `<part-door-video>`, `<part-spray-drips>`, `<part-typing>`, `<loop-control>`. Every part's entrance is `<part-inngang>` (`parts/inngang.ts`): the box inside the part that appears.
- **Where Astro puts them.** A kind's script is in the page once, inside the first part of that kind; the element starts every part of the kind. A script that runs twice stops at `customElements.define`, which takes a name once: Klipperommet must add a kind's script only when the page doesn't have it yet.
- **The check**, `checks/delene.spec.ts`, on the catalogue page at phone size: every part starts; and one part of each kind (a look that moves, where there is one), taken out of a page with every other part gone, leaves nothing of its own running, counted from before the page's first script (timers, animation frames, what observers watch, listeners), and starts again when put back, both as a fresh copy from the page's HTML and as itself.

### The templates

Both course forms have a button, "Start fra en mal": the editor picks a template, and a minute or two later the form's "Delene på siden" are the template's parts. Everything else in the form stays (the top, the look, the course's facts). What was in the list before is gone from the form (Git still has it). Each template can be seen first at `/kurs/forhandsvisning/mal-<name>/`, on the page it is made for, with that page's own top and facts: what pressing the button now would give. `/kurs/forhandsvisning/` lists them.

| Template | In the form | What it is |
|---|---|---|
| Mellom kursene (`mellom-kursene.json`) | Kurssiden: mellom kursene | The page between courses as it started (2026-12-02): filled in where the site already knows (what a course is, from Hjem; the facts; the way to the studio and the phone number; the short form), and in brackets what only the editor can write (a quote, the answers to three questions) |
| Ferieuke (`ferieuke.json`) | Kurssiden: kurset | A week-long course told in full: text, the clapperboard, the days, a Spraytekst, the people, a review, questions, the way there and the cinema ticket |
| Kort og enkelt (`kort.json`) | Kurssiden: kurset | Only what is needed: text, the facts, two questions and the button |

A template is the list of parts exactly as the tool stores them. Words only the editor can write are in [square brackets], so nothing a template brings goes live before it is written; no template picks photos (photos are chosen with the team, never guessed).

- **How.** The button is a Pages CMS "action" (`actions` under each course form in `.pages.yml`), which starts the GitHub workflow `.github/workflows/mal.yml` on the branch the tool has open, with what Pages CMS sends: the template's name, the form, who pressed. Its first job runs `.github/mal.ts` (`apply` in `src/lib/maler.ts`), commits the file as a save from the tool would be named ("Update src/data/kurs.json (via Pages CMS)", the body naming the template and who pressed), and pushes. Its second job calls `sjekk.yml` with that new commit: a commit pushed by a workflow doesn't start other workflows (GitHub's rule), so without the call nothing would be checked or uploaded. So the button's run in the tool turns green only when the template has passed the checks, and, on `main`, gone live; a template the checks stop gets the same notice to post@ as a stopped save.
- **Safety.** Pages CMS's docs: treat all it sends as typed by whoever pressed. It reaches commands only as environment values, never written into them; only a template from the fixed list (`TEMPLATES`), in the form it is made for, and only the two course files are accepted (tested); only the first job may write to the repository; the upload keys are handed only to the called checks, as in a push. The run can't be stopped halfway from the tool (`cancelable: false`), which would leave the parts saved but not checked.
- **Two at once.** If a save comes in between pressing and pushing, the template goes on top of it (one try; if that fails, the run fails, nothing changes, and pressing again works). If a save arrives while the template's checks run, the newer run takes over (the runs on a branch share one queue), checks both, and puts both live; the button's run then shows as cancelled. Unsaved changes in the open form: the tool shows both versions, field by field, when it is saved.
- **Adding a template.** Its file in `src/data/maler/` (`name`, `about`, `for`: the form's name in `.pages.yml`, and `sections`), one line in `TEMPLATES` (`maler.ts`), and one option under that form's button in `.pages.yml`, its label "<name>: <about>". `maler.test.ts` checks that the options and the templates agree, that every part is read in full, and that every value keeps to the form's rules (`src/lib/regler.ts`: offered choices, lengths, required fields, no unknown fields), so the tool can always save a form after the button.
- **Limits.** GitHub starts a workflow from a button only if the workflow's file is on the default branch (`main`), so a change to `mal.yml` can't be tried from a branch: try `.github/mal.ts` on the Mac (below), and the button after the merge. What Pages CMS sends includes the whole form, and GitHub takes at most 65,535 characters: a form holding all 46 parts of the catalogue page comes to about 58,500, so a real course page is far from it.
- **Trying it on the Mac:** `PAYLOAD='{"inputs":{"mal":"kort"},"context":{"name":"kurs"}}' node .github/mal.ts` changes `src/data/kurs.json` as the button would; `git checkout src/data/kurs.json` puts it back.

## Klipperommet

The on-page editor for the course page, at filmlabung.no/klipperommet/, built one module at a time after the plan in PROJECT_NOTES (KLIPPEROMMET_PLAN_2026-12-03.md). Built so far: its engine (module E1), the parts' scripts made to start by themselves (E2, "The parts' scripts" above), the room (E3, "The room" below) and the parts in it (E4, "The parts in the room" below), drawn one part at a time ("Time, and one part at a time" below), and its door and key (E5, "The door and the key" below): the login, and saving. It is off unless switched on, and nothing of it reaches visitors' pages.

- **Drawn on request.** Every page is still made when the site is built, except `src/pages/klipperommet/[side].astro`, which Astro draws on Cloudflare when asked, through its Cloudflare adapter (`astro.config.mjs`). `worker/index.ts` stays first in line and hands Astro only `/klipperommet…`; Astro's server code is loaded only then.
- **A draft in, the page out.** A POST to `/klipperommet/kurset/`, `/klipperommet/mellom-kursene/` or `/klipperommet/alle-delene/` with a content file as the editing tool stores it (`kurs.json`, `mellom-kursene.json` or `katalog.json`, as JSON) answers with that page, drawn by the hidden pages' own files: what its hidden page will show once the draft is saved. Photos come as their original files, through `/klipperommet/bilde`. `checks/klipperommet.spec.ts` holds it to that.
- **The switch.** The whole address, with and without the slash, answers "not found" unless the setting `KLIPPEROMMET` says otherwise. It is off by default. `on`: on, behind its door ("The door and the key" below); on Cloudflare it is a secret (`npx wrangler secret put KLIPPEROMMET`), because a plain variable set in the dashboard is removed by the next upload, and deleting it switches the editor off. `local`: the copy on the Mac, with no door and no saving: `npm run preview -- --var KLIPPEROMMET:local`, then e.g. `curl -X POST -H 'Content-Type: application/json' --data-binary @src/data/kurs.json localhost:8787/klipperommet/kurset/`. For `npm run dev`: a file `.dev.vars` in SITE/ with the line `KLIPPEROMMET=local` (kept out of Git); delete it before `npm run check`, whose test copy must have the switch off.
- **What the build puts online for it.** The original of every photo (in `dist/client/_astro/`, linked from no page), one stylesheet, and the room's script and stylesheet (also linked from no public page). Everything else is byte for byte as before the adapter: `node checks/uendret.ts` builds main and this version from scratch and lists every file that differs. Rerun it whenever a change should leave the public site as it is.
- **In `npm run dev`** nothing is built, so the server code hands Astro everything it doesn't answer itself, as before the adapter (every page, its photos, the "not found" page); the photo address stays open there.
- **Time, and one part at a time.** Cloudflare's free plan allows 10 ms of processor time per request. Measured on Cloudflare 2026-12-03 (DECISIONS.md): a real course page took 3–4 ms to draw whole (worst 17), the catalogue page 27 ms (worst 73), and after a while Cloudflare began refusing the catalogue page. Every part adds to it, so the room has only the parts that changed drawn (Christopher's choice, 2026-12-03). Measured on Cloudflare with that (DECISIONS.md): a change on the real course page takes 4 ms (worst 26, 1 of 31 over 10), on a page with 74 parts 7 ms (2 of 26 over). The answer names each part's fingerprint, in order, in a second header (`Klipperommet-Avtrykk`): 16 characters of a SHA-256 of everything the part is drawn from (the part with its number in the form's list, the page's own fields, what lies over and under a Spraytekst, and the build of the site, `BYGG` in `astro.config.mjs`). A POST that names the fingerprints the room already has (`Klipperommet-Har: …`) gets the page with each of those parts left out and an empty `<template data-behold="its fingerprint">` in its place (`kept` in `Parts.astro`); everything else on the page is drawn as always. The catalogue page is always drawn whole: the room doesn't edit it. Anything new that a part is drawn from in `Parts.astro` must go into its fingerprint (`src/pages/klipperommet/[side].astro`), or the room would keep an old drawing of it.

### The room

`/klipperommet/` (`src/pages/klipperommet/index.astro`; its script is `src/components/klipperommet/`). To try it on the Mac: `npm run preview -- --var KLIPPEROMMET:local`, then `http://localhost:8787/klipperommet/`.

- **What it shows.** The course page or the page between courses ("Kurset", "Mellom kursene" in the bar), drawn from a draft by the drawing address above, in a frame: 390 px wide in a phone's frame ("Mobil", the standard) or as wide as the room allows ("PC"); on a phone, the phone's own width. The hidden pages' strip is taken off; their list of what visitors don't see yet stays. As in the course page preview K1: a white tool layer, a blue mark on each part (its number in the form's list, its kind, "Endre"), and "Hele siden" for the page's own fields (the course's facts, the top, the colour and headings).
- **The draft.** Each page starts from its content file as saved now (on filmlabung.no the latest save on GitHub; on the Mac the file as it was when the site was built), or from her draft kept in the browser ("The parts in the room" below). One per page. What the room hands back, and draws, is the file's text: unchanged, the file exactly as it was; changed, laid out as the editing tool lays out its files (two spaces, a line at the end), so only what she changed differs. A field emptied is stored as `""`, not left out, so it keeps its place in the file.
- **The panel** (`panel.ts`) is made from the form: `.pages.yml`, read at build (a small plugin in `astro.config.mjs`) and put together by `form()` in `src/lib/regler.ts`. Each part's fields in the form's order and words, with its help texts; every choice as buttons (radio buttons in a named group); a group's fields together under its name ("Visning", "Bare for Filmplakat"); a list's items folded under the form's own summary line, with Legg til and Fjern as far as the form's limits allow. A field added to `.pages.yml` appears by itself. What the form would refuse is said at the field as she types (`breaks` in `regler.ts`, in Norwegian); a folded item that holds one says "Må rettes". On phones a sheet from below, on wide screens a column on the right. Not in it yet: picking photos (module E6: a photo field shows its file).
- **The page follows.** `draw.ts` is the only place that asks the server: after 400 ms without a change it sends the whole draft, never more than one request at a time (a draft changed meanwhile waits, and only the newest goes), and not a draft the frame already shows. With the draft go the fingerprints of the parts on the page it drew before ("Time, and one part at a time" above), and the parts the server left out are put back into its answer from that page, so the room is handed the whole page exactly as the server would draw it; the first drawing of each page is whole. Its scripts come out each once and none lost: a part kept may bring a script the page already has, and a part gone may take one that the parts kept still need, which is put back at the end of the course page, so the page also runs written into a new frame. A drawing Cloudflare turns away (503, over its time) is asked for again after 1 and then 3 seconds, unless a newer draft is waiting, which goes instead. The answer names the parts it shows in a header (`Klipperommet-Deler: 1 2 4`, their numbers in the form's list; a hidden or empty part isn't drawn), for the marks. `swap.ts` then compares the new drawing with the page in the frame, element by element under `<main>` and under the course page (the list, the top, each part), as HTML without scripts: the longest run of elements that are the same, in the same order, stays the very same elements, so a film playing in one plays on; what changed, or moved, is replaced by its new copy, which starts by itself ("The parts' scripts"). The colour and heading style are the course page's own attributes, changed in place. Scripts are taken out of the copies, and a script the page hasn't run yet is added once (a second `customElements.define` throws); a font the page didn't have is added to its head.
- **The frame.** Each page opened gets a new frame, and the drawing is written into it (`document.open`, `write`): so the page has the room's own address (a frame filled with `srcdoc` has none, and Oppfordring's share script stops there), and each kind's script defines its element once. A link that would lead away from the page does nothing in the room; a link within the page scrolls to its place. A draft the page can't be drawn from (no name, a photo without a description: the hidden page's "Noe mangler") leaves the last page in the frame, and the bar says what is missing.
- **Not yet.** Photos (E6).

### The parts in the room

Module E4: "Delene" in the bar opens the list of the page's parts; Angre and Gjør om sit beside it. The calls and why: DECISIONS.md, 2026-12-03.

- **The list** (`parts.ts`): a row per part, as K1's form has it: its grip (⋮⋮), number, kind and headline, "Skjult" on one that is hidden, ↑ and ↓. A row opens its part. Under it, "Legg til en del" and "Start fra en mal".
- **Adding.** The gallery is the form's: every kind of "Delene på siden" in `.pages.yml`, each look a button, with the form's words about them, and a link to the catalogue page that shows them all. The new part goes at the end, as in the form, with the starting values the form gives a new one (also inside "Visning"), in the look picked; its panel opens and the page scrolls to it.
- **Hiding.** "Vis på siden" is the first field in each part's panel, as in the form. A part not on the page (hidden, or with nothing to show yet) is a striped band in the frame where it would be, with its mark ("Skjult" or "Vises ikke"), as in K1: the drawing leaves it out, so the room puts the band there itself (`mark()` in `room.ts`).
- **Moving.** "Flytt opp" and "Flytt ned" in the part's panel ("Plass på siden", K1), ↑ and ↓ in the list, or dragging a row by its grip (pointer events: a mouse, a finger or a pen; the rows around it make way, and the page follows when it is let go). The keyboard stays on the button it pressed, at the part's new place. Nothing is drawn while she drags. A part moved is the only one put in anew (`swap.ts`), so it starts from the beginning and the rest of the page stays as it was.
- **Removing.** "Fjern delen" at the foot of the part's panel. No question first: Angre brings it back, and the keyboard is put on Angre.
- **Templates.** "Start fra en mal" lists the templates made for this page's form (`TEMPLATES` in `src/lib/maler.ts`, handed over by the room's page). Picking one draws the page with the template's parts and her own top, look and facts, without marks; nothing in the draft changes. "Bruk malen" puts the parts in the draft, as the form's button does (only the parts change); "Tilbake" goes back to her own parts. The drawing already in the frame is kept for "Bruk malen", not asked for again.
- **Angre and Gjør om** (`history.ts`), one history per page, for everything above and every field: each step holds the draft from before, a few words for the note ("Angret: 2 · Fakta: «Vis på siden» Skjult."), and the panel to show where it happened. Her typing in one field is one step, from her first letter until she leaves the field. Cmd+Z and Cmd+Shift+Z (Ctrl+Z, Ctrl+Y) are Angre and Gjør om anywhere in the room and the page, except in a text field, where they are the field's own, as in any field; the draft follows the field. At most 100 steps back. The history is not kept over a reload.
- **The draft kept** (`draft.ts`), in localStorage on the room's page only, one per page (`klipperommet:kurset`, `klipperommet:mellom-kursene`), with the version of the content file it began from. Kept while it differs from the page as saved, forgotten when it is the same again. A reload or a closed tab brings it back, and a note says so. Where the browser keeps nothing (a private window), the room works the same, and the draft lasts until the tab is closed.
- **Saved elsewhere since.** A content file's version is git's own name for its content (`git hash-object`): GitHub's "sha" on filmlabung.no, made by the room's page on the Mac. A kept draft that began from another version than the page's now gets a warning in the bar, and so does a draft Lagre was refused for ("The door and the key" below): "Behold utkastet", which a save then puts in place of the page saved elsewhere (the warning says so), or "Begynn fra den lagrede siden" (Angre brings the draft back). The check is `savedSince` in `draft.ts`, the one place it is decided. Each draft remembers the version a save would replace (`base`): where it began, or the newer one she chose to replace at the warning, or the one her last save made. Angre doesn't change it.

### The door and the key

Module E5: who may come in, and saving. The calls and why: DECISIONS.md, 2026-12-03.

- **The door: Cloudflare Access.** An application in Cloudflare Zero Trust ("Klipperommet", under Access → Applications) covers `filmlabung.no/klipperommet` and `filmlabung.no/klipperommet/*` (the wildcard doesn't cover the address without the slash). Its policy lets in only the addresses on its list, each with a code sent to it by e-mail (One-time PIN). Free for up to 50 people; Cloudflare asks for a payment card even so.
- **The door checked again** (`src/lib/tilgang.ts`, called in `worker/index.ts` for every request): Access hands on its token with each request it lets through (`Cf-Access-Jwt-Assertion`). It must be signed with one of Access's public keys for our team (`https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`, kept an hour), be made by our team for our application (its AUD tag), be in date, and name an address on our own list. Anything else gets "Ingen tilgang til Klipperommet." (403). So if Access were switched off or set up wrongly, the door would still be shut.
- **The key: a GitHub App** owned by the FilmLab-Ung organisation, installed on this repository only, with Contents (read and write) and Checks (read). The server signs in as the app with its private key and is given a key to the repository for an hour (`src/lib/github.ts`), asked for this repository and those two permissions only. Not tied to anyone's own account.
- **The settings.** In `wrangler.jsonc`, not secret: `ACCESS_TEAM` (the team's name, as in `<team>.cloudflareaccess.com`), `ACCESS_AUD` (the application's AUD tag, on its page in Access) and `GITHUB_APP` (the app's Client ID). Secrets on Cloudflare, never in Git (`npx wrangler secret put NAME`): `KLIPPEROMMET` (`on`); `REDAKTORER`, who may edit, written as e-mail programs write it, `Bilge <address>, Christopher <address>`, where the name is what a save is signed with; and `GITHUB_NOKKEL`, the app's private key, the file GitHub gives as it is (`npx wrangler secret put GITHUB_NOKKEL < the-file.pem`).
- **What the room starts from.** On filmlabung.no the latest save of each page on GitHub, with its version, so a page saved in Pages CMS a minute ago is what she sees. If GitHub can't be reached, the room says so instead of showing an older page.
- **Lagre** (`src/pages/klipperommet/lagre.ts`; its rules in `src/lib/lagring.ts`). Taken only from the room's own page (its Origin) and as JSON. Who saves is read from the token again. The draft is checked again by the form's rules (`regler.ts`), and a page that `/kurs/` shows must be one that can be shown (the build would stop it otherwise). It is then saved on main as one commit, "Update src/data/kurs.json (via Klipperommet)", signed with the editor's name and the site's own address (`klipperommet@nettside.filmlabung.no`, so no editor's address goes into Git), laid out as the editing tool lays out its files, in place of the version the draft began from. If the page was saved since (in Pages CMS or another browser), GitHub refuses (409): nothing is overwritten, and the room shows the warning with the page as saved now. A save starts the automatic checks like any push, and the notice to post@ knows these saves too (`varsel.ts`).
- **The button and the status line** (`room.ts`). "Lagre og publiser" when `/kurs/` shows the page ("Kurssiden: hva vises"), otherwise "Lagre"; the line under the name says which. Unavailable while nothing is unsaved. What the form refuses is said, with where it is, and nothing is sent. After a save the line follows the checks (`sjekk.ts`, asked every 10 seconds for up to 15 minutes): "Publisert ✓", "Lagret ✓" (on the hidden page), or "Stoppet" with a pointer to post@'s e-mail.
- **On the Mac** (`KLIPPEROMMET=local`): no door and no saving, and the pages are the files the site was built from. It opens only where there is no list of editors: on Cloudflare there always is. (The copy on the Mac hands the code every request as for filmlabung.no, so the address can't tell.)
- **Switching it off:** delete the secret `KLIPPEROMMET` (`npx wrangler secret delete KLIPPEROMMET`, or in Cloudflare's dashboard: Workers → filmlabung → Settings → Variables and secrets). The address is then "not found"; the forms in Pages CMS work as always.
- **Someone new** (when someone leaves): swap the address in Access's policy and in `REDAKTORER`. Both, or the person is turned away by one of them.
- **A new key for the app** (if the key may have leaked): in the app's settings on GitHub, "Generate a private key"; `npx wrangler secret put GITHUB_NOKKEL < the-new-file.pem`; then delete the old key there. Keys don't run out by themselves.
- **If it breaks.** The public site never depends on it. "Klipperommet fikk ikke hentet sidene fra GitHub": GitHub out of reach, or the app uninstalled or its key wrong (`npx wrangler tail` shows why, in English). "Ingen tilgang til Klipperommet." after logging in: the address isn't in `REDAKTORER`, or `ACCESS_TEAM` or `ACCESS_AUD` doesn't match the application. Otherwise switch it off and use the forms.

## Swapping a photo

In the editing tool: open the form, choose or upload the new photo (JPG, PNG or WebP), write what it shows, and say where the people are. By hand: put the file in `src/assets/` and change the photo's entry in the content file.

`focus` is the point of the photo that must stay in view, in percent from the left edge (`x`) and from the top (`y`): `{ "x": 50, "y": 50 }` is the middle. A photo is cropped differently on a phone and on a wide screen, and the focus point is in the picture on both. Check a new photo at phone and desktop size.

A photo that is named but not there stops the build, so nothing is published until the name is right.

## The films

The films are files in `public/video/` (made as in "Adding a film"). To play one from the middle (jumping forward in "Se hele filmen", the door film's chapters), a browser asks for part of the file. Cloudflare's static files always send the whole file, and Chrome then can't jump at all (Safari copes), so film addresses go through the site's server code (`/video/*` in `run_worker_first`, wrangler.jsonc; `film()` in `worker/index.ts`). It keeps the whole film in Cloudflare's cache in each data centre, under the file's version (its ETag), and the cache cuts out the part asked for; a replaced film gets a new version, so nothing stale is served. Browsers get the same caching rules as for every other file. Every other file is still served by Cloudflare directly, free and uncounted. `checks/filmer.spec.ts` checks that a part is answered as asked. (Cloudflare's "Workers Caching" setting would do the same without code, but every request on the site would then count against the free plan's 100,000 a day.)

## Adding a film

1. Pick a short name without spaces, e.g. `min_film`.
2. Make four files from the best original there is (never from a copy that was already made smaller), with ffmpeg. `START` and `LENGTH` (seconds) pick the few silent seconds that play behind the text; `X` places the upright phone cut: 0 = left edge, 0.5 = middle, 1 = right edge.
   ```sh
   X264="-c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart"
   # The whole film, with its sound, in two passes so it lands just under Cloudflare's 25 MB.
   # B (kbit/s) = 190000 ÷ the film's length in seconds − 128, at most 8000. A 30-second film: 6200; two minutes: 1450.
   ffmpeg -i original.mp4 -vf scale=1920:1080:flags=lanczos $X264 -b:v Bk -pass 1 -an -f mp4 /dev/null
   ffmpeg -i original.mp4 -vf scale=1920:1080:flags=lanczos $X264 -b:v Bk -maxrate 2Bk -bufsize 4Bk -pass 2 -c:a aac -b:a 128k public/video/min_film.mp4
   # The loop, wide screens
   ffmpeg -ss START -i original.mp4 -t LENGTH -an -vf scale=1920:1080:flags=lanczos $X264 -crf 22 -maxrate 4M -bufsize 8M public/video/min_film_loop.mp4
   # The loop, screens held upright
   ffmpeg -ss START -i original.mp4 -t LENGTH -an -vf "crop=ih*9/16:ih:(iw-ih*9/16)*X:0,scale=720:1280:flags=lanczos,setsar=1" $X264 -crf 23 -maxrate 2M -bufsize 4M public/video/min_film_loop_mobil.mp4
   # The loop, small: Film fra oss on phones (a course page part)
   ffmpeg -ss START -i original.mp4 -t LENGTH -an -vf scale=640:360:flags=lanczos $X264 -crf 24 -maxrate 1M -bufsize 2M public/video/min_film_loop_liten.mp4
   ```
   `-crf` sets the quality (lower = better and bigger); `-maxrate` caps the busiest scenes; `2Bk` means twice B (`-maxrate 12400k` for 6200). Watch the loops at phone size before using them. A long, busy film loses quality to the 25 MB limit; Fiskebolle (2½ minutes) is the case today (DECISIONS, "Film quality").
3. Put a still picture in `src/assets/film/min_film.jpg`, and add the film to `src/data/filmer.json` with that name as its `slug`. `director` is optional.

Today's files were made this way on 2026-11-17 from the originals in the project's media folder (`VIDEO_FOTO/ORIGINAL_VIDEO/`), except the whole Fiskebolle, which is still the copy from 2026-11-15. Whole films: `ukm_reklame` B 6300, `fordomt_liv` B 1560. Loops: `fiskebolle` START 102.019, LENGTH 8.008, X 0.5; `fordomt_liv` 24.024, 4.004, X 0.45 (keeps the plate and the subtitle); `ukm_reklame` 0, 8.008, X 0.5. The small loops (`_loop_liten`) were made 2026-12-02 with the same START and LENGTH. The top film (made 2026-11-19) is `VIDEO_FOTO/TOPVIDEO.mp4`, the team's own (4K, 50 frames a second), repeated whole: the logo opening in colour, everything from the first cut (2.62 s) in black and white with a little more contrast, at 25 frames a second (every second frame):
```sh
VF="select='not(mod(n\,2))',setpts=N/25/TB,scale=1920:1080:flags=lanczos,eq=saturation=0:contrast=1.12:enable='gte(t\,2.63)'"
ffmpeg -i TOPVIDEO.mp4 -an -vf "$VF" -r 25 $X264 -crf 21 -maxrate 6M -bufsize 12M public/video/intro_1080.mp4
```
and the same at `scale=1280:720` with `-crf 22 -maxrate 2.5M -bufsize 5M` for `intro_720.mp4`. Its still, `src/assets/film/intro.jpg`, is the frame at 14.9 s (the editing suite) with the same `eq`. For a top film all in colour, leave out the `eq` part; for one with a different opening, change `2.63` to just before its first cut.

The upright cut for screens held upright, `intro_mobil.mp4` (720×1280), leaves the logo opening out and starts at the first cut: the name is far too wide for an upright frame, and as a band in the black it looked unlike the rest of the film. It crops every shot on its people: a window 1216 px wide out of the 3840, its left edge set per shot by the time (the shots start at 2.64, 4.52, 6.60, 8.36, 9.28, 10.60, 12.12, 13.84 and 15.80 s):
```sh
VF="select='not(mod(n\,2))',setpts=N/25/TB,trim=start=2.64,crop=1216:2160:'if(lt(t,4.49),2272,if(lt(t,6.57),836,if(lt(t,8.35),1480,if(lt(t,9.27),1496,if(lt(t,10.59),1390,if(lt(t,12.09),1122,if(lt(t,13.83),2062,if(lt(t,15.77),1696,1644))))))))':0,scale=720:1280:flags=lanczos,eq=saturation=0:contrast=1.12,setsar=1,setpts=PTS-STARTPTS"
ffmpeg -i TOPVIDEO.mp4 -an -vf "$VF" -r 25 $X264 -crf 22 -maxrate 2.5M -bufsize 5M public/video/intro_mobil.mp4
```
A new top film needs its own cut times and left edges: look at each shot's first, middle and last frame through an upright window before choosing. The upright cut's first frame, `src/assets/film/intro_mobil.jpg`, fills the box until the film starts, so it must be made again with the cut: `ffmpeg -ss 2.64 -i TOPVIDEO.mp4 -frames:v 1 -vf "crop=1216:2160:2272:0,scale=720:1280:flags=lanczos,eq=saturation=0:contrast=1.12" -q:v 2 src/assets/film/intro_mobil.jpg` (the first shot's start and left edge).

## Adding an event or a closed period

Both go in `src/data/aktiviteter.json`. Dates are written year-month-day. Hjem's tickets and Kalender pick them up by themselves; an event also shows at the top of Kalender from the day it is entered until it is over, however far ahead it is.

- An event, in `events`: `{ "start": "2027-02-22", "end": "2027-02-26", "title": "Vinterferiekurs", "text": "Fem dager med manus, opptak og klipp.", "time": "10–15", "signup": true }`. Leave out `end` for a single day. `time`, `signup`, `replacesStudio` and `image` are optional. `replacesStudio: true` leaves Åpent studio out on the event's days (the event is there in its place). `image` is a picture, by its place in the project (`/src/assets/kalender/julefest_2026.jpg`), shown in the event's row in Kalender and opened large on a tap; give it an `alt` too (what the picture shows, in words, for those who cannot see it). `signup` puts a "Meld deg på" button in Kalender; until the sign-up form is built it opens an e-mail to us with the event's name as its subject.
- Days Åpent studio is shut, in `closed`: `{ "start": "2026-12-21", "end": "2027-01-03", "why": "juleferie" }`. `why` is optional and shows as "Stengt: juleferie".
- Public holidays need no entry: the site works them out and shows Åpent studio as shut.

## Adding a person to the team

1. Put a portrait in `src/assets/team/` (face to the camera, at least 800 px wide).
2. Add the person to `team` in `src/data/om-oss.json`, with the portrait as `photo` (`/src/assets/team/navn.jpg`). `email` and `phone` can be left out; each shows on the page, under the role, when filled in. `phone` is a Norwegian number without +47 (`465 88 809`); the call link adds it, and the editing tool takes only eight digits.
3. Measure the face, so the film-strip frames land on it. `face.x` and `face.y`: the point midway between the eyes and the chin, in percent of the photo's width and height (50 = the middle). `face.d`: the distance from eyes to chin, in percent of the height. `lit`: which framing the bright middle frame uses (`wide`, `medium` or `close`).

All three steps can also be done in the editing tool (Om oss → Teamet).

## Adding or removing a supporter

In the editing tool: Støttespillere. By hand: put the logo in `src/assets/stotte/` and add it to `src/data/stotte.json` with its `name` (read out to screen readers), `url` (its own website) and `logo` (`/src/assets/stotte/navn.svg`). The list's order is the order on the page; alternating white and coloured logos reads best.

- Best is the supporter's own logo for dark backgrounds (SVG or PNG). Ask them for it.
- The size is worked out from the file: every logo covers about the same area, at most 48 px high. A logo that still looks too big or small beside the others gets `size`, in percent (UKM: 91, because a solid logo looks bigger).
- A logo made for a light background gets `look`: `white` (all white; for a dark logo that vanishes on black), `grey` (greys flipped, dark text turns light) or `flip` (a JPG on a white background, turned dark-on-black). These are stopgaps until the supporter sends a logo for dark backgrounds.
- Removing one from the list takes it off both pages. The file can stay in `src/assets/stotte/`: no page loads it. With no supporters at all, the band is left out.

## Rules of the house

- Phone first. Every page must work without JavaScript; scripts only add to it.
- Nothing is stored in the visitor's browser, and nothing is fetched from other companies' servers.
- Solid orange with a cut corner means "press me". Nothing else looks like that. On the course page the course colour takes the orange's place.
- Keep it lean: remove code when it stops being used.

## The address

The site lives at `https://filmlabung.no` and nowhere else.

- **The domain** is registered through Uniweb (renewed once a year). Its address book (DNS) is at Cloudflare. The `post@filmlabung.no` mailbox is at Uniweb.
- **In the code:** `wrangler.jsonc` connects filmlabung.no to the site; Cloudflare makes the certificate by itself. The test address (workers.dev) and the preview addresses are switched off there. To try a change before it goes live, use `npm run preview` on the Mac.
- **`site` in `astro.config.mjs`** is the address written into link previews and each page's official address. Set to any other address (a test copy), every page asks search engines to stay away (`src/layouts/Base.astro`).

Set in Cloudflare's dashboard, not in the code:

| What | Where | Why |
|---|---|---|
| A redirect rule: `https://www.*` → `https://${1}`, 301, query string kept | Rules → Redirect Rules | Sends www.filmlabung.no to filmlabung.no |
| The `www` record points to `192.0.2.0`, Proxied | DNS → Records | A placeholder: www only has to reach Cloudflare, where the rule above answers (Cloudflare's own advice) |
| Always Use HTTPS: on | SSL/TLS → Edge Certificates | Sends `http://` to `https://` |
| AI Crawler and Agent access policies: Training = Disallow, "Enable Bot Preference Sync" on; Search and Agent = Allow (do not block) | Security → Settings → filter "Bot traffic" | The site shows young people: AI companies are told in robots.txt not to train on it, and known training crawlers are turned away at Cloudflare. Cloudflare keeps the list of crawlers up to date. Search engines still get in |
| The mail lines: three `MX`, the `TXT` starting `v=spf1`, `rsa1._domainkey`, `ed1._domainkey`, `_dmarc` | DNS → Records | They are post@'s mail, copied from Uniweb. Never change them, and keep them "DNS only": with one wrong, other mail servers refuse our messages |
| Email Routing on `nettside.filmlabung.no` only: its three `MX` (`route1`–`route3.mx.cloudflare.net`) and `TXT` starting `v=spf1 include:_spf.mx.cloudflare.net`, and the `TXT` `cf2024-1._domainkey` | Compute → Email Service → Email Routing; DNS → Records | What lets the short form send e-mail on the free plan ("The short form"). Never delete them. Email Routing calls filmlabung.no itself "misconfigured": that is expected, so leave it. "Fixing" it would move post@'s mail from Uniweb to Cloudflare |
| post@filmlabung.no as a destination address, verified | Compute → Email Service → Email Routing → Destination addresses | The only address the short form may write to |
| The `TXT` starting `google-site-verification=` | DNS → Records | Proves to Google that we own filmlabung.no, which gives the post@ Google account its access to Google Search Console. Never delete it: it does nothing you can see, but Google checks for it now and then, and without it that access lapses after a while (the site stays in Google's results) |

Sharing a link: try it in Messenger, Snapchat and iMessage and look at the card. Facebook keeps old cards: its Sharing Debugger (developers.facebook.com/tools/debug) fetches a fresh one.

Text that is still waiting for an answer is marked in yellow on the page. Search `src/pages/` for `<mark>` and `approved: false`; neither belongs on the live site.

## Search engines

- **The list of pages** (`/sitemap-index.xml`, a "sitemap") is written at every build by Astro's sitemap add-on (`astro.config.mjs`), so a new page is listed by itself. The "not found" page is left out.
- **`/robots.txt`** only says where that list is (`src/pages/robots.txt.ts`). Our part blocks nothing: nothing on the site is hidden from search engines. Cloudflare puts its own lines in front of it: "search yes, AI training no", and a stop for each known AI training crawler (the AI setting in the table above).
- **Google Search Console** is where the list is handed to Google and where you see whether the pages are found, and why not. Bing Webmaster Tools does the same for Bing, DuckDuckGo and Yahoo, and can copy its setup from Search Console.
- **The sentence that says what FilmLab Ung is** ("about" in `site.json`; in the editing tool under Kontakt og adresse) stands on its own line at the bottom of the footer of every page, above the © line. Search engines and AI tools such as ChatGPT read it to work out who FilmLab Ung is. Keep it to what, for whom and where, and use the same sentence on the social profiles.
- **Labels for search engines** (structured data, schema.org's "Organization", in `src/pages/index.astro`): on Hjem only, built from `site.json`: name, the sentence, address with postcode, phone, e-mail, logo, the social links and the organisation number (`orgnr`, in the file but not in the form). After changing them, check them with Google's Rich Results Test (search.google.com/test/rich-results).
