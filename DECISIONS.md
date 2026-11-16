# Decision log

Why the site is built the way it is. Newest first. One line of reasoning per decision; add to it when something changes.

## 2026-11-16: first build

| Decision | Why |
|---|---|
| Astro, every page built to plain HTML | Fast, findable by search engines, and the pages work if a script fails |
| Cloudflare Workers, static files only | Astro's own guide recommends Workers for new projects; no server code to look after |
| One menu list for phone and desktop, using the browser's `popover` | Opening, closing, Escape and tap-outside come from the browser. The only script closes the panel after a link is chosen |
| Fonts served from our own address, two families, Latin letters only | No requests to other companies, so no cookie banner is needed; about 72 kB in all |
| Photos through Astro's image tool (AVIF, WebP, JPEG in five widths) | A phone gets a 13–30 kB poster photo; the original is 352 kB |
| Contact details, opening hours and menu in `src/data/site.json` | Stored once, shown in several places; an editing tool can be added on top later |
| Buttons: solid orange with a cut corner. Fact labels: thin quiet outline | Visitors could not tell labels from buttons when both were orange boxes |
| The button's orange shape is drawn behind the text | A cut made on the button itself would also cut off the keyboard focus outline |
| Poster on phones: the photo takes whatever height is left on the first screen | Photo, headline, one line and the button always share the first screen, on any phone |
| Poster on desktop: photo height and padding shrink on short screens | On a 1366 × 768 laptop the whole poster still fits the first screen |
| The preview is hidden from search engines (header and meta tag) | The real address goes live at launch; see the README for what to remove |

## Decided before the build

| Decision | Why |
|---|---|
| Phone first | Most visitors are teenagers on phones |
| Poster first, film second, on every screen size | The first screen must say what this is and how to join without waiting for a film to load |
| No scroll snapping, no slowed scrolling | They behaved differently from device to device; the visitor's own scrolling sets the pace |
| Nothing stored in the visitor's browser | Keeps the site free of consent banners |
| Kurs page and editing tool come after Hjem | Build order: shared basics, Hjem as a plain page, effects on top |

## Limits we hold ourselves to

- Hjem on a phone, before scrolling, not counting film: at most 300 kB. Today: about 125 kB.
- Every page works with the keyboard alone and shows a clear focus outline.
- Motion is switched off for visitors who ask their device to reduce it.
