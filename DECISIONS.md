# Decision log

Why the site is built the way it is. Newest first. One line of reasoning per decision; add to it when something changes.

## 2026-11-16: Hjem as a plain page

| Decision | Why |
|---|---|
| The films are our own files in `public/video/`, kept in the repository | No tracking and no cookie banner (nothing comes from YouTube); one place for everything the site needs |
| Each silent film has a phone file and a wide-screen file, and loads only when scrolled to | A phone downloads 0.15–0.6 MB per film instead of up to 3 MB, and nothing at all for films it never reaches |
| Silent films play only while on screen, each has a pause button, and "reduce motion" visitors get the still picture | Accessibility rule for anything that moves by itself; saves data and battery |
| "Se hele filmen" is an ordinary link to the film file; a script upgrades it to play in place | The films can be watched even if the script fails |
| The tickets show one per open weekday in the page itself; a script swaps in the next three dated ones | A page built once cannot know today's date. If the script fails, what is left is still true |
| Norwegian public holidays are worked out in code | Nobody has to remember to enter Easter; the site never shows "open" on those days |
| Åpent studio's days and hours live only in `src/data/aktiviteter.json` | Footer, Åpent studio section and tickets all read the same facts |
| Course open or not is one setting in `src/data/kurs.json` | The Kurs section follows it; an editing tool can flip it later |
| Until the sign-up form is built, the Kurs buttons open an e-mail to us | The form is its own piece of work; the buttons already lead somewhere real |
| Opening-hour boxes have a thin quiet outline, like the fact labels | Only buttons are solid orange (the one rule) |
| Text links on Kurs's red are light, not orange | Orange on the red glow is 4.3:1, under the 4.5:1 readability limit |
| Big headings are sized by screen width plus a fixed part (`calc(15vw + .75rem)`) | Text sized by screen width alone does not grow when a visitor zooms the page |
| Hjem has no scroll effects yet: the film is a plain block, the films follow one after another | Build order: a plain page that works everywhere first, effects on top |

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

- Hjem on a phone, before scrolling, not counting film: at most 300 kB. Today: about 137 kB.
- Every page works with the keyboard alone and shows a clear focus outline.
- Motion is switched off for visitors who ask their device to reduce it.
- No film file is downloaded before the visitor scrolls to it. Silent loops: at most 0.6 MB on phones, 1 MB on wide screens.
