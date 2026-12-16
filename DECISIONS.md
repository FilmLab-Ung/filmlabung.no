# Decision log

Why the site is built the way it is, newest first: what was decided, why, and, where it matters, whose call it was (Christopher, who built the site through NAV praksis; the organisation, i.e. Rawad or Bilge; or Claude, approved by Christopher). A later entry that changes an earlier one says so; the earlier one stays as it was decided.

## 2026-12-16: The forms in Pages CMS can only be read

The second half of the last step before the portfolio freeze (Christopher's order, 2026-12-11; the plan, 2026-12-10). How it is done, and the words, are Claude's.

| Decided | Why |
|---|---|
| Every form whose page the room saves can only be read in Pages CMS (Christopher, the plan) | One place to change a page: a save in a form went round the room's drafts and its checks at the field (a face placed, a person saved unfinished). Not removed, so a form can be opened again if the room breaks (the plan) |
| "Kurssiden: hva vises" stays open | The room doesn't change which page `/kurs/` shows; closed, nobody could publish a course |
| `readonly: true` on each of the form's own fields only | Pages CMS passes it on to everything inside (read in its code, 2026-12-16): nothing in a list can be added, removed or moved, photos and switches are locked, and Save stays greyed out, as nothing can change. One line per field to take out again |
| The room takes no notice of the mark on a form's own fields; deeper down it still keeps a field out of the panel (a film's files) | The room makes its panels from the same forms, and left out every field so marked. Done in one place, `form()` in `regler.ts` |
| The course forms' button "Start fra en mal" taken out; its workflow (`mal.yml`) kept | The mark is on fields, and the button is none: it would still change the page, past the room's drafts. The room has its own button. Kept so it can be put back with the forms |
| Each closed form says so first, and where the page is changed instead: "Skjemaet kan bare leses. Endringer gjør du i Klipperommet (filmlabung.no/klipperommet/), under «Kalender»." | Pages CMS's own tag ("Readonly") is in English and doesn't say where to go |
| The room's words that named the forms as a way to save: the guide's last line under Lagre, the warning when a page was saved elsewhere, the line about the templates on `/kurs/forhandsvisning/` (with the pages' names as in the room) | They would no longer be true |

## 2026-12-16: What Christopher's checks on filmlabung.no found

His checks of the room on filmlabung.no (Chrome, Safari, a phone, and a save stopped on purpose on GitHub), his decisions, and the four fixes he said yes to. The words are Claude's.

| Decided | Why |
|---|---|
| Date fields stay in the order of the computer's own language (Christopher) | Chrome writes a date field as the Mac's language does, not the page's: his Mac is US English, so month first; Norwegian Macs show day first. The page can't change it |
| The guide ("?"): dark text on the call sheet's paper, bold only for what is pressed or filled in, each section folded, the page's own first and open (on the course pages Endre and Delene). It starts "Her endrer du nettsiden mens du ser den." (Christopher) | He found it hard to read, and long. It said "Her lager du kurssiden" since before the room took the rest of the site |
| The check of "Slett bildet" looks only at its own test photos | It read the site's real list, so any save leaving a photo unused was stopped (a person removed from Om oss) |
| No way to fold the panel's column away on PC (Christopher). On the five pages without parts it shows "Hele siden" whenever nothing else is open, resting: it takes no keyboard, its button in the bar isn't lit, and it has no "Ferdig"; pressing the button chooses it as before. The course pages keep the column's line until a part is clicked (Christopher) | His idea: on those pages everything is in Hele siden anyway, so the empty column was a click lost. Not at Mobil, where the column isn't kept |
| When several saves are set aside at once, the e-mail names the one that held the fault, and the others as set aside with it; when that can't be known, all of them, with the advice to save them again one at a time | His test: his good save of Mellom kursene was named for a photo missing on Om oss. Saves close together are checked together. Which held the fault is known only for a missing photo (the save that put its name in) |
| The e-mail uses the room's words: its names for the pages, "Bilder", no "skjemaet" or "Media" | Saves are made in the room now |
| "Et par minutter" is "5–10 minutter" in the room, the guide, the e-mail and the course pages' hidden preview (Christopher) | Seen that day: 6–7 minutes from a save to the site, longer while saves keep coming (each new one starts the checks again) |
| The photo list says why a photo just taken away has no "Slett bildet" yet | The list is made when the site is built, so the button comes only once the change is out |
| A field emptied in the panel is saved as "", as before (Claude) | Looked at after his checks (Ola's phone): the form's rules and the pages read "" as a field left out |

## 2026-12-15: Klipperommet opens on PC, follows the site's menu, and Kontakt says what it is

Christopher's asks, after looking at the room for the whole site (2026-12-15). The words are Claude's.

| Decided | Why |
|---|---|
| The room opens on PC on a computer; Mobil is one click away, and the guide still says to look there | Christopher's wish. On a phone nothing changes: the page is the phone's own width |
| On PC the panel's column is kept when no panel is open, saying "Trykk på noe på siden for å endre det." (Claude) | Opened, the panel took its width from the page, which then reflowed: what she had just clicked moved away (found by the checks once PC was the start). The page is as wide as while she edits anyway |
| A link in the site's menu at the top, in the frame, opens that page in the room, as the list in the bar does: Hjem and the logo Forsiden, Kurs the course page `/kurs/` shows (Hjem's Kurs section while it shows none), Kalender, Om oss. Another link says "Denne siden endres ikke i Klipperommet", or, away from the site, "Lenker ut av nettsiden åpnes ikke i Klipperommet" | Christopher's wish: clicking the menu is the natural way round the site. Each page keeps its unsaved work when she turns, as with the list. Only the menu at the top: a link in a part still opens the part's fields |
| The contact details are "Kontaktinfo" in the room. Their page says at the top that it is no page of its own, and what is seen where, with a link down to the footer, and "Nederst på alle sider" over the footer. The bar says "vises for alle på filmlabung.no, nederst på alle sider" (where it said "filmlabung.no/"), as do Publiser's messages | Christopher found it confusing: it looked like a Kontakt page the site doesn't have |
| The e-mail about a stopped save says the change is in "Tidligere versjoner" for every page the room saves, not only the course pages and Om oss | Since the room took the rest of the site (2026-12-11), they all have earlier versions. Only "Kurssiden: hva vises" and photos still say whoever looks after the code can fetch it back |
| The extra pictures on Om oss (session 6 of the plan) are dropped | Christopher's "more pictures" (2026-12-10) meant more people in the team, with portraits: the page's weight as it grows, which session 1 dealt with |

## 2026-12-11: Hjem in Klipperommet

The second half of session 9 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10). The choices below are Claude's.

| Decided | Why |
|---|---|
| The films' texts moved into Hjem's file, and their form into "Forsiden" | They are seen there and nowhere else by themselves. Two files for one page would be two drafts and two saves |
| It is called Forsiden in the room | As in the forms and in the help texts; "Hjem" is the menu's word |
| The films can be moved, not added or taken away | A film needs five files made by hand (README, "Adding a film") |
| A click on Åpent studio or Hvem du møter her, anywhere, opens its photo | The photo lies under all of it, so there is nowhere else to click |

## 2026-12-11: Kontakt in Klipperommet, and the ages written once

The first half of session 9 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10). The choices below are Claude's.

| Decided | Why |
|---|---|
| "13–20 år" is one field, under Kontakt og adresse | It stood in eight places, half of them in the code |
| In the two texts it is written {alder} | The sentences stay the editors' own, and the ages in them can't be forgotten |
| On the course pages, Alder left empty means the same ages; typed, it is the course's own. Both are emptied now | A course can be for others, but seldom is |
| The share picture and its description are left as they are | The ages are drawn in the picture, and the description must say what it shows |
| The map's link is made from the address; its field is gone | The form said "must be changed if the address is". Now it can't be wrong |
| E-mail and social links must look like ones | A typing mistake there is on every page |
| The name, the menu and the organisation number moved to the code | They were in no form, and the room saves the whole file |

## 2026-12-11: Kalender in Klipperommet

Session 8 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10). The choices below are Claude's.

| Decided | Why |
|---|---|
| The calendar turns to the month of what is being changed | An event in March is otherwise added without anything to see |
| An event without a date is left off the page, not shown somewhere with "mangler" | It belongs on no day. The panel says the date is missing |
| Publiser asks for a picture's description, and a last day before the first is refused | The form asks for both in words only. A wrong last day makes an event vanish without a message |
| Those two rules only in Klipperommet | A save from the form would be stopped by the checks, with nothing in the form to say why |
| The hours in the footer follow, and lead to Kalender from the other pages | One place to change them, found from where they are seen |
| Three weekdays read "tirsdag, onsdag og torsdag" | Now easy to choose; it read "tirsdag og onsdag og torsdag" |

## 2026-12-11: Støttespillere in Klipperommet

Session 7 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10). Built before session 6, which waits for Christopher to pick a look.

| Decided | Why |
|---|---|
| A page of its own in the list, showing only the logos, not in Om oss (the plan; only the logos: Claude) | They stand on two pages, and are saved in a file of their own. Alone they can be seen without scrolling past everything else |
| Pulled by the corner, saved as a percent (the plan) | Seen as it will be, beside the others, which is what the number is for |
| The logo stops where the site stops it | Pulled further, the number would grow and the logo not |
| The order is changed in the panel, not by dragging the logos about (Claude) | The same two ways as the team. On the page, a drag and a click on a link would get in each other's way, and on a phone, scrolling too |
| A new logo is always a PNG | An SVG can hold a script, and the editor's login is on the same address |
| "Ingen av disse" where a choice can stand empty | A look once picked could otherwise not be taken away but with Angre |

## 2026-12-11: "Slett bildet" in Klipperommet

Session 5 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10), third part.

| Decided | Why |
|---|---|
| Only a photo nothing uses has the button (the plan); the others have none, not a greyed one (Claude) | Nothing to explain, and nothing to press by mistake |
| The catalogue page counts as using a photo | Its examples are the site's own photos, and the checks use them too |
| Asked once more where the button was, with "Behold" ready for the keyboard | It can't be taken back in the room |
| The guide says a photo is still in GitHub's history | Someone who asks for their photo to be removed must get all of it removed, and that is a job for whoever looks after the code |
| The list on a phone: each photo fills its place again | A rule meant for the bar's name also caught the photos' names, so the photos were a third of their size. Live since 2026-12-04 |

## 2026-12-11: A new photo in Klipperommet goes with the save

Session 5 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10), second part. Changes 2026-12-04, when a photo was uploaded at once and could be used a couple of minutes later.

| Decided | Why |
|---|---|
| Photo and text in one save, one commit (the plan) | No waiting, one round of checks, and a photo that was only tried never reaches the public repository |
| The page is drawn with the photo's size, and the room puts her copy in (Claude) | The server has 10 ms for a drawing, and the photo is already in her browser. The page's own code draws it as any other photo |
| The content is handed over first, one photo in each request, and the save names them (Claude) | A photo takes most of the time Cloudflare allows a request; two with the text would go over |
| A name ends in six characters of the photo's content | Without it, the room would have to ask GitHub for a free name before it could show the page |
| A photo in a draft that neither the site nor this browser has stops the save, with words | The automatic checks would stop it some minutes later, and that message says it isn't hers to mend. This one she can mend |

## 2026-12-11: Om oss in Klipperommet: the face placed with two taps

Session 5 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10), first part.

| Decided | Why |
|---|---|
| Between the eyes, then the chin (the plan), each step said over the photo | Two taps anyone can make; the three numbers were measured by hand until now, the hardest thing in the form |
| The strip is shown in the panel too, not only on the page (Claude) | On a phone the panel covers the page |
| Another portrait takes the face away | The old numbers would cut the new photo at the wrong place, and nobody would be told |
| The numbers can still be typed, folded under the photo | For the keyboard and for screen readers |

## 2026-12-11: Om oss in Klipperommet: the words and the people

Session 4 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10).

| Decided | Why |
|---|---|
| A draft can be saved before it is finished; Publiser asks for what is missing (Claude) | A new person's portrait often comes later, and the rest shouldn't have to wait in one browser. On a course page Lagre still asks for everything: there it can save the page itself |
| What is missing is said on the page: "Portrettet mangler", "Navnet mangler" | An empty place looks like a fault. Found on the way: an empty heading would have stopped the draft in the accessibility check on GitHub |
| "Kort om personen": at most 160 characters, in the form too (the plan) | The texts stand side by side; the longest today is 156 |
| Moved by the grip or with Flytt opp and Flytt ned, only on pages without parts (Claude) | The same two ways as a course page's parts. A course page's own lists (questions, photos, days) weren't asked for; the code can do it |
| A new person's lit frame starts as Halvnært | The form asks for one, and the middle one fits most portraits |
| Tidied at the save, in the room, so what she sees is what is saved | Tidied on the server, the room and the file would differ, and her next save would look like somebody else's change |
| A click on a film strip opens its portrait; a click at the top, beside the words, the photo behind them (Claude) | Everything on the page leads to its field |

## 2026-12-10: Om oss in Klipperommet

Session 3 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10).

| Decided | Why |
|---|---|
| Om oss is drawn from a draft by its own page file, as the course page is | What she sees can't differ from what visitors get (checked: the drawing of the saved file is the built page) |
| Drawn whole each time (Claude; confirmed on Cloudflare, below) | A typical drawing takes 4 ms of the free plan's 10. Drawing a section at a time is more code, and can be added if needed |
| A portrait's sizes are worked out once, not once for each of its five frames | Measured first as it was, 13 of 96 drawings went over 10 ms. Each person cost some 0.8 ms on Cloudflare, most of it the same sizes worked out five times |
| The pages are a list in the bar, the browser's own (the list: the plan; the browser's own: Claude) | Up to seven pages to come; a row of buttons has no room for them on a phone. The browser's own works with keyboard, screen reader and thumb with no code |
| Om oss is always shown, so Lagre keeps a draft and Publiser puts it live | The same two buttons mean the same on every page |
| A hidden preview while there is a draft, `/om-oss/forhandsvisning/` | Someone in the team can approve their own text without logging in |
| What the form asks of a phone number and a web address is held to in the room too | Pages CMS did, Klipperommet didn't: its course forms have no such fields |

**Measured on Cloudflare** (2026-12-10 and 11; Christopher's go), as on 2026-12-03 (below): a temporary Worker, `klipperommet-maling-tmp`, with the built server code and `KLIPPEROMMET` as `local` (draws, saves nothing, has no keys), nothing else. Drawings sent in turn, so a slow spell at Cloudflare hits all alike. Deleted after (Cloudflare: "This Worker does not exist on your account"). The first copy stood overnight, as the session was cut off before it was deleted.

| Drawing | Before: median (over 10 ms) | After: median, 9 in 10 at most, worst | After: over 10 ms |
|---|---|---|---|
| Om oss, four people | 3, 5 and 6 ms in three passes (13 of 96) | 4, 8, 41 ms | 1 of 33 |
| Om oss, eight people | 6, 8 and 8 ms (18 of 60) | 5, 9, 19 ms | 2 of 32 |
| Om oss, no people | 1 and 2 ms (0 of 60) | 3, 6, 27 ms | 1 of 35 |
| The course page (live since 2026-12-04) | 2, 3 and 3 ms (4 of 59) | 3, 7, 16 ms | 1 of 26 |

The 1,140 counted were all answered: Cloudflare refused none. The few over 10 ms now come as often on the course page and on an empty Om oss. Not in the numbers: the door's check of the login, which the test copy has no use for.

Found on the way: the Manus part's button "Vis hele manuset" had its style on every `.skip`, so on a page with a Manus that types itself, the site's hidden "Hopp til innholdet" link took up 14 px at the top. Held to its own button now.

## 2026-12-10: A save the checks stop is set aside, and isn't the editor's to mend

Session 2 of the plan for Klipperommet on the whole site (the design approved by Christopher, 2026-12-10).

| Decided | Why |
|---|---|
| A save the checks stop is undone on main by GitHub, in a commit of its own; the next save goes out as normal | One stopped save stopped everyone's after it (2026-12-10). Checking before main would need a queue in the room, as the checks take some minutes, and the nightly switch and Pages CMS save straight to main |
| Put back to what the site shows, which the site itself says (publisert.txt) | The only answer that is always true: a run on GitHub can be a template's, or have been run again (Claude) |
| Only when nothing but texts and photos has changed since then | Otherwise the save may not be what's wrong, and content that belongs with the new code would be undone with it. The notice says so, and somebody must look (Claude) |
| Not when the upload fails: tried three times, then left for the next save | Nothing is wrong with the save |
| The message in the room: "Endringen er ikke publisert ennå. Du har ikke gjort noe galt. Ta kontakt med nettsideansvarlig, så ordner det seg." No name (Christopher) | It isn't her job. A name would have to be kept up to date, and in a small organisation she will know whom to ask |
| Her work is her draft again, and the save is marked "Ikke publisert" in "Tidligere versjoner" | Nothing she did is lost |
| The notice also goes to whoever looks after the code, at an address kept as a secret | An editor's stopped save reached only post@. The code is public |
| Accepted: two saves within the same few minutes, one of them bad, are both set aside | Both are kept, and both people are told |

Tried: the workflow's own steps run on the Mac against a stand-in for GitHub, with a save broken on purpose. Not tried until it is merged: the same on GitHub.

## 2026-12-10: Om oss lighter, and a save that makes a page heavy is published with a warning

Session 1 of the plan for Klipperommet on the whole site (approved by Christopher, 2026-12-10).

| Decided | Why |
|---|---|
| The portraits on Om oss are compressed harder (quality 40; the site's other photos keep the standard 50) | A phone fetches them all at once. 35, as first planned, smoothed the skin a little at full size on a computer; 40 can't be told from before (Claude) |
| The photo behind Oppdrag and Visjon is served as AVIF (WebP for older browsers), quality 30 | It lies behind orange and 78 % black, where 30 looks the same as before: 24 kB, was 59 |
| A save of texts or photos that takes a page to 300–600 kB is published, and post@ gets an e-mail; over 600 it is stopped | One big photo stopped Bilge's save and everyone's after it (the same day). Nothing is broken on a heavy page, it only loads more slowly |
| Code keeps to 300 kB | Whoever pushes code can make the page lighter; an editor can't |
| A warning that can't be sent doesn't turn the run red | The save is out by then, and Klipperommet would tell the editor it was stopped |

Measured (a phone before scrolling): Om oss 198 kB, was 275; with four portraits as heavy as the heaviest today, 252. Tried with portraits made heavy on purpose: 466 kB stopped as code and let through as a save, with the e-mail; 761 kB stopped as a save too.

## 2026-12-10: A Manus that types itself stops when she types in it

| Decided | Why |
|---|---|
| "Skrives nå" ends when one of its lines is clicked to be typed in, and shows the whole page (Christopher asked for the fix) | It went on typing under her cursor in Klipperommet. In the line it was on, the cursor jumped and a letter taken away stayed; in a line it hadn't come to, her letters were see-through; and when it finished it put the old words back in every line, so hers were gone and her next letter stored the old ones. All three shown by script on the old code |
| When it ends it no longer writes the lines anew, only shows what is there | Then it can't put anything over her words, whatever ends it. For visitors it looks the same |

## 2026-12-10: No visitor counter on the site

| Decided | Why |
|---|---|
| Nothing is added to count visitors; Cloudflare's own totals and Search Console are enough (Christopher) | Cloudflare's counter loads a script from another company, which the weight check forbids; Google Analytics needs cookies and a consent banner, on a site for teenagers. The totals are rough (bots included) and don't show which pages are read |
| Personvern says that only totals are looked at; before, that the information wasn't used for anything | It has to be true once the totals are used |

## 2026-12-10: A website for people on the team

| Decided | Why |
|---|---|
| A person on Om oss can have a website beside or instead of e-mail and phone, shown as the link "Portfolio" | Ingvild's wish. The word, not the address: it stays the same when the address changes. First "Hjemmeside", which can also be read as the site's own front page (Christopher) |
| Ingvild's text shortened to 156 characters | As long as the others' (133–155); approved by her |

## 2026-12-10: The supporters' logos in even columns, sizes evened out

| Decision | Why |
|---|---|
| On wider screens the logos stand in even columns (seven at most), each centred in its own; phones keep the grid of three | Rawad wanted more uniform sizes; Christopher chose the columns over the flowing row. They line up by themselves when a logo is added, removed or moved |
| No logo wider than 158 px, and most have a `size` set by eye | The long names and the solid symbols looked bigger than the rest. The code knows a logo's shape, not how heavy it looks, so a new one may need a percent too |

## 2026-12-10: The team's portraits in a lighter format

| Decided | Why |
|---|---|
| The portraits on Om oss are served as AVIF (WebP for older browsers), with a 900 px copy for phones | A fourth person took the page to 474 of 300 kB on a phone, which stopped Bilge's save and every save after it; with three it was already about 285. Now 277 kB with four and 278 with a fifth (tried). The limit is unchanged (Claude, approved by Christopher) |
| Not drawing the strips until near the screen, as on the course page, was tried and dropped | No difference: the page is short, so Chrome counts every strip as near |

## 2026-12-10: Gjensidigestiftelsen and SR-Bank in their own colours

| Decision | Why |
|---|---|
| Gjensidigestiftelsen: words and the watchman emblem together, not words alone | Rawad's wish. The drawing is from the foundation's own site (Gjensidige_Logo.svg) |
| Both logos: the symbol in its own colours, only the words white; no `look` | Rawad doesn't want Gjensidigestiftelsen all white, and the dark blue words vanish on black; Christopher wanted SR-Bank the same. Our adaptation, not the foundations' own versions for dark backgrounds |
| Gjensidigestiftelsen at 120 % | With the emblem in the same area, the words got small, most of all on phones |

## 2026-12-09: The UKM subtitles corrected, a film brought into view before it plays, the line after the films taken out

| Decided | Why |
|---|---|
| Four lines of the UKM subtitles replaced with the words as sung | Christopher's read of the speech model's draft (2026-12-09); "yeah" kept, as he left it |
| "Se hele filmen" with the film's screen partly out of view: the page glides to where the screen stands whole, then the film plays; a jump for visitors who ask for less motion. Lukk's focus no longer scrolls | The last film scrolls on up the page, so its button could be pressed with half the screen gone, and the film started half out of view (Christopher). The focus on Lukk scrolled the page too and would cancel the glide. A short glide was his and Claude's pick |
| The line after the films on Hjem ("Flere filmer på YouTube …") and its rings taken out; this replaces that row of 2026-12-07 | Its reason was wrong: most of the young people's films are on hard drives, not on YouTube (Christopher). The rings stay in the footer and the phone menu |

## 2026-12-07: Small polishes: the VHS pause button, rings in the phone menu, a line after the films, "Les mer om kursene", the page fade in Chrome

Christopher's list for the polish session ("execute small polishes"); one branch, his look before merge.

| Decided | Why |
|---|---|
| Film fra oss, VHS: on phones the pause button is at the TV's left corner, the red light and speaker after it; wide screens unchanged | The tape's sleeve leans over the TV's right corner on phones and covered the whole button at every phone width, 320–899 px (measured; seen first on the S23, 2026-12-03). Moving the button keeps the sleeve's look (Claude) |
| The footer's row of rings is its own part (`Social.astro`), also at the bottom of the phone menu and after the films on Hjem | One list and one look in three places (Christopher asked for the menu and the line, 2026-11-24). Not in the desktop header row (Claude's advice then, accepted). The footer is unchanged, photographed before and after (Claude) |
| After the films on Hjem: "Flere filmer på YouTube, og mer fra studio på Instagram og TikTok." with the rings; below the films, not in their stack | Right after watching is when a visitor wants more, and most of the young people's films are on YouTube. Inside the stack the line would slide over the last film's text. Claude's wording, kept by Christopher |
| Hjem's Kurs section links to `/kurs/` ("Les mer om kursene"; "Les om kurset" for a closed course) only while `/kurs/` shows a page and the button leads elsewhere | Today `/kurs/` shows nothing, so nothing changes yet. While a course can be joined, the button already leads there. A text link, not an orange arrow link: orange on the darkroom red is too faint to read (Claude) |
| The page fade's switch (`@view-transition`) is written into each page's head, not the stylesheet | Found by testing: Chrome cancels the fade ("ViewTransition opt-in disabled") if the new page's look is worked out once without the switch. Hjem's films and Kalender run a script that measures the page as soon as it runs, which happens before the stylesheet has arrived whenever the browser asks the server whether it changed (every page change, as `/_astro/` files are checked each time). So arriving at Hjem and Kalender often had no fade; Om oss, whose script doesn't measure at once, always did. With the switch in the head: 14 of 14 page changes faded (before: 6 of 14) (Claude) |

Checks: new `checks/ramme.spec.ts` (the fade, with stylesheets slowed by 300 ms; the menu's rings), and in `checks/delene.spec.ts` nothing may lie over a film's pause button; each proven to fail on main's code. `kurs.test.ts`: when the link shows. Tried by script in Safari's engine too (menu, pause button).

## 2026-12-07: Subtitles for the UKM film only, as sung, with an off switch

Christopher's go ("yes just ukm"), after Claude found that two films already carry subtitles. Details: README, "Subtitles".

| Decided | Why |
|---|---|
| Subtitles only for UKM-reklame | Fiskebolle and Et fordømt liv have the young people's own subtitles in the picture, covering every spoken line (checked frame by frame): a second set would sit on top. The door film is music only; the top film has no sound. Christopher's call |
| Their own subtitles left exactly as they are, typos included | It is their film ("it's art", Christopher) |
| The words as sung, not standard bokmål; no second bokmål version for now | Christopher's call. A bokmål version would double the reading and the upkeep; the file format takes a second version later without changes to the player (Claude's advice, taken) |
| Shown from the start, turned off with the player's own button | Christopher asked for on/off. On from the start, like the text the other two films always show; the browser's own player already has the button, so nothing new to build or keep up (Claude) |
| The file beside the film's still (`src/assets/film/slug.vtt`), found by its name; no new field in `filmer.json` | `filmer.json` is a Pages CMS form: a field the form doesn't know could be lost at a save there. The still's folder works the same way already (Claude) |
| The script sets the subtitles on as well as marking them "default" | Safari leaves a track added by script off otherwise (found in Safari's engine) (Claude) |
| The draft from the Norwegian speech model (`nb-whisper-large`), read through by Christopher | The general model wrote one made-up line over and over on these films (Claude) |

Checks: new in `checks/filmer.spec.ts`: the UKM film shows its subtitles on Hjem and in Film fra oss; Fiskebolle gets none; proven to fail without the code. Tried by script in Chrome (PC and phone) and Safari's engine: the line at 6.6 s showing. Not tried by script: Safari's own button (its engine doesn't open it).

## 2026-12-07: When a course is over, /kurs/ switches by itself; "Tidligere arrangementer" in Kalender

Christopher's go ("execute next session 2 and 4"), on Claude's design, which he had approved in principle the same day. Details: README, "When a course is over" and "Adding an event or a closed period".

| Decided | Why |
|---|---|
| The night after a course's last day, `/kurs/` switches from the course to the page between courses by itself | A finished course should never stay up with its sign-up open because nobody remembered the switch. Christopher's ask; Claude's design |
| A Cron Trigger on the site's own Worker, at 01:00 and 03:00 UTC, reading and saving with Klipperommet's key, as one commit on `main` | Free, and nothing new to set up: the key and the save code are Lagre's, already used live. Not a GitHub scheduled workflow: GitHub switches those off after 60 days without activity in a public repository. The second run is a second try if GitHub didn't answer; a run with nothing to do changes nothing (Claude) |
| "Over" counts in Norway's time: the course stays up through its last day | Cloudflare runs in UTC; at 00:30 in Norway it is still the day before there (Claude) |
| The same commit adds the course to Kalender's events, with only the fields the events form has | So it shows under "Tidligere arrangementer" (below) and Bilge can change or remove it in the form; a field the form doesn't have would be lost at her next save there. A course already there (same name and first day) is not added twice. The course page itself is left as it is, for the next course (Claude) |
| Named "(via the nightly check)" and signed "FilmLab Ung nettside", so a save the checks stop sends the notice to post@ | It is a save with nobody at a Mac, like the editors'. The notice names it by the switch's form, "Kurssiden: hva vises" (Claude) |
| A page between courses that can't be shown: the switch goes to "Ingenting ennå" instead | Switching to it would stop the build, and the finished course would stay up. The commit's words say why (Claude) |
| Not covered: a course switched off by hand before that night is not added to the events | Only the nightly check knows a course was up when it ended; adding any finished course in the course form could add a draft that was never shown. One step in the form if wanted (Claude) |
| Not in "Tidligere versjoner" | The plan said it would show there; it doesn't, as the room lists the saves of a page's own file and the switch is a file of its own. The switch's form in Pages CMS shows the new setting, and GitHub the commit (Claude, found while building) |
| "Tidligere arrangementer" at the foot of Kalender: the latest six events and courses that are over, latest first, each its picture, name and dates with the year; the picture opens large, as in the list | Christopher's ask: newcomers see what is typical. Six fills whole rows at two, three and six across (Claude) |
| Only events with a picture | A day the studio is open as usual ("Åpent på julaften") has none and isn't an event to show; a course always has one (Claude) |
| Every picture in the same upright frame (3 : 4), held at its top | Tried first with each picture as it is: a tall photo beside wide ones left large gaps. Held at the top, a poster keeps its title; the whole picture opens on a tap (Claude, from screenshots of six) |
| A tap on a card opens the large picture with the event's name, dates and text (a course's short line), under it on a phone and beside it on a PC; the view is named after the event for screen readers. Pictures in the day list still open on their own | Christopher's ask after seeing it ("can we add a click to see description"), Claude's way, approved: the card has no room for the text, and a "Les mer" unfolding in place would push the row out of line. The list's rows already show their text |
| Drawn again in the visitor's browser, on their own date | An event moves there the day after it with no new build, as the rest of Kalender (Claude) |
| The rule lives in Kalender's own code (`src/lib/kalender.ts`), not in `aktiviteter.ts` | Hjem's tickets share `aktiviteter.ts`; there Hjem's script would carry it unused. Hjem stays byte for byte the same (Claude) |
| Help texts: "Kurssiden: hva vises" says the site switches by itself the night after the last day; the events list says the latest six with a picture show under "Tidligere arrangementer", so keep old events, and that a finished course comes there by itself | Bilge finds it where she would look (Claude) |

Checks: type check 0 errors, 148 unit, 168 browser, two clean full runs. New tests: the nightly check against a played GitHub (`src/lib/kursslutt.test.ts`: nothing while `/kurs/` shows no course; nothing up to 23:59 on the last day in Norway; the switch and the course in one commit, the events list keeping to its form; added once; a page between courses that can't be shown; a course with mistakes; saved in between), the whole server code with a course that ended yesterday (`worker/index.test.ts`), the notice, and the past list (`src/lib/kalender.test.ts`). Each proven to fail with its rule broken (UTC's day, added twice, switched to a page that can't be shown, switched on the last day, events without a picture, no notice). Tried by script in Chrome with the browser's clock moved: Julefest hidden on its evening, shown the next morning. The built Worker's nightly run tried on the Mac: it stops at the missing key, saving nothing. `node checks/uendret.ts main`: only Kalender's page, script and stylesheet differ; every other file visitors get, Hjem included, byte for byte the same. Not tried against the real GitHub (no key on the Mac): the first real switch is the night after the first published course's last day; until then every run reads the switch, finds no course, and stops.

## 2026-12-07: The room opens on Mellom kursene; the course's picture in Kalender

Christopher's go ("execute 1/3"), after Claude's suggestions.

| Decided | Why |
|---|---|
| Klipperommet opens on the page /kurs/ shows; when it shows nothing, or the page between courses, on Mellom kursene (it opened on Kurset before) | Christopher's pick: the page between courses is up most of the year. The checks still open on Kurset (`practised` in `checks/pages.ts`) |
| A published course in Kalender carries a picture: the one at the top of the course page, unless one is chosen for the calendar ("Bilde i kalenderen" and its description, in the course form's facts, `course.image` / `course.alt`) | Claude's suggestion, approved. The top's photo is right most of the time and needs no step; a flyer at the top, or a photo that reads badly small, can be swapped. A chosen picture without a description stops the build (published) or is listed on the hidden page, as the top's does |
| The last look before Publiser (and Oversikt) on the course page shows "Slik vises kurset i kalenderen": the picture, name, dates, hours and short line, with a button to the picture's field in Hele siden | Christopher asked for a prompt at Publiser to choose the picture; Claude's suggestion, approved: show what Kalender will show, so she acts only if she wants something else, rather than a question that is easy to click past. The button leads to the field, not a picker over the overview: the field is where the choice lives, and its description is asked for there. The card sits under the page, outside its area, which can't be pressed |
| Not shown at the first publishing, which is the switch in the forms ("Kurssiden: hva vises"), not Publiser | The room has no switch; the field and its help ("Tomt = bildet øverst på siden") are there for that |

## 2026-12-07: Outside the age group, a line in the e-mail, never turned away

Christopher's decision (point 2 of the outside code review: "information, not a rule"; "no one turned away. Rawad does whatever he wants with age after getting the email"), and his go. The course's age group (13–20) was checked nowhere. Now the server code reads it from the course's "Alder" as Bilge writes it, counts the young person's age on the course's first day (his pick: a 12-year-old who is 13 when it starts fits), and, outside it, adds a line under the e-mail's heading: "Merk: 21 år når kurset starter, utenfor aldersgruppen for kurset (13–20 år)." The words were Claude's, approved by him; "når kurset starter" added since the age is counted then, while the e-mail's birth date line shows the age on the day it is sent. Nothing changes on the page, and nothing is refused. An "Alder" without two ages, or no first day yet (only a draft), gives no line. Checks: `src/lib/pamelding.test.ts` (12 now and 13 on the first day: no line; 21 on the first day: the line; 12 on the first day: the line, still sent; texts that give no ages), proven to fail with the line switched off; tried in Cloudflare's tool on the Mac with the real course. `node checks/uendret.ts main`: all 468 public files the same.

## 2026-12-07: The type check, and its 46 errors fixed

Christopher's go ("execute", point 4 of the outside code review, after the count: 46 errors in 152 files). `astro check` (TypeScript's check of the code, the pages and the checks) now runs first in `npm run check`, and on GitHub (`@astrojs/check` and `typescript` added as tools for the Mac and GitHub only; no existing package changed version). The 46, all fixed, none changing what the site does (`node checks/uendret.ts main`: all 468 public files the same):
- 20 in `src/lib/deler.ts`, one cause: a part's look was typed as any key, not as text, so every look read as plain text (`Look` in deler.ts).
- 6 in the pages, the room's script and the server code: `aria-pressed` given as built text (now `'true'`/`'false'`, the same HTML); a heading font's name as text; the short form's field types; the hidden course page's `kept`, read but not declared (now its `Props`); the room's matching of parts, which already allowed a part with no key; the sign-up's `then` and the size limit's byte chunks (a TypeScript quirk about shared memory, from fix 3 the same day).
- 18 in the checks and tests: a test's place without its address, a list of wrong fields, a dialog's `close`, the template button's form, and similar.

**Not on every save** (Claude's call, found while building it): the type check also reads the content files and works out their shape from what is in them, and the tools leave an empty field out of the file. With the last item of every list in the content files emptied (tried in a copy), it found 10 errors while every page built. So on GitHub it runs only when a push changes code; a push of texts and photos alone (`src/data/`, `src/assets/`) and "Start fra en mal" skip it, held by the other checks as before. Not sure what changed (a new branch): skipped, and said so in the log. The rule tried on four kinds of push in a copy of the repo (texts and photos: skipped; code; both: run; a new branch: skipped). Proven to fail: a deliberate error stops it. Checks: type check 0 errors (4 hints, old browser features the room needs on purpose), 134 unit, 168 browser.

## 2026-12-07: A form's size is counted as it arrives

Christopher's go ("execute 3", point 3 of the outside code review). The server code turned away a form over 20 kB only by the size the request states (`Content-Length`). A browser always states it, but a script can leave it out (it then counted as 0) or state a wrong one, and the whole body was read whatever its size. Now the body itself is counted as it arrives, and reading stops past 20 kB: "Ikke sendt", nothing sent (`formOf` in `worker/index.ts`; both forms; ours are 1–2 kB). The check on the stated size is gone: the count covers it. Checks: `worker/index.test.ts` sends a 30 kB sign-up with no size and with a wrong one (turned away, nothing sent) and a 15 kB one (sent); on main's code it fails. Tried in Cloudflare's tool on the Mac too, with curl sending in pieces. `node checks/uendret.ts main`: all 468 public files the same.

## 2026-12-07: The sign-up's course comes from the course form, not from the page

Christopher's go ("execute fix", the first of four points from an outside code review given the public repo, 2026-12-06). The server code trusted three hidden fields of the sign-up form: the course's name (`kurs`), the waiting list (`liste`) and the preview's TEST mark (`test`). Anyone who knows how can change what a page sends, so post@ could get a sign-up for a course that doesn't exist, one for a full course without the waiting list, or one from the preview that looks real. Now:

- The server code takes the course's name, whether it is full and whether it can be joined from the course form, as the site was built with it (`forSignup` in `src/lib/kurs.ts`; the site and the server code are built and uploaded together). The fields `kurs` and `liste` are gone from the page; whatever is sent in their place is ignored.
- The TEST mark stays, from the hidden copy only: it can only mark a sign-up as a test. A sign-up sent while the course can't be joined (not published, or sign-up closed) is marked whatever the page sends: "OBS, kurset er ikke åpent" in the subject, and a line saying it may be a test, or from someone who had the form open from before (Claude's words, for Christopher to approve). Not turned away: a real person with the form open when sign-up closed still reaches post@, and the office decides.
- The server code loads the course pages' code only when a sign-up comes in, as it loads Astro for the editor: the films and the other forms never carry it.
- Checks: the rules with forged fields (`src/lib/pamelding.test.ts`), the course as the server reads it (`kurs.test.ts`), and the server code itself handed a forged sign-up (`worker/index.test.ts`, now part of `npm test`). Run against main's code, the last fails: main's e-mail read "Venteliste: Gratis iPhone til alle". Tried in Cloudflare's own tool on the Mac too.

## 2026-12-07: The accessibility scans get 90 seconds

Christopher's yes, before the merge of the bar fix below; ready on the Open list since 2026-12-06. Every page's scan and the room's: 90 s instead of Playwright's 30 (`checks/tilgjengelighet.spec.ts`). Why: the catalogue page's (some 3,000 elements, up to three scans) and the room's (thirteen scans since E7b added the guide and the welcome) took 23–29 s alone on a slowed Mac, and failed on time alone in two full runs there. On GitHub a check failing twice on time stops a save. A real problem still fails at once; only the waiting is longer.

## 2026-12-07: Klipperommet's bar on one line with Publiser too

Christopher's go ("fix now"), before Bilge is shown the room: with Publiser beside Lagre, as once `/kurs/` shows a page, the bar took two lines on a PC at 1280, 1400, 1500 and 1640 px (found in E7b; since E11's clock button). Only the room changes; visitors never see the bar. Claude's call:

| Decision | Why |
|---|---|
| With Publiser shown, on a PC the line about the draft goes under the two buttons, on one line | It frees its width, some 150 px, at every width at once, and hides nothing; measured, the bar is then one line at every width from 1280 px, 3 px taller. Narrowing words or moving thresholds would have needed a different fix at each width |
| The one-line check runs twice, without and with Publiser (proven to fail at 1280 px without the fix) | It measured only without Publiser, which is how this slipped through |

## 2026-12-07: "?" moved to the end of Klipperommet's tools

Christopher, after trying E7b live: "?" to the right of Skjul merkene. Changes the E7b entry below, where it sat beside the name. Claude's calls on making room:

| Decision | Why |
|---|---|
| "?" the last of the tools, the same size as the other picture buttons; the name's column back to 10.5rem below 1400 px | His call. Beside the tools it reads as one of them |
| Tidligere versjoner's words from 1640 px (were from 1600) | Measured: with "?" among the tools, the bar took two lines from 1600 to 1612 px. The one-line check now also measures 1639 and 1640 |
| On a phone the picture buttons 36 px wide (were 40); narrower than 360 px the row may wrap | Measured: at 360 px (the S23) the row was 19 px too wide with "?". At 36 px it fits with 5 px to spare; a new check holds it to one row there, "?" last. A 320 px phone gets a second row instead of buttons off the screen |

With Publiser shown (once `/kurs/` shows a page) the bar still took two lines on a PC at several widths, as found in E7b; now also at 1400 px. Fixed in the entry above.

## 2026-12-07: Klipperommet E7b, the gift: the welcome, the guide, and the keyboard check

Christopher's go ("execute 7b"), the last module of the editor (KLIPPEROMMET_PLAN). Built by Claude on the branch `gave`; the calls below are Claude's unless said. How it works: README, "The welcome and the guide". The welcome's words are a draft for Christopher to make his own (the plan: "in Christopher's words").

| Decision | Why |
|---|---|
| The welcome and the guide each written as a Markdown file beside the room's script (`velkommen.md`, `veiledning.md`), put into the room's page when it is drawn | Words, not code: Christopher can change them on GitHub in the browser, and the guide reads as a page of its own there, ready for the handbook. One source for both |
| The guide in the panel, behind "?" beside the room's name, not in a dialog | A dialog would hide the page; in the panel she reads a step and does it with the page in view. It opens and closes as the other panels do, and Esc goes back to "?" |
| "?" beside the name, not with the tools; the name's column 12.625rem below 1400 px (was 10.5) | The bar had no room: measured, a button among the tools would take it to two lines at 1280 px. Beside the name it costs 34 px there and nothing from 1400 px; without Publiser the bar stays one line at every width (20 px to spare at 1280) |
| The welcome opens by itself once per browser, marked as seen in localStorage beside the drafts; not by itself where the browser keeps nothing; "Les velkomsten igjen" at the guide's foot | The plan's "the first time Bilge opens it". In a private window it could never be marked, and would open at every visit. A note meant as a gift should not be lost to one quick click |
| Shown to whoever opens the room, not only to Bilge | The room knows only the editor's name from the list in Cloudflare; keying the note to one name would hide it from Christopher on the Mac and on the live site before she sees it. Whoever takes over after him can change or empty `velkommen.md` |
| The welcome's value emptied each time it opens (`returnValue`) | Found by trying: Safari keeps the last button's value through Esc (Chrome empties it), so Esc on the welcome opened from the guide would open the guide again. The checks run in Chrome, so they can't hold this; tried in Safari's engine by script |
| Words in bold in the guide must be words the room shows (`veiledning.test.ts`, proven to fail on a wrong name) | So a button renamed later can't leave the guide pointing at something that isn't there |
| The checks start with the welcome seen (`storageState`, `playwright.config.ts`); four checks that nothing is left in the browser now count only drafts | Otherwise the welcome would lie over the room in every check, as it does only on her first day. Its own checks start from a browser that has seen nothing |
| Found in the keyboard check, fixed: the panel made again by something arriving after it opened kept the keyboard nowhere; now it stays on the same element, in a field at the same letter (`refresh`, `room.ts`) | Seen with "Tidligere versjoner" opened from the keyboard (its list arrives after the panel opens: the keyboard fell to the page). The same would happen when the photos' small copies arrive while she types in Hele siden. A check for both, proven to fail without the fix |

The keyboard check (by script, in Chrome, at phone and PC width): every control in the bar, the panels and the page's marks reached with Tab, in order, with the orange ring; each panel and dialog opens on its heading; Esc closes it and goes back to the button that opened it; the dialogs keep the keyboard inside. What a screen reader is told was read from the browser's accessibility tree (every button named, the panel named by its heading, the status lines announced). A real screen reader (VoiceOver) and a phone in the hand are left to Christopher, with Bilge (the plan's "done when").

Found, not changed (not in what was approved): with Publiser shown, which happens once `/kurs/` shows a page, the bar already takes two lines at 1280, 1500 and 1600 px since E11's clock button; the one-line check measures it without Publiser. "?" adds to it at 1280 px, still two lines.

## 2026-12-06: A check that fails on timing alone no longer stops a save

Christopher's go ("execute fluke fix"), after GitHub's checks stopped his push of the panels' new look (4f5580f): one check failed, typing on the page (`checks/rommet.spec.ts`), which passes on the Mac. Claude's proposal and build.

| Decision | Why |
|---|---|
| On GitHub, a check that fails is run once more before the run stops (`retries: 1` when `CI` is set, in `playwright.config.ts`); on the Mac none | Playwright's own starting settings do the same on CI machines (two more tries there; one is enough here, and keeps a failing run short). GitHub's are slower and busier than the Mac, and every save from the room or the forms runs the checks there, so a check failing on timing alone stops her save. One that passes the second time is listed as "flaky" in the run, so a check that wobbles is still seen; one that fails twice stops the run and sends the notice, as before. The notice goes out only when the run fails |
| The typing check: 90 s instead of 30; the pointer taken off the page before Esc, and the tag checked again once the page is drawn anew | Run 24 times over on the Mac, 10 at once, it failed about one run in ten, two ways: past its 30 s, and the tag still over the words after Esc. The second was the check's own race, not the room's: after the click the mouse rests on the course's name, so the words drawn anew under it are pointed at, and their tag comes back, as pointing does (E8a). The check passed whenever it looked before the drawing came. Shown: with the pointer left there, the tag is back after the drawing in 3 runs of 4; with it moved away, 72 of 72 pass the same way |

## 2026-12-06: Klipperommet's panels, made easier to read

Christopher, seeing E11's list: the panels "lack readability", not only look plain; the same in Hele siden and the rest. Claude's proposal from screenshots of each panel; his go the same day ("execute"). The words are unchanged; only the look. Supersedes the line of 2026-12-04 below that a choice made is orange.

| Decision | Why |
|---|---|
| Solid orange with a cut corner only on a button that does something (Lagre, Publiser, Legg til en del, Bruk malen, Gå tilbake til denne); a choice made is white, as Mobil \| PC in the bar, every choice one switch | The site's own rule for its buttons. A choice already made in orange looked like something still to press |
| A group's name large in the site's tall letters, white, with an orange bar beside it and room above it; no card round a group, a group inside one along a thin line; no line between fields | Cards inside a panel inside the room were boxes in boxes: less width for the words and nothing for the eye to hold on to |
| A field's name larger than its help; the box she types in lighter than the panel, with a clear edge, as the sign-up form on the course page | The boxes were near black on a near-black panel: hard to see where to type |
| The page's name spaced out over each panel's heading, as the site's small labels; the heading larger | Which page she is changing, at the top of every panel |
| Tidligere versjoner as an editing log after the course page's Klippetidslinje: the saves under their day, each by its time; a stamp for what was done; a line for each kind of change; who and where on a quiet line; the red playhead at the top ("Nå") and on a version looked at | Every save looked the same, the date was the loudest line and was said again on every save, and the changes ran together in one sentence |
| Delene's rows between thin lines, not cards | The same boxes in boxes |
| A check: a choice made is white, a group's bar orange, "Legg til en del" orange with its cut corner and "Start fra en mal" not (proven to fail with the old orange choice) | The rule for orange is the one that keeps it meaning something |

## 2026-12-06: Klipperommet E11, earlier versions

Christopher's go, 2026-12-06 ("execute e11"), on Claude's recommendation in the notes (2026-12-05), after he asked how to go back once the room is left: revert to the original, a revision log, or undo kept between sessions. Built by Claude on the branch `versjoner`; the calls below are Claude's. How it works: README, "Earlier versions".

| Decision | Why |
|---|---|
| A list of every save of the page in the room ("Tidligere versjoner"), read from git's history; one can be looked at, and "Gå tilbake til denne" makes it her draft, one step for Angre, which Lagre saves as a new version | Every save is already a commit, so nothing new is stored and the history is never rewritten. It covers all three of his ideas: the original (the oldest), a revision log (the list), and going back after leaving the room; and the "Forkast utkastet" question (go back to the page as published). Not Angre kept between sessions: it would live in one browser only, and with two editors it could undo over the other's save |
| Read with one question to GitHub's GraphQL API per list of 20, the file's text with each commit; not its REST API | The REST API needs one question per version, and Cloudflare's free plan allows 50 subrequests a request: 20 versions of the page and its draft would come close. One question is also faster. The same key as Lagre (it reads content) |
| The query checked against GitHub's published schema (`schema.docs.graphql`, with `graphql`'s own `validate`), and the same check shown to catch a wrong field; GitHub's answer played in the tests | No key to GitHub is on the Mac, so the query can't be asked for real before it is live. The first real list is the first time the room opens it on filmlabung.no; if GitHub refuses it, the list says it came not, and the log names GitHub's kind of error. The REST API's version header is not sent to the GraphQL API |
| The draft's saves are listed only since the draft was begun (back to the commit that took the last one away) | What an earlier draft put on the page is among the page's own saves (Publiser); its saves before that would be a second, older story beside it |
| What changed is worked out in the browser, from the two versions: the whole page by its groups in the form, each part by what it holds, so a part moved isn't counted as changed; the order of fields inside doesn't count | Her words, not a diff. Found on the real history: the editing tool writes a part's kind last and the room first, so the form's saves of 2 December read as every part changed |
| A version looked at is drawn like a template tried (no marks, nothing to click). Lagre and Publiser while one is shown say so and save nothing | Saving her draft while the frame shows another page would look like saving the version |
| The button sits in the bar beside Angre and Gjør om, a clock turned back; its words, "Tidligere versjoner", from 1600 px (Oversikt's from 1500) | It is the same kind of going back. With its words from 1500 px the bar took two lines up to 1519 px; it now stays one line from 1280 px up, which a new check measures at the widths where a word comes (proven to fail at 1500 px without the fix) |
| Who saved a version is the commit's author as git has it: the editor's name for the room's saves, the GitHub account's for the form's ("christopherdepauw"), git's own for changes in the code ("Endret av …") | The commit is the only record, and it can't be told apart further without a list of accounts to keep |
| The copy on the Mac says it reads no versions | It has no key to GitHub, as it saves nothing |
| A time from another year says the year ("fredag 27. november 2026 kl. 19.00"); the note about a draft on GitHub uses the same words | A list going back over New Year would otherwise be ambiguous |

Tried on the real history of both pages (15 and 4 versions): each draws, except the course page's very first (16 November, from before the course page), which says in the bar what it lacks.

## 2026-12-06: more words typed straight on the page

Christopher's go, 2026-12-06 ("execute extra write on"), item 2 of the notes' "Next". Built by Claude on the branch `skriv-pa-siden`; the calls below are Claude's. How it works: README, "Typing on the page".

| Decision | Why |
|---|---|
| Her words get an element of their own (a `<span>`) where they stand beside the page's own: the quote inside «» (Sitat, both looks), a photo's name after its number (Bilder, Tørkesnor), a day's title after "Dag 1 av 5 · mandag:" (Program, Dagsplan) and after its date (Ukeplan), a line of a day's plan after its time (Ukeplan, and Klippetidslinje's list under the timeline, the same line in another look) | The room types only in words shown exactly as stored. With the page's own words in the same element it can't tell where hers start and end, so a click on these put the cursor in the panel instead |
| The line round them keeps its field (`data-felt`), and a click on the page's own words there types in hers, at the nearer end: their start for a click before them (on «, "01", "Dag 1 av 5 · mandag:"), else their end (on ») | First built to open the panel there, as E8a did. The trial in Chrome then showed a click on the last pixels of a big quote's last letter lands on the page's », so the most natural click, at the end of the quote to add to it, went to the panel; a click on » is as natural. Typing in her words from either is what the click means. A click on a date inside the line (Ukeplan's) still opens the date's own field |
| The element is on visitors' pages too, not only in the room's drawing | So the room shows exactly what the site shows, and each drawing still matches its hidden page (`checks/klipperommet.spec.ts`). Visitors' pages with those parts change in code, not in look: today only four hidden pages (the catalogue page, the page between courses and the two templates with a Sitat or Program). `/kurs/` and every public page are byte for byte the same; the course page's hidden page and the template "Kort" differ only in the name of the parts' shared stylesheet, which gains the one rule below (`node checks/uendret.ts main`: 12 files, each looked at) |
| The look checked against main: every part of the four changed pages photographed from both builds, phone (390 px) and PC (1280 px) widths, in Chrome and Safari's engine. Same byte for byte, except a few edge pixels of single letters a shade off (the words are now drawn in pieces: invisible at full size, checked enlarged) and what changes by itself (a countdown's seconds, a film's frame) | A wrapper adds no look of its own, unless a rule meets it. One did: the heading style puts each `<span>` in a big headline on a line of its own (`global.css`, for a headline's lines), which broke Sitat's review look onto three lines. Found by the comparison; Quote.astro keeps her words in line with the marks, as Team.astro does for its names |
| A quote she typed with her own «» can be typed on the page too, and her first letter stores it without them | The page takes them off and puts its own round the words (`unquote`, moved to `src/lib/sitat.ts` so the page and the room share the one rule); the form asks for the quote without them; what the page shows is the same either way |
| Left in the panel: a poster's name on Plakatvegg, and a day's title on Klippetidslinje's clips | Both are words on a button or link (the photo's zoom, the clip that picks the day), which does its own thing. Typing there would mean taking the name off the photo's link for visitors (its click and what a screen reader hears change) or the room overriding the photo's own click. The clip's title can be typed under the timeline |
| The check that types in every kind of part types her words themselves, not the line round them, and the first copy of a field on the screen at the room's width | Before, a field whose first copy was hidden on a phone (Klippetidslinje's plan line, first in the ruler) was never tried. A new check clicks «, » and "01" and finds the cursor at the right end of her words. Both proven to fail without the change |

## 2026-12-05: the choices K1 left open, kept

Christopher, 2026-12-05: all the choices made the plainest way where K1 left them open stay as they are. That closes the two lists "For Christopher to look at" under Klipperommet E3 and E4 below. Bilge's try can still change any of them.

## 2026-12-05: the checks get practice pages of their own

Christopher's go, 2026-12-05 ("fix checks"), after his save from the room (2609ca7) was stopped by our own checks. Built by Claude on the branch `ovingsside`; the calls below are Claude's.

| Decision | Why |
|---|---|
| The checks that change, count, move or name the course pages' parts work on two practice pages, `checks/ovingssider/kurs.json` and `mellom-kursene.json` (copies of the two pages as at 312dc2a), instead of the live files in `src/data/` | They used the live files as practice material ("sections.4", "part 2", "2 deler er ikke med"), so a real edit stopped every save until it was undone. Tried in a copy before the fix, the full checks with one real edit at a time: a part added (his save) failed 8, a part removed and one moved 19, /kurs/ switched to the course 3, switched to the page between courses 44, the course shown with a draft saved 21; only a change to the page between courses passed. After: all pass in each (README, "The automatic checks") |
| The room, in the checks, is handed the practice pages, with no draft, /kurs/ showing neither page and the course page first (`practised` in `checks/pages.ts`), whatever the live files, the switch (`kurssiden.json`) and `src/data/utkast/` say; a check that needs the room told otherwise says so on top, as before | The room starts from what the server hands it, and the live switch and a draft changed which page it opened, whether Lagre saves or keeps a draft, and what it warns about. The switch is the step that makes the course page public, so without this every save would have been stopped from that day |
| The live files are still checked for what they are: that they keep to their forms (`src/lib/regler.test.ts`, which now holds the practice pages to the form too, so they can't go stale when a form changes), the pages built from them (links, accessibility, weight), each drawing matching its hidden page (`checks/klipperommet.spec.ts`), and the version the server hands the room (git's id for the live file) | These are real checks of the real pages, and none depends on which parts the page has. A real edit that breaks one of them should still stop a save |
| Nothing visitors get changes: only files under `checks/` and two `src/lib/*.test.ts` | A change to the checks alone |

## 2026-12-04: small fixes before Bilge uses Klipperommet

Christopher's go, 2026-12-04 ("execute small fixes"), the list in the notes' "Next". Built by Claude on the branches `sma-fikser` and, for the team's name, `access-navn`.

| Decision | Why |
|---|---|
| A Spraytekst's words take a click in the room (`marks.css`), and stay click-through on the site | Found in E8b's sweep: on the site the words let a click through to the part under them, so a button under the paint still works. In the room that sent her click to the part under the words. The check that types in every kind of part sent its clicks straight to the words, so it never met the paint; a new check clicks where the pointer is |
| The tab of the part under a Spraytekst placed below the paint as far as it reaches, measured by the room (`clearOfPaint`), instead of a fixed 60 px; a hidden part's band there grows to hold its tab | With the words taking clicks, a tab under the paint can't be clicked. K1's "lower" never applied (the spray's script lies between the two parts, so `.sp + .s` matched nothing), and 60 px doesn't clear large, tilted words on a PC. The check clicks every corner of that tab at a phone's width and a PC's, and of the band's |
| Access's team renamed from `icy-resonance-0cf9` (Cloudflare's own pick) to `filmlabung`: `ACCESS_TEAM` in `wrangler.jsonc`, the team name in Cloudflare's Zero Trust settings (Christopher) | The team name is in the address of the login page Bilge sees. Both must change together: the code checks Access's keys and the token's issuer under the team's name, so while they differ, nobody gets in. Cloudflare frees the old name for anyone; the code then trusts only the new one, and the application's AUD tag, which the rename keeps, still has to match |

## 2026-12-04: a draft of its own in Klipperommet (module E10)

Christopher's go, 2026-12-04 ("execute e10"), before /kurs/ first shows a course: from that day every save of the page is live about two minutes later. Built by Claude on the branch `klipperommet-e10`; the calls below are Claude's. How it works: README, "A draft of its own".

| Decision | Why |
|---|---|
| The draft is a file of its own beside the page (`src/data/utkast/`), made by Lagre in the room while `/kurs/` shows the page; Publiser writes the page from it and takes it away | The plan's E10. On GitHub, it follows her between machines and has a hidden page to show others; the page's own file, which the build, Kalender and Hjem read, stays what visitors see |
| Only while `/kurs/` shows the page; otherwise Lagre saves the page itself, as before | Nothing to hold back then. A draft kept while the page is hidden would have to be published before the switch is turned, or the switch would show an older page: a trap at the very step that makes a page public |
| The forms keep saving the page itself, live at once on a page `/kurs/` shows | The plan's open question (forms and draft drifting apart), solved by the version check already there: the draft records the page's version it began from, and a draft begun before a save in the form is said so (the warning), never published over it unseen. The forms stay the plain way for a quick fix (a course full), and nothing changes in them for Rawad or Bilge. Not taken: the forms editing the draft, with Publiser as a button there, which would change every save in the forms and needs a workflow |
| Publiser in the room only, not as a button in the forms | The draft is made in the room, and its overview is the approved last look before anything goes live (E7a) |
| Page and draft change in one commit (git's own steps: tree, commit, main moved on, never forced), each file held to its version | One press, one commit, one run of the checks, one notice if stopped; never a page published with its draft left behind. GitHub's single-file saves (used until now) can't change two files at once |
| Lagre stays where it was, Publiser beside it while `/kurs/` shows the page; Lagre then plain, Publiser orange | Lagre never changes what visitors see, Publiser does: the orange is for the one that puts it live. On a PC the name's column narrows below 1400 px, so the bar stays one line from 1280 px (E7a) |
| Who saved the draft and when kept in it, and said when the room opens it | Two editors, and more than one machine: whose draft it is matters |
| Not built: throwing a saved draft away in the room | Not in the plan; to add if it turns out to be needed (Open in the notes) |

## 2026-12-04: typing straight on the page in Klipperommet (module E8b)

Christopher's go, 2026-12-04 ("execute 8b"), the same day as E8a, ahead of Bilge's try (the plan had E8b after it, and only if she wanted it). Built by Claude on the branch `klipperommet-e8b`; the calls below are Claude's. How it works: README, "Typing on the page".

| Decision | Why |
|---|---|
| On a computer only; on a phone a tap does what E8a does | On a phone the keyboard would cover the page she tapped, and the panel's sheet the rest (E8a's reason). E8a's pointing is a computer's too |
| Words become the browser's own place to type in (`contenteditable`), the cursor where she clicked; the panel opens at the same field and follows letter by letter; the tag names the field and says what the form would refuse there | The usual way on-page editors type (Squarespace, Wix, Storyblok). Kept plain (pasted as plain words, no bold, nothing dragged in), as the form's fields are plain. Not the browser's `plaintext-only`, which in Chrome shows every space in the page's code and so added a line to each headline as she started. The rules stay the form's, said in the same words as the panel |
| Only words the page shows as they are stored (`typeable` compares the two, as the page tidies them); the rest keep E8a's way, the cursor in the panel's field | A date shown as "22.–26. februar", "15 plasser", «a quote» or "01 Idé" can't be typed back into the field without guessing. The parts' markup is left as it is, so visitors' pages stay byte for byte the same; wrapping the field's words in their own element in five parts would make the quote, a photo's name, a day's title and a plan's line typeable too, at the cost of changed pages: not now |
| Drawn when she leaves the words (a click elsewhere, Esc, Enter in a field of one line), not at each pause; a drawing back meanwhile waits too | Drawn while she types, the part is put in anew under her cursor: the cursor and the letters typed since go (the plan's reason to wait with E8b). Her words are on the page already as she types; only the page's own way of showing them (a headline's last line in colour, its size) follows when she leaves |
| A question she types in stays open, also when drawn anew; Chrome's click from a space typed in it is ignored | Otherwise the question folds shut as she types a space, and again once drawn, hiding what she wrote |
| A field of one line stays one line: Enter leaves the words, lines pasted are joined. In a field of several, Enter does what it looks like on the page: a new line in a headline or a list, a new paragraph in a text, and Shift+Enter a new line within it | As the form's one-line fields work; and as a word processor works, since on the page she sees paragraphs, not the form's empty lines. The words are read back as she sees them (README) |
| Starting words in brackets are chosen whole at the click, so her first letter replaces them | Otherwise she types beside "[Skriv overskriften her]" and has to delete it first |
| Spaces as the page shows them: one between two words, none round them | The page's own space before "Vises ikke ennå" would otherwise make two where she typed one |

## 2026-12-04: a click on a word opens its field in Klipperommet (module E8a)

Christopher's go, 2026-12-04 ("execute 8a"), on Claude's advice to split E8: E8a, a click on a word opens the panel at its field, now; then E7b (the gift); E8b, typing straight on the page, only if Bilge wants it (the page is drawn anew after each pause, which would lose her cursor, and every field's rules would have to work on the page). Built by Claude on the branch `klipperommet-e8a`; the calls below are Claude's unless named. How it works: README, "A word clicked".

| Decision | Why |
|---|---|
| In the room's drawing only, each element showing words from a field says which (`data-felt`), written by the parts themselves (`delen`, `siden` in `deler.ts`) | The usual way for an editor on the page (TinaCMS's `tinaField`, Storyblok's editable attributes). Guessing the field from the words would go wrong where two fields say the same. The built pages are byte for byte as before: `node checks/uendret.ts main` finds only the room's own script changed |
| In a part, the field's place in the part (`items.0.question`), the part's number added by the room from its mark; a field of the whole page after a slash (`/course.price`) | First built with the whole place (`sections.2.items.0.question`): moving a part then changed the drawing of every part it passed, so the room put them in anew, restarting their films and entrances. The checks for moving and dragging caught it |
| Words the page makes from a field say that field: the days and dates, "15 plasser", the sign-up's line and button (Påmelding), Nedtelling's line and numbers (the date it counts to), "Bildet er ikke valgt ennå" (the photo). The page's own words and other files' (a film's own text, the team's jobs from Om oss) say none | Where she would change them. So the sign-up button in Oppfordring opens Påmelding in Hele siden, its words' field; the part's own fields are a click on its edge, or its mark, away |
| On a computer the cursor goes into the field, at the end of what is there; on a phone the field is shown and lit, and the keyboard stays down | Christopher: "click a headline, land on «Overskrift»". On a phone the keyboard would cover the page just tapped |
| A word on a part's own button or link: the button does its own thing, and the panel goes to the field | Christopher's rule for a click on a part (its own buttons do their own thing) kept; a question's words, a pass's job and a clip's day are on their buttons, and would otherwise lead nowhere |
| Each list item keeps its place in the form's list (`index`); each fact on the page knows its field (`factsFor`, `factFields`) | A list leaves out an item with nothing written, so its place on the page can differ from the form's |
| The tops are handed their function by `CoursePage.astro` instead of importing it | An import in the tops swapped the course page's two stylesheets (found by `uendret.ts`), and the page-wide rules in one reach the parts in the other |
| `checks/felt.spec.ts` gives each field for words a mark of its own ("Idé ⁂12") and holds every marked word on the catalogue page, both course pages and all four tops to the very field that holds its mark | Comparing the words themselves flagged chance matches ("Regi" in a film's credits). Tried by taking the field off the answers' words and by giving the jobs the wrong field: both caught |
| Pointing first, on a computer: a dashed line round the words a click would open, and a tag naming their field ("Spørsmål", "Hele siden · Pris"). Only the smallest words under the pointer; marks shown or hidden; not on a template tried, where the part's line now goes too | Christopher, after trying it: to see the page's separate pieces before clicking. He asked to go straight to the full version (the line and the tag) rather than the line first. The line and the tag follow exactly where a click opens a field; the part's line had shown on a template tried, where a click does nothing |
| Photos: not now | E8a is the words; a click on a photo opens its part, as before |

## 2026-12-04: a click on a part opens it in Klipperommet

Christopher's idea after trying E7a, 2026-12-04: click a part of the page to edit it, also with the marks hidden. His go for whole parts, working whether the marks are shown or not (Claude's advice: one rule); a click going straight to the field a word comes from waits for E8. Built by Claude on the branch `klipperommet-klikk`.

| Decision | Why |
|---|---|
| A click anywhere on a part opens its fields, marks shown or hidden; on the top of the page, "Hele siden" at "Toppen" (lit). The page stays where it is | What site editors do (Squarespace, Wix). With the marks hidden there was no way to a part but "Delene". A click mid-part that scrolled the page to the part's top would lose her place |
| A part's own buttons and fields do their own thing; a link opens its part, as it leads nowhere in the room; a click that ends a selection of words does nothing | Questions, cards, the ticker's pause and the photo zoom must still be tried in the room |
| With the marks hidden the open part keeps its line (E7a hid it); a part pointed at with a mouse shows a thinner one | So it can be seen which part the panel shows, and that a part can be clicked |
| Going straight to the field a word comes from: not now | The room doesn't know which field each word on the page comes from; marking that in all 17 kinds is E8's work (typing on the page), and E8 comes only if Bilge wants it |

## 2026-12-04: Klipperommet's look and words (module E7a)

Christopher's go, 2026-12-04 ("execute E7a"), after the plan (PROJECT_NOTES, KLIPPEROMMET_PLAN_2026-12-03.md). His calls the same day: the look from three still pictures of the real room, C (the marks in the room's own black and orange) over a clapperboard look (busier, harder to read) and signal blue (Claude's first lean, withdrawn once C held up on an orange course page); Claude's four suggestions (arrows only for Angre and Gjør om, a shorter line under the name, three rows on a phone, the open part's frame and the hidden parts' bands); Angre and Gjør om showing the field they changed; "Skjul merkene" as one button; the overview as Publiser's confirmation, with "Oversikt" in the bar to open it any time (his idea, in place of a separate zoom); the panel organised, with some orange and her typed text white. Built by Claude on the branch `klipperommet-e7a`; the calls below are Claude's within those unless named. How it works: README, "Klipperommet".

| Decision | Why |
|---|---|
| The room in black and orange with the site's own letters (Archivo, Big Shoulders Display, loaded as every page loads them), square corners, and Lagre as the site's orange button with its cut corner. Orange is for what she does and where she is: Lagre, the field she is in, the choice made, a group's name. What she types is white; the page and width chosen in the bar are paper | The plan: the room made FilmLab Ung (Christopher). One rule for orange keeps it meaning something. The accessibility check covers the room's colours |
| The marks: a black tab with a white edge, its number in orange; the open part has a white line inside its edge and a black one inside that | Christopher's pick (C). The white edge keeps a mark apart from every background a part can have (black, white, the five page colours, the darkroom, a photo); tried on an orange course page before the pick |
| The panel: each group is a card with its name in orange; the field she is in has its name in orange and a bar beside it; a list's items are cards, the open one marked; "Legg til" dashed with a +, "Fjern" in red | Christopher: the panel was "a run-on and hard to distinguish". The groups' names were small grey capitals, and every field looked the same |
| The bar on one line on a PC from 1280 px: the name and where a save goes; the page, the width, Hele siden; Delene, ↶ ↷, Oversikt, Skjul merkene; at the right the line about the draft and Lagre, which go together if the bar ever wraps. Oversikt and Skjul merkene show their words from 1500 px, below that their pictures, with the word on pointing and for screen readers, as Angre and Gjør om. On a phone three short rows | Lagre wrapped onto a second row on a PC (E5). Measured: with every word the bar needs some 1490 px; this way 1237 at 1280 |
| "Publiser" when `/kurs/` shows the page (it was "Lagre og publiser"), otherwise "Lagre". The line under the name says only whether the page is shown ("Kurset vises ikke for alle ennå"). The line by Lagre, always there: "Utkastet huskes på denne maskinen", or "… bare til fanen lukkes" where the browser keeps nothing | The plan (Christopher). The button now says where a save goes, so the line needn't. A private window keeps nothing, which the room handled without saying so (E4) |
| Publiser shows the overview first, with "Godkjenn og publiser" and "Noe er ikke riktig? Gå tilbake" (Esc too). Lagre, while `/kurs/` doesn't show the page, asks nothing | Christopher's idea: the confirmation the plan asked for, made a last look at the whole page. A save to the hidden page can be put right with the next |
| The overview shows the page as visitors will see it: without the hidden pages' strip and list, and without the parts not finished yet, which it counts under its title. At a phone's width, small enough to show some two screens, with a dashed line where each 700 px screen ends (a phone's screen with the browser's bars). Nothing in it can be pressed, and its films stand still. It is drawn from the drawing already in the frame, into a frame of its own as tall as the page | No new drawing is asked of Cloudflare (the free plan's time). One tall frame rather than one per screen, which would run the page several times over |
| Every size of a course page taken from the screen's height is now `var(--skjerm, 100svh)` (8 files); the overview sets `--skjerm` to 700 px. A check (`src/lib/skjerm.test.ts`) keeps it so, the photo zoom and Store bilder's fallback for old browsers aside | In a frame as tall as the page, the screen's height is the whole page: the top and the parts set to full height would fill the overview. Without `--skjerm` the value is exactly what it was, so visitors' pages behave as before |
| "Skjul merkene": one button hides the marks, the bands of the parts not on the page and the open part's line, and stays so as pages are opened; pressed again ("Vis merkene"), they are back | Christopher's pick, over marks shrinking to their numbers until pointed at (a phone has no pointing) |
| Angre and Gjør om show where: each step remembers the field it changed; the panel scrolls to it, opens the item it is in and lights it up for 1.6 s (an outline, with less motion). The keyboard stays on Angre. A step in Hele siden also scrolls the page to its top | Christopher's yes, after Claude's advice that it helps when undoing several steps, or a change in another part or in a folded item |
| "Se eksempler ↗" above a part's panel and by each kind in the gallery, opening the catalogue page in a new tab at that kind (`#del-<kind>`). There each kind is folded in the browser's own fold, the one linked to opened by a small script, with "Åpne alle" (then "Lukk alle"); without scripts each opens with a tap | The plan |
| The catalogue's Oppfordring and Spraytekst examples share one fold: the four Spraytekst examples now lie between Oppfordring examples, and a fifth Oppfordring, on "Foto bak", is added under the last | A Spraytekst lies across the edge of the parts either side of it. Two lay from Sitat into Oppfordring and from Oppfordring into Sted, so folding by kind would have cut them in half. The new example keeps a Spraytekst over a photo background, as the first one had |
| A part with no size (not drawn: in a closed fold) waits for its entrance as a part below the screen does (`inngang.ts`) | Otherwise the folded examples would never play their entrance. On every other page each part has a size, so nothing changes there |
| The forms' help texts name the editor's address, written out: "Kurssiden: kurset", "Kurssiden: mellom kursene" and "Delene på siden" | Pages CMS shows a help text as plain text (in its source the description is a text node, no Markdown), so it can't be a link: the plan's "clickable if Pages CMS allows" |

## 2026-12-04: photos in Klipperommet (module E6)

Christopher's go, 2026-12-04 ("execute e6"), after the plan (PROJECT_NOTES, KLIPPEROMMET_PLAN_2026-12-03.md): pick from the site's photos (small previews), upload a new one (saved at once, usable after the next update, and the room says so), set the focus point by tapping where the people are with the phone and PC crops shown, the description required as in the form. Built by Claude on the branch `klipperommet-e6`; the calls below are Claude's within the plan. How it works: README, "Photos in the room".

| Decision | Why |
|---|---|
| The list's small copies are made when the site is built, by a file of its own under `/klipperommet/` (`bilder.json.ts`, 240 and 640 pixels, WebP), read by the room's script. The list and the field show the 240 one only | The room is drawn on request, where photos come only as their original files (E1). Behind the door like the rest of the address. All 20 photos at 240 weigh 146 kB; letting the screen choose fetched the 640 ones on a sharp phone (593 kB) for a list of thumbnails |
| The list is every photo in `src/assets/` but the supporters' logos, the field's own folder first (where an upload goes) | What the form's media folder offers; the logos have a folder of their own there. The course page's photos are kept apart from the rest of the site's, as in the form's folder |
| An uploaded photo is made anew in the browser: at most 2400 pixels on its longest side, upright, as a JPG, and with nothing else from the phone's file | The repository is public, and a phone's photo carries where and when it was taken; a canvas keeps only the picture. A phone's 12-megapixel photo is 3–8 MB; the site's largest copy is 1920 pixels. The browser does the work, so Cloudflare's 10 ms per request isn't spent on it (checked: none of the site's photos so far carry a place) |
| It goes up as a new file through the same GitHub App, never over one that is there, under a plain name with a number added if taken, named "Create … (via Klipperommet)" | The form's own rules for uploads (plain names); the notice to post@ already knows the name as an upload ("Media"). Only into a folder a course form's photo field uploads to, read from `.pages.yml` |
| An upload can't be picked until the site has it; the room asks the list every 10 seconds and says when it is ready | A page can only be drawn with a photo the site was built with: picked earlier, the room would show "Noe mangler" until the update (the plan's "can be used after the next update"). Asking the list itself also finds it when a newer save took over the checks |
| The focus point: a tap on the photo, one step for Angre; the two number fields stay under it; the crops shown are 9:16 and 16:9 | The plan's "tapping". Tapping, not dragging, so a finger can still scroll the panel over the photo. The numbers are the keyboard's and screen readers' way (the picture is hidden from them). The page keeps the point in every frame, so the narrowest and widest frames show how much goes; the page in the frame shows the real cut |
| A photo picked moves the keyboard to its description when that is still empty | The form requires it (the plan: "the description is required, as in the form"), and the panel says so at the field |
| The description's help text gets an example ("For eksempel: To jenter filmer en scene i studioet på Kulturkammeret."), in the shared field `beskrivelse` (course parts and Hjem), rather than a filled-in example that counts as unfinished until changed. Christopher's yes, after Claude's advice | An empty description already counts as unfinished: the form won't save it and the room says "Må fylles ut". Text to delete first, or brackets left in, would hide the photo from the live page without a word; grey example text inside the field goes as she types. For search engines a plain, specific sentence is what counts: Google warns against stuffing descriptions with keywords |
| Left for E7a's look: the list and the focus point are in the room's present white and blue | The look is E7a's job |

## 2026-12-03: Klipperommet's door and key (module E5)

Christopher's go, 2026-12-03, after the plan (PROJECT_NOTES, KLIPPEROMMET_PLAN_2026-12-03.md). Built by Claude on the branch `klipperommet-e5`; the calls below are Claude's within the plan unless named. How it works: README, "The door and the key".

| Decision | Why |
|---|---|
| The door is Cloudflare Access (a code by e-mail), and the server checks Access's token again at every request: signature, team, application, dates, and an address on our own list. Web Crypto, no package (the plan) | A mistake in Access's settings, or Access switched off, can't open the door. The check is some 40 lines and needs nothing from outside |
| The editors are a secret on Cloudflare, `REDAKTORER`, written as e-mail programs write it ("Bilge <address>, …"); the name is what a save is signed with. A new editor goes into Access's policy and into it | Access's token carries only the address. Addresses stay out of Git (the plan). Two places to change, said in the README, rather than the door trusting Access alone |
| `KLIPPEROMMET=local` opens the room with no door and no saving, only where there is no list of editors. The test copies and the Mac use it | The copy on the Mac hands the code every request as for filmlabung.no, so its address can't tell it from the real site (found while building). On Cloudflare there is always a list, since "on" needs one, so "local" can't open it there |
| A GitHub App owned by the organisation, installed on this repository only, with Contents (write) and Checks (read). Each hour's key is asked for with only this repository and those two permissions. Its private key is pasted in as GitHub gives it: the code puts the general header around it | Not tied to anyone's account (the plan). A key asked for narrowly can do no more even if the app is given more later. No `openssl` step at setup or when the key is changed |
| Saves are named "Update src/data/kurs.json (via Klipperommet)" and signed with the editor's name and the site's own address (`klipperommet@nettside.filmlabung.no`) | The notice to post@ then knows them as it knows Pages CMS's saves (one more name in `varsel.ts`, the plan), and says who saved. No editor's address goes into Git |
| The server checks a draft again before saving: the form's rules, and, for the page `/kurs/` shows, that it can be shown. It saves the draft in the tool's own layout, whatever the browser sent | The browser is never trusted on its own (the plan). A shown page that can't be shown would be stopped by the build anyway; saying so before saving spares a failed run and a notice |
| A save carries the version it began from; GitHub refuses it if the page was saved since, and the room shows E4's warning with the page as saved now. "Behold utkastet" now means her draft replaces that page when she saves, and the warning says so; before (E4) it only hid the warning until the next reload. The version a save replaces is no longer part of Angre | Without it, a kept draft could never be saved: every save would be refused again. Angre changes what she sees, not what she has chosen to replace |
| On filmlabung.no the room starts from the latest save on GitHub, not the files the site was built from; if GitHub can't be reached it says so | A save in Pages CMS is in the room at once, not two minutes later; an older page would only be refused at Lagre |
| The button says "Lagre og publiser" when `/kurs/` shows the page, otherwise "Lagre", with a line saying where the save goes. After a save the status line asks the checks every 10 seconds for up to 15 minutes: "Publisert ✓", "Lagret ✓", or "Stoppet" with a pointer to post@ | The plan's "a save button that says whether the save goes live now", and its status line. The checks' result is read from GitHub (Checks: read), the same run that puts the site live |
| Left for E7's read-through: on a PC, Lagre wraps onto a second row in the bar | The bar works at both widths; its look is E7's job |

## 2026-12-03: one sentence that says what FilmLab Ung is, and labels for search engines

Christopher's go, 2026-12-03 (step 3 of the action plan in the Claude Doc "FilmLab Ung — SEO & AI Search Framework"). Built by Claude on the branch `sok-og-ai`.

| Decision | Why |
|---|---|
| One sentence says what FilmLab Ung is: "FilmLab Ung er et gratis filmverksted for unge mellom 13 og 20 år på Kulturkammeret i Arendal." It is a field in the editing tool (`about` in `site.json`). The wording is Claude's draft | Search engines and AI tools lift a plain "what, for whom, where" sentence, and no page had one. "Filmverksted" is the word the national registry gives as the organisation's first activity |
| The sentence stands on its own line at the bottom of the footer of every page, above the © line, not on Hjem's poster or above Om oss's screens. Christopher's choice, after seeing it under the logo (looked off-centre and untidy) and under the social icons | Robots read the whole page, so where it stands matters less than that it exists. The footer puts it on every page and leaves the designed first screens as they are; the poster's facts already say the same to people. Visible, not hidden: Google's rules count text hidden only for search engines as spam, and AI tools quote what is on the page |
| Labels in schema.org's "Organization" format on Hjem: name, the sentence, address with postcode, phone, e-mail, logo, the four social profiles, the organisation number | They help Google tell FilmLab Ung apart from other "film labs" and tie the site to its profiles. They are not for AI citations: a 2026 study found adding such labels made no difference there. Hjem only, as Google suggests |
| The postcode is a field in the form; the organisation number is in `site.json` but not in the form | The postcode moves with the address; the number never changes |
| The logo in the labels is the square icon, `public/favicon-192.png` | Google wants a square image of at least 112 px, and it is the icon Google already shows for the site |

## 2026-12-03: Klipperommet draws one part at a time

Christopher's choice (2026-12-03), over Workers Paid ($5 a month): the room has only the parts that changed drawn, so each drawing stays inside the free plan's 10 ms. Built by Claude on the branch `en-del-om-gangen`; the calls below are Claude's, made while building. How it works: README, "Time, and one part at a time".

| Decision | Why |
|---|---|
| The server still draws the page around the parts (the top, the list of what visitors don't see yet, the head with its fonts); only the parts the room already has are left out, each an empty placeholder | Measured on the Mac: the page around the parts costs almost nothing (0.1–0.5 ms); the parts are what grows. And all that depends on the parts around them (the fonts, the list, the spray paint) stays exact, with no second copy of that code |
| What the room has is told by fingerprint: a SHA-256 of everything the part is drawn from (the part with its number, the page's own fields, what lies over and under a Spraytekst, the build of the site) | The same inputs give the same drawing, so the server can tell what to leave out without knowing what the frame shows. The number is in it because two kinds use it in their ids (Film fra oss, Dagsplan): a move or a removal draws the parts from that place on again. The page's own fields are in every part's (some kinds show the course's facts; "Foto bak" falls back on the top's photo): a change under "Hele siden" draws every part, as before. The build is in it so a part drawn before an update of the site is drawn again after it |
| The fingerprints travel in headers (`Klipperommet-Avtrykk` out, `Klipperommet-Har` back), not in the page or the draft | The page drawn must stay exactly its hidden page (E1's check), and the draft sent must stay the content file byte for byte (E3's check) |
| `draw.ts` puts the kept parts back and hands the room the whole page; `room.ts` and `swap.ts` are unchanged | E3's promise: either way out of the time limit changes only `draw.ts` and the drawing address. All the room's checks now run on pages put together this way. Two small changes beyond those two: `kept` passed down to `Parts.astro`, and the line below |
| What lies over and under a Spraytekst is worked out in one place, `lyingOn` in `deler.ts`, used by `Parts.astro` and by the fingerprint | A second copy could drift, and the room would keep a Spraytekst in its old colours |
| In a page put together, each script once; a script whose part went is put back at the end of the course page | A kind's script comes with the first part of its kind drawn: hide that part, and the others of its kind are kept without it. Written into a new frame (another page and back), they would never start |
| A drawing Cloudflare turns away (503) is asked for again after 1 and then 3 seconds, unless a newer draft is waiting | Over the limit, Cloudflare refuses now and then, not each time (E1: 41 of the last 100). A newer draft holds the same change |
| The check for starting words (`startingWords` in `deler.ts`) folds the 19 starting phrases once, not at every comparison | Measured: once the parts were left out, reading the draft was most of a drawing's time (40 Dagsplan parts took 10 ms just to read, in Node; now 0.8). The same answers (`npm test`), and the public pages are byte for byte the same |

**Measured: what visitors get** (2026-12-03). `node checks/uendret.ts main`: 456 of 458 files byte for byte the same. The other two are the room's own script, under a new name as its content changed.

**Measured: the time** (2026-12-03, on the Mac, the whole request, median; a request that draws nothing takes 2.4 ms). A course page with the catalogue's 74 parts: drawn whole 12.9 ms, one part changed 5.0 ms (before the starting words were folded once: 18.5 and 9.1). The real course page whole: 3.1 ms. The catalogue page whole: 11.9 ms (was 15.7). Measured on Cloudflare the same day (below).

**Measured on Cloudflare** (2026-12-03, about 13:10; Christopher's go). E1's way: a temporary Worker, `klipperommet-maling-tmp`, with its own settings file outside the repo (the built server code, `KLIPPEROMMET` on, nothing else: no files, routes, secrets or other bindings, logging and observability off), on workers.dev only. Drafts sent from the Mac one after another, in three passes (the last two a quarter of a second apart: `wrangler tail`, which reads each request's processor time, passed on too few of them otherwise). A part "changed" is one the room doesn't name as kept, so the server draws exactly one part, as after a change in the room. The Worker was deleted straight after (Cloudflare: "This Worker does not exist on your account"; its address answers Cloudflare's error 1042); filmlabung.no answered 200, and its /klipperommet/ 404.

| Drawing | Requests (read in the log) | Processor time per request: median | 9 in 10 at most | Worst | Over 10 ms |
|---|---|---|---|---|---|
| The real course page (4 parts), one part changed | 110 (31) | 4 ms | 5 | 26 | 1 of 31 |
| Ferieuke's parts (9), one part changed | 110 (18) | 3 ms | 5 | 6 | none |
| The catalogue's 74 parts on the course page, one part changed | 150 (26) | 7 ms | 9 | 20 | 2 of 26 |
| The same, nothing changed | 50 (9) | 7 ms | 24 | 24 | 2 of 9 |
| The real course page, whole | 70 (9) | 3 ms | 5 | 5 | none |
| Ferieuke's parts, whole | 70 (9) | 4 ms | 7 | 7 | none |
| The 74 parts, whole | 70 (13) | 22 ms | 53 | 67 | all 13 |
| The catalogue page, whole | 70 (14) | 24 ms (E1: 27) | 36 | 82 | all 14 |

All 650 were answered: Cloudflare refused none this time. The first drawing on the new copy, which also loads Astro: 16 ms (E1: 48).

What it means: a change on a real course page takes 3–4 ms, well inside the free plan's 10 ms. On a page with 74 parts it takes 7 ms, inside nearly every time: what is left there is the page around the parts, which still grows with their number (reading the draft, the fingerprints, the list of what visitors don't see yet). No real course page is expected to be that long; if one ever is, Workers Paid stays the way out.

**New checks** (`checks/rommet.spec.ts`): a change draws only the parts it reaches; after each kind of change (typing, a Spraytekst added and moved, the background over it, a Dagsplan added and moved, a part hidden, the page's colour and name, a part removed and Angre, a template tried and given up), the page in the frame is the page drawn whole; a page put together runs on its own in a new frame; a refused drawing is asked for again. Each of the middle two was run once with a deliberate mistake (what lies over a Spraytekst left out of its fingerprint; the lost scripts not put back) and failed, as it should.

## 2026-12-03: Løpebånd moves again; every animation name belongs to one file

Found in Christopher's S23 check of Klipperommet E2, 2026-12-03 (the band stood still on the catalogue page, also on the live site). His go; built by Claude on the branch `lopebaand`.

| Decision | Why |
|---|---|
| The band's animation is called `band` (was `tick`) | Utstyrsliste (batch 4, second half) also had an animation called `tick`. Animation names are shared by the whole page (Astro scopes a component's styles, not its animation names), so the band played Utstyrsliste's and stood still. Measured after: 70 px a second in Chrome and Safari's engine, as designed |
| A check (`src/lib/animasjoner.test.ts`, in `npm test`) fails if two files use the same animation name | The fault is silent: nothing breaks, a part just stops moving. The check names both files |

## 2026-12-03: the parts in Klipperommet's room (module E4)

The plan's module E4 (Christopher, 2026-12-03): add a part from a gallery, show and hide, move (dragging, and buttons for the keyboard), remove, "Start fra en mal" with a preview, Angre and Gjør om, and the draft kept in the browser with a warning if the page was saved elsewhere since. Built by Claude on the branch `klipperommet-e4`; the calls below are Claude's, made while building. How it works: README, "The parts in the room".

| Decision | Why |
|---|---|
| "Delene" in the bar opens the list of parts, laid out as K1's form: a row per part with its grip (⋮⋮), number, kind, headline, "Skjult", and ↑ ↓; "Legg til en del" and "Start fra en mal" under it | K1 had this list only in its form view, which the room doesn't have. A list is where dragging works: a part on the page is a screen or more tall |
| The gallery is a plain list: every kind of the form, each look a button, the form's words about the looks, and a link to the catalogue page. No drawn previews | The brief: the plainest sound option. The page shows the new part in its look at once, and the look can be changed in its panel. A drawn preview would cost a drawing per look, and the catalogue page is already over the free plan's time |
| A new part goes at the end of the list, with the starting values the form gives (also inside "Visning"), `_block` first | As the form adds one, and as saved parts are stored. Dragging it up is one move |
| "Vis på siden" is the form's own field (Vises, Skjult), first in the part's panel, not K1's switch | The panel is the form (E3), and the form stores those words |
| A part not on the page is a striped band in its place with its mark ("Skjult", or "Vises ikke" for one with nothing to show yet), as K1 shows a hidden part. The room puts it there | The drawing leaves such parts out (the page must stay its hidden page), so they would have no mark to be opened by |
| Moving: K1's "Flytt opp" and "Flytt ned" in the panel; ↑ ↓ in the list; dragging a row by its grip with pointer events | One piece of code for a mouse, a finger and a pen. Only the grip takes the touch (`touch-action: none`), so the list still scrolls. The rows around the dragged row move, never the row itself, so the pointer stays with it. The buttons are the keyboard's way and WCAG 2.2's alternative to dragging; the keyboard stays on the button, at the part's new place |
| `swap.ts` keeps the longest run of elements that kept their order (a longest common subsequence), not the first that matches | Before, a part moved from the bottom to the top drew every part it passed anew; now only itself (tested). The part moved starts from the beginning, E2's rule for a part put back |
| `draw.ts` sends no draft the frame already shows, and hands back the draft each drawing was made from | "Bruk malen" after trying a template, or a word typed and taken back within the pause, would draw the same page again. The room needs the draft to know when the frame shows a template tried. The call itself is unchanged |
| Removing asks nothing; the note says Angre brings it back, and the keyboard goes to Angre | The brief: Angre instead of a question each time |
| A template is tried in the frame (her top, look and facts, the template's parts, no marks) before "Bruk malen" puts its parts in the draft; "Tilbake" goes back | The plan's preview: nothing changes until she chooses. The same rule as the form's button (only the parts change). The templates reach the script through the room's page, not imported into it (E3's rule: the browser's script is public) |
| Angre and Gjør om: one history per page of whole drafts (at most 100 back), each step with a few words for the note and the panel to show where it happened. Cmd+Z and Cmd+Shift+Z (Ctrl+Z, Ctrl+Y) outside text fields | Whole drafts are the simplest that can't go wrong; a course page's draft is a few kB. The note ("Angret: 2 · Fakta: «Vis på siden» Skjult.") says what was taken back |
| Typing in a field is one step, from the first letter until she leaves the field. Inside a text field, Cmd+Z is the field's own | The brief asked for the plainest sound behaviour. The room never takes the keys a text field needs, so the field's own undo works as everywhere, and the draft follows the field; the Angre button takes back her whole edit of the field at once |
| The draft is kept over a reload; Angre's history is not | The draft is her work; the history is a safety net while she works. Keeping it would store up to 100 drafts |
| The draft in localStorage, on the room's page only, one per page, with the version of the file it began from; forgotten once it is the page as saved again; every read and write in try/catch | The plan's choice 7. Nothing is stored on public pages (checked: only the room's script uses it, and no public page links that script). A browser that keeps nothing still has a working room (tested) |
| A file's version is git's id for its content (what `git hash-object` prints), made by the room's page; `savedSince` in `draft.ts` is the one place versions are compared | GitHub gives the same id for a file and asks for it on a save (its own version check), so E5 can pass GitHub's in unchanged (tested against git). Made on the server: the browser's own hashing needs https, and a phone on the Mac's wifi has plain http |
| The warning offers "Behold utkastet" and "Begynn fra den lagrede siden" (one step for Angre), and comes back at each reload while the draft is from before | She decides, and nothing of hers is lost without Angre. What Lagre does with a draft from before is E5's (GitHub refuses it) |
| The bar: "Delene" before "Hele siden", Angre and Gjør om after them. The small line now says "Utkastet huskes i denne nettleseren, men lagres ikke ennå" (E3: "Endringene lagres ikke ennå") | On a phone the bar stays three rows, as in E3. E3's words said nothing was kept, which is no longer true |
| A note over the top of the page says what was just done, for six seconds (K1's note), and screen readers read it | The page changes out of sight while the panel is open, and Angre's note says what it took back |

**Measured: what visitors get** (2026-12-03). `node checks/uendret.ts klipperommet-e3` (the branch this starts from): 454 of 458 files byte for byte the same. The four others are the room's own script and stylesheet, under new names as their content changed; no public page links them.

**For Christopher to look at** (choices K1 left open, made the plainest way): "Delene" in the bar; the gallery as a plain list; a new part at the end; Angre and Gjør om at the end of the bar; the note over the top of the page; the warning's words. Bilge's try of the real form can change any of them.

## 2026-12-03: Klipperommet's room (module E3)

The plan's module E3 (Christopher, 2026-12-03): /klipperommet/, the course page in a frame with K1's marks and a panel made from the form, changing as she types. Built by Claude on the branch `klipperommet-e3`; the calls below are Claude's, made while building. How it works: README, "The room".

| Decision | Why |
|---|---|
| The rule check `maler.test.ts` kept to itself is `src/lib/regler.ts`, used by that test, by the panel and (E5) the server. It now also checks a number's lowest and highest value and a part of an unknown kind, and counts a stored null as empty | The plan's choice 3: one check, so the three can't disagree. The additions are the form's own rules, which the templates never needed; the tool stores null too |
| `.pages.yml` is read when the site is built, by a five-line plugin in `astro.config.mjs` with the `yaml` package the tests already use | Vite reads no YAML. Reading it on Cloudflare at every request would spend processor time the free plan doesn't have |
| The room's page carries each page's form already put together (`form()`), not the whole `.pages.yml` in its script | Its script is a file under `/_astro/` like every built script, reachable without the switch; the forms stay behind it |
| The drawing address names the parts it shows in a header, `Klipperommet-Deler: 1 2 4`, not in the page | The marks need each part's number in the form's list (a hidden or empty part isn't drawn, so the order alone doesn't say), and the page must stay exactly its hidden page (E1's check) |
| The page is written into a new frame for each page opened (`document.open`, `write`), not given to the frame as `srcdoc` | With `srcdoc` the page has no address ("about:srcdoc"), and Oppfordring's share script stopped on it (seen while building). Written, the page has the room's address and every script runs as on the site; a new frame each time, so each kind's script defines its element once. Posting the draft into the frame with a form would also give it an address, but the room would then have to ask for each page twice |
| `draw.ts` is the one place that asks the server: the whole draft, after 400 ms without a change, never two requests at once, only the newest draft | The brief: either answer to the drawing-time question (Workers Paid, or one part at a time) changes this file only. 400 ms: long enough to wait for a word, short enough that the page seems to follow |
| `swap.ts` compares the new drawing with the page in the frame element by element under `<main>` and under the course page, as HTML without scripts, keeping each that is the same and putting in a new copy of each that changed. The colour and heading style change on the course page itself | Only the changed part is swapped, so a film playing elsewhere plays on (tested). Without scripts, because a kind's script sits in the first part of its kind: a part would count as changed whenever an earlier part of its kind came or went |
| Scripts are taken out of a swapped-in copy; a script the page hasn't run yet is added once, and a font it didn't have goes into its head | E2's rule (a second `customElements.define` throws). A new look with a script of its own (Dagsplan, Skrives nå) starts as soon as it is chosen (tried) |
| The marks are buttons put inside each part as its first child, with a small stylesheet of their own in the frame (`marks.css`), K1's tab: white, the number in blue, "Endre". Below a "Vises ikke ennå" tape; a Spraytekst's on the right and the part under it lower (K1) | K1's look. Inside the part, each mark comes just before its part when tabbing, and stays with it. The part's own place and size are untouched (K1 moved the part under a Spraytekst down; here the page stays as it will be) |
| The panel's choices are radio buttons drawn as K1's buttons; a list's items fold under the form's own summary line, with Legg til and Fjern as far as the form's limits allow; an emptied field is stored as `""` | A keyboard and a screen reader get a named group of choices with nothing added. The form's words wherever the form has some. Left out instead, a field typed again would move to the end of its group in the file |
| Unchanged, the room hands back the content file's own text; changed, JSON with two spaces and a line at the end | The plan: the editor never changes what it didn't touch. Both course files are in exactly that layout today (the editing tool's); tested byte for byte, and that one change changes one line |
| "Mobil" (390 px, the standard) and "PC" (as wide as the room allows); on a phone the phone's width, without the choice | Phone first; the plainest reading of K1's "Telefon" and "Full bredde" |
| "Hele siden" sits in the bar at the top, not floating bottom right as in K1 | The room itself never scrolls (only the page in its frame does), so the bar is always in view |
| In the room the hidden pages' strip ("Forhåndsvisning av …") is taken off; their list "Vises ikke for andre ennå" stays | The room is a draft anyway; the list says what visitors don't see yet, and why |
| A draft the page can't be drawn from (the hidden page's "Noe mangler") leaves the last page in the frame, and the bar says what is missing | No jump to an error page while she retypes a name; the field says it too |
| Lagre is left out; the bar says "Endringene lagres ikke ennå". "Vis på siden" and picking photos are not in the panel | E5, E4 and E6 |
| The room's header and main are named ("Klipperommet", "Siden"), and the room is left out of the sitemap | The page in its frame has its own header and main, and the scan asks for landmarks that can be told apart. The sitemap names every page drawn on request, and named the room until left out (found by `checks/uendret.ts`; now a check) |

**Measured: what visitors get** (2026-12-03). `node checks/uendret.ts klipperommet-e2` (the branch this starts from): 456 of 458 files byte for byte the same, the sitemap included. New: the room's script and stylesheet, linked from no public page.

**For Christopher to look at** (choices K1 left open, made the plainest way): the frame's two widths; "Hele siden" in the bar; the strip off and the list on; the colour choices as words without K1's swatches (the colours live in `kurs.ts`, which the browser must not import). Bilge's try of the real form (2026-12-03) can change the panel: its order and grouping, which help texts show, and the form's own help where it speaks of dragging, which the room can't do yet.

## 2026-12-03: the parts' scripts start by themselves (Klipperommet, module E2)

The plan's choice 2 (Christopher, 2026-12-03): Klipperommet swaps only the parts that changed into a page that is already running, so each part's script must start whenever its part appears and stop when it goes. Built by Claude on the branch `klipperommet-e2`; the calls below are Claude's, made while building.

| Decision | Why |
|---|---|
| Every script of the course page's parts (14 files, and the entrance, `inngang.ts`) and the film's pause button (`LoopControl.astro`, also on Hjem) is a custom element: it starts in `connectedCallback` and ends what it started in `disconnectedCallback`, through one `AbortController` per element (one that only watches disconnects its observer) | The web's own way, and the one Astro recommends; no package. Each script keeps its code: what it did to each element it found on the page, it now does to itself |
| Named `part-` and the file's name (`<part-timeline>`); the pause button `<loop-control>` | One look at a tag finds its file. Not `del-`, the parts' Norwegian name: `<del>` already means deleted text in HTML |
| A plain `<div>` the script worked on became the element, with `display: block`; a list, a figure or a paragraph is wrapped instead, by an element that takes no place (`display: contents`) | Screen readers get the same page, and the layout is the same box for box. Two style rules reached through a wrapper and were changed with it: the pause button's own (`> loop-control .play`) and the VHS television's (`.tv .toggle`, was `.tv > .toggle`) |
| The entrance is the part's inner box, `<part-inngang>` (Section's `.s-in`, Spraytekst's `.pos`); its observer stays one for the page | Every part has an entrance, so a part put in by Klipperommet decides by itself whether to wait: below the screen it waits, on the screen it shows at once, so nothing flashes while Bilge edits |
| A part put back on the page starts from the beginning: the band refilled, the typing typed again, the leader counting again when seen, the entrance waiting again below the screen. A loop, band or credits the visitor stopped stay stopped (the page itself remembers those) | One rule for every part; Klipperommet puts in fresh copies anyway |
| When a part goes, a film in it is paused and the whole film closed, and its photo, if open large, is closed | "Ends what it started" covers what the visitor started too |
| The observers that start a timer or a film (Undertekster, Skrives nå, Filmstart, the loop) first check that their part is still there | The standard lets an observer report once more after it was disconnected; such a report would start a timer, or a silent film, that nothing stops |
| Gone: `data-gearlist`, `data-call`, `data-tl`, `data-typing`, and the scripts' listeners on the whole page (the photos' clicks, the band's window size) are now the part's own | The element's name does the attributes' job; a listener on the whole page would outlive its part |
| A new check, `checks/delene.spec.ts`, on the catalogue page at phone size: every part starts; one part of each kind, taken out of a page with every other part gone, leaves nothing of its own running; put back, as a fresh copy from the page's HTML and as itself, it starts again | The promise E3 relies on. "Nothing running" is counted, not waited for: the check counts the page's timers, animation frames, observed elements and listeners from before its first script, so it can't pass by not waiting long enough |

**Measured: what visitors get** (2026-12-03). `node checks/uendret.ts klipperommet-e1` (the branch this starts from): 17 of 456 files differ. Hjem (the pause button) and the six hidden course pages (the course, the page between courses, the three templates, the catalogue); the two shared stylesheets of the course pages (`_side_`, `SprayFilter`: one `display` rule per element, and the two rules above); the entrance's script, and the two tiny files that load it (new names, as their content changed). With the scripts, their tags and the styles set aside, every one of those pages is word for word as before. On the wire (gzip): Hjem +161 bytes; a course page about +0.4 kB (its HTML +128 to +199, the shared stylesheet +190, the entrance's script +81); the catalogue page, with all 74 parts and every script, about +1.2 kB. The weight check passes: the catalogue page 176 kB of 300 on a phone (175 when measured on 2026-12-02), the course pages 120–161.

## 2026-12-03: Klipperommet's engine (module E1)

The plan and its technical choices: Christopher, 2026-12-03 (PROJECT_NOTES, KLIPPEROMMET_PLAN_2026-12-03.md). Built by Claude on the branch `klipperommet-e1`; the calls below are Claude's, made while building.

| Decision | Why |
|---|---|
| Astro's Cloudflare adapter, with `worker/index.ts` still first in line and handing Astro only `/klipperommet…`, loading Astro's server code only then | The plan's choice: the site's own parts draw the editor's page, so what the editor shows is what goes live. The forms, the notice and the films never wait for Astro |
| Every public page is still made in Node at build, photos as before (`prerenderEnvironment: 'node'`, `imageService: 'compile'`); sessions off | Proven: `node checks/uendret.ts` built main and the branch from scratch and compared all 456 public files. Every page's HTML and every file already there: byte for byte the same. New: the 30 original photos (4 MB) and one stylesheet, which only the editor uses and no page links to; `_headers` (next line); `.assetsignore`, Cloudflare's own list of what not to upload, never served |
| `public/_headers` writes out Cloudflare's own rule for `/_astro/`: browsers check back each time | Without it the adapter marks those files "keep for a year", a change to what visitors' browsers do and not E1's to make. Checked on the Mac: the same header filmlabung.no sends today |
| The editor's page is drawn by the hidden pages' own files (`[side].astro`; `alle-delene.astro`, which now takes a draft's parts) | Nothing is made twice, and the drawn page can't drift from the hidden one |
| A new check: a draft drawn on request equals its built hidden page, for the course page, the page between courses and the catalogue page. Word for word (photos, the page's own address and the packing of its styles aside), each element's look in Chrome at phone and PC width, and every photo the original file | The plan's promise, "what the editor shows is what goes live", as a test. The styles are read in the browser because the drawn page packs them in one file of its own |
| That look check runs with scripts, photos and films off, every part drawn and every answer open, and takes sizes from each element's box | First built without these, it measured timing, not styles: scripts change parts as they run, an original photo's shape differs from its smaller copies' by a fraction of a pixel, and Chrome gave some sizes differently from one moment to the next |
| Photos on a drawn page come as their original files, through Astro's photo address moved to `/klipperommet/bilde` | The plan: the editor shows the originals. Under `/klipperommet/` the address is behind the same switch |
| The switch: `/klipperommet` and everything under it, with and without the slash, is "not found" unless the setting `KLIPPEROMMET` is `on`; off by default, off on filmlabung.no | The plan's choice 6. Tested both ways, with two copies of the test site |
| In `npm run dev`, the server code hands Astro everything it doesn't answer itself | Nothing is built there: without this, photos and the "not found" page were missing in dev. The forms now pretend to send there too |
| The adapter brings Vite 8.4.1 (was 8.3.8) and wrangler 4.168.0 (was 4.162.0), which Cloudflare's Vite plugin asks for | The public files came out the same. `npm audit`'s five warnings are all one old one about `ws` inside wrangler's local test server, there before (ws 8.21.0 on main too); nothing of it runs on Cloudflare |

**Measured: the time the server takes to draw** (2026-12-03, about 01:00). The free plan allows 10 ms of processor time per request.

| Draft | Parts | Requests (read in the log) | Processor time per request: median | Worst | Over 10 ms |
|---|---|---|---|---|---|
| The catalogue page (`katalog.json`) | 74 | 201 (58 finished) | 27 ms (mean 29.5, 9 in 10 under 43) | 73 ms | all 58; and Cloudflare stopped 41 of the last 100 at 10 ms ("exceededCpu", answered 503) |
| The course page as saved (`kurs.json`) | 4 | 40 (22) | 3 ms | 10 ms | none |
| The course page with the Ferieuke template's parts | 9 | 40 (22) | 4 ms | 17 ms | 1 of 22 |

How: a temporary Worker, `klipperommet-maling-tmp`, with its own settings file outside the repo: the built server code (`dist/server/`), `KLIPPEROMMET` on, nothing else (no files, routes, secrets or other bindings, logging and observability off), on workers.dev only. Drafts sent from the Mac (Cloudflare's Oslo data centre) one after another, first 100 on new connections, then 100 on one, then the two course pages; the processor time per request read with `wrangler tail`, which passed on about a third to half of them. The first drawing, which also loads Astro, took 48 ms. The Worker was deleted straight after (Cloudflare: "This Worker does not exist on your account"), and filmlabung.no answered 200.

Over the limit, so the way out is Christopher's (the plan): Workers Paid ($5 a month), or drawing one part at a time (more code). A real course page fits the free plan most of the time, the catalogue page never.

## 2026-12-02: films can be jumped forward in, in Chrome too

Christopher's go, 2026-12-02 (the open "Chrome film bug"). Built by Claude on the branch `film-hopp`.

| Decision | Why |
|---|---|
| Film addresses (`/video/*`) go through the site's server code, which keeps each whole film in Cloudflare's cache and lets the cache answer the part a browser asks for ("206 Partial Content") | Cloudflare's static files always sent the whole film, even when asked for a part. Chrome then couldn't jump in any film on the site: "Se hele filmen", Film fra oss, the door film's chapters (measured: Chrome could seek to 0 s; with the fix, to the 60 s asked for). Safari coped |
| The cached copy is kept under the film's version (its ETag); browsers get the same caching rules as every other file | A film replaced under the same name is never served stale |
| Not Cloudflare's "Workers Caching" setting, which would do it without code | With it on, every request on the site (pages, photos, fonts) counts against the free plan's 100,000 a day, where static files are free and unlimited today. Only the films go through the code now |
| An automatic check asks for parts of a film and compares the bytes | So it can't quietly break again |

## 2026-12-02: the notes and docs as a log

Decided by Christopher, 2026-12-02, to be done once the course page's parts were built.

| Decision | Why |
|---|---|
| This file and the README are a to-the-point log: one entry per decision or change, with its reason, and whose call it was where it matters; no chat quotes unless the exact words matter | They are read by whoever looks after the site next; the reasons matter to them, not the conversation that led to them |
| The commit history is left as it is | The repository is shared, and the editing tool saves to it: rewriting history would break the tool's copies and look like hiding |
| The README says the site was built with Claude Code | So the next person knows how it was made |

## 2026-12-02: the course page's parts are drawn only when near the screen

Decided by Christopher, 2026-12-02, after asking whether many looks on one page could pass the weight limit: draw the parts only when near the screen (the option tried and measured), and no weight readout for editors. Built by Claude on the branch `vekt-deler`.

| Decision | Why |
|---|---|
| Every part of a course page has `content-visibility: auto` (with `contain-intrinsic-size: auto 800px` as its height until drawn) | A phone fetched every font the page used before scrolling, wherever the part was: each look with its own letters added 14–51 kB, and a page using many could pass 300 kB, which stops that save and every later one (the hidden pages are checked too). Now only the first screen counts. Measured on a phone: course page 164 → 123 kB, catalogue page 294 → 175, Ferieuke 212 → 161. Long pages are also lighter to draw |
| Checked before keeping it: nothing visible reaches past a part's edges (measured on the catalogue page and the templates at 360, 390 and 1280; the one exception, a one-word band in the largest size standing still, runs past the screen's edge either way); everything that moves still works in Chrome and WebKit, with and without "less motion" | Drawing a part only when near also cuts off whatever reaches past it |
| The accessibility check draws every part before each scan, and waits two frames | It doesn't scroll, and on a part not drawn yet it read black text on black (contrast 1.06), so every part below the screen failed. Setting it once at page load was not enough: it still failed now and then when the checks ran many pages at once |
| No weight tracker on the hidden pages | Christopher's call: with only the first screen counting, it would confuse more than help |

## 2026-12-02: the course page's parts, batch 4, second half (Kurs module K3: Manus, Hva du får prøve, Film fra oss)

Built by Claude on the branch `k3-4-deler-2` on Christopher's go, 2026-12-02; the editing-tool test was his. The calls below are Claude's, made while building, as the plan asks.

| Decision | Why |
|---|---|
| Manus is a list of lines, each of a kind (Scene, Handling, Rolle, Anvisning, Replikk, Overgang), set the way screenplays are; scenes are numbered by themselves | The preview's form ("Linjer i manuset, type og tekst"). Editors type the words; the page does the layout |
| Manus has no headline, only the small line above the page, kept in `title` (so the folded list can print it); so no Størrelse switch | As the preview's table: bg, height, entrance |
| A new Manus starts with four lines, all words in brackets (scene, action, who speaks, what is said), so it waits until something is written; the full example screenplay is on the catalogue page only | The preview's story is invented (Maja, 15; Adam, 14; "fem dager"); on a real page it would read as fact. A starting line written in full ("Veileder", "Klipp til:") would go live on its own |
| Regissørens kopi: per line, an optional pencil note and a mark (ring round it, line through it), plus a note at the top of the page; ignored by the other looks. Notes alternate red and blue | The preview's details, made fields. The preview placed notes by hand in the margins; typed notes can be any length |
| The pencil notes sit in the page's flow, just above their line, instead of in the margins | A margin note of any length runs off a phone's screen (sideways scrolling); in the flow it wraps and never covers a line |
| Skrives nå: the page types itself once, when scrolled to, pausing while off screen; "Vis hele manuset" ends it; the words still to come are see-through, not removed | It runs over five seconds (WCAG 2.2.2). See-through keeps the page from growing as it types, and screen readers read it whole. Still for "less motion"; without scripts, written |
| Undertekster: the lines said (Replikk), each with "– "; a script with none shows what happens (Handling) in brackets. Photos "Bare for Undertekster", up to six, one per scene (every second line with one scene); none: a black frame. No description for these photos | Subtitles are what is said. Photos are chosen with the team, never guessed, so none to start; a black frame is still a film. They only set the mood; the words are the content |
| Undertekster's timecodes are made up, moving on with each line | They only have to look like a subtitle file |
| Undertekster: one line at a time with scripts (the others hidden only from the eye, so screen readers read all, in order); every 2.8 s on screen; stop button and "Neste replikk"; still for "less motion". Without scripts, every line as a list under the first photo | WCAG 2.2.2; works without scripts |
| Hva du får prøve keeps two lists, jobs and gear, in every look's form; Rollekort and Crewpass show the jobs, Utstyrsliste and Gaffateip the gear. Only the shown list can hold the part back | Switching looks never means retyping (the plan's rule) |
| New Hva du får prøve parts start with the preview's six jobs written (they describe the jobs, not the course) and four things to borrow by name only (the site's own words: "kamera, lyd, lys og klippemaskiner"), no numbers; the headline is in brackets, so the part waits until it is looked at | The numbers in the preview (3 cameras …) were invented; how much gear there is, is the organisation's to say. Antall may stay empty |
| Crewpass: a real button over each pass (pressed = turned); without scripts and for "less motion" the back stands under the front | Keyboard and screen readers; works without scripts |
| Crewpass hides the face turned away twice over: the browser's back-face rule, and see-through at the half-way point | WebKit (Safari's engine) ignored the back-face rule and showed the backs mirrored (found in the screenshots). See-through, not hidden, so screen readers still read the back |
| A job's name shrinks to fit its card instead of breaking mid-word | "Skuespill" in the large size broke as "SKUESPIL / L" on a 390 px phone |
| The pass and the list say what they are for: the page's name (the course's, or the page between courses'), else FilmLab Ung | The preview's "Vinterkurs 2027" was a stand-in |
| Gaffateip's stencil heading has no spray paint | The spray filter is heavy (KURS_PLAN, Spraytekst); the stencil letters read as painted without it |
| Film fra oss: the film is typed by its title (or file name), found in Filmer whatever the capitals; one not found waits, and the hidden page lists the films there are. Starts with "[Skriv tittelen på filmen]" | The tool's choice lists are fixed in `.pages.yml` and would go stale when a film is added (as with names in Hvem leder kurset) |
| Film fra oss plays the film's silent loop on its screen (LoopControl: on screen only, can be paused, still for "less motion"); "Se hele filmen" plays the whole film with sound on the same screen, with the browser's controls and its full-screen button; "Lukk filmen" or the end brings the loop back. No step in the browser's history, unlike Hjem | The preview's "short excerpt without sound", plus a way to see the film. On Hjem a film fills the screen, so the back button closes it; here it plays in a small screen, like any film in a page |
| Phones get a new small copy of each loop, `slug_loop_liten.mp4` (640 × 360, 0.1–1.0 MB, made from the originals); wide screens the loop from Hjem (0.9–4.3 MB). Limit in the weight check: 1.5 MB. A new film needs this file too (README, "Adding a film") | The screen on a phone is about 280 px wide; the wide loop would cost up to 4.3 MB for it. If the small file is missing, the still shows |
| Kinosal: the hall lights going down are a dark layer fading in over the curtains, not a brightness filter; the tracking line on the VHS screen moves by position only, and only while the loop plays | The motion rules (no animated filters, nothing running off screen) |
| VHS: the sleeve says PAL, the year and the kind of film, not the length | filmer.json has no length, and a made-up one would be wrong |
| Two new fonts, each only on pages that use the look: Permanent Marker (Gaffateip, 30 kB) and VT323 (VHS, 18 kB) | As the preview. The catalogue page, which uses every font, is now at 294 of its 300 kB first-screen limit: a further font needs that page lightened first (e.g. its parts drawn only when near the screen) |
| Templates are unchanged | As for the first half |
| Blyantmerke is optional (empty = Ingen), and a test checks that no starting item in a form lacks a required field | Found in Christopher's editing-tool test: the starting lines had no Blyantmerke, so the tool marked many boxes red; it would confuse Bilge (Christopher) |

## 2026-12-02: the course page's parts, batch 4, first half (Kurs module K3: Tittelkort, Løpebånd, Nedtelling, Side om side)

Built by Claude on the branch `k3-4-deler` on Christopher's go, 2026-12-02; the editing-tool test was his. Batch 4 (seven parts) was split by Claude: these four first (no new media, little script); Manus, Hva du får prøve and Film fra oss next. The calls below are Claude's, made while building, as the plan asks.

| Decision | Why |
|---|---|
| Nedtelling counts to a date the course form already holds: Kursstart = the first day at the course's starting time ("10–15" is 10:00), Påmeldingsfrist = the deadline at 23:59, Premiere = the last day at a time typed in the part (empty: the day itself) | Typed once, like Fakta. The form has no premiere date; the preview's premiere was the last day's evening. A time that isn't one ("Etter skolen") counts to the day itself |
| A Nedtelling with no date to count to (the page between courses; a course with no deadline) waits like a placeholder: marked on the hidden page, saying why, left off `/kurs/` | It can't be shown and isn't a mistake. Never stopping a save for it also keeps the catalogue page safe when the real course form changes |
| The numbers come from the visitor's clock; without scripts, and once the moment has passed, only the moment in words shows | A static page would show a stale count; the date in words is never wrong |
| Filmstart's hand turns (rotation) where the preview painted a growing wedge; it counts 5 to 1 once, 4 seconds, when scrolled to | The motion rules (only position, opacity or turning; no painted animation across the screen). Under five seconds, so no stop button is needed (WCAG 2.2.2) |
| Store tall's numbers wrap onto two lines on a phone when there are 100 days or more | Three-digit days would push the minutes off a 360 px screen |
| Løpebånd moves only with scripts, only on screen, not for "less motion", and can be stopped; otherwise the words stand still, wrapped | WCAG 2.2.2 and the motion rules, as Rulletekst |
| Løpebånd repeats its words until one round is wider than the screen, and sets its speed per round (70 px a second) | A short band ("Gratis") would otherwise run empty, and a long one race past |
| Løpebånd has no Inngang, no headline and no height of its own: a band, running to the screen's right edge. Its size is a switch of its own (Liten, Middels, Stor), as the preview had it | It's a strip between parts, not a block. A kind that doesn't take Inngang is now simply there, instead of the standard fade |
| Tittelkort's Blokkbokstaver stays block letters whatever the page's heading style | Its name says so; Sprayet is the spray choice. The page's other headlines still follow the heading style |
| Tittelkort's words: at most 40 characters, shrinking when the longest word wouldn't fit across the screen | They are much bigger than a headline (as Head.astro, with its own sizes) |
| Side om side starts without a photo and waits until one is chosen; the hidden page shows an empty frame where it goes. A photo needs a description (the form requires it; a hand edit without one stops the build only in the page `/kurs/` shows, as for Bilder) | Photos are chosen with the team, never guessed, so no starting photo. A part with an empty frame would look broken to visitors |
| The hidden pages' mark says what a part waits for ("velg et bilde", "ingen dato å telle ned til"), not always "bytt ut teksten i [klammer]" | The bracket rule's words would be wrong for these |
| Templates are unchanged | Christopher and Bilge react to the three templates first (BUILD_START); batch 4's parts may join them after that |
| The starting words decide what waits, not the brackets: a field waits while it holds one of the starting texts (`STARTING`), with or without brackets; anything else is written, and the page takes the brackets off. Replaces batch 2's "any square bracket holds a field back" | Found in Christopher's editing-tool test of batch 4: words typed inside the brackets stayed off the page, and Bilge would likely do the same. The tool can't lock brackets or warn when they are deleted, and locked brackets would keep text off the page for good; hiding anything in brackets was advised against (words typed inside would vanish silently, and half-written parts would go live, against the rule for questions). Approved by Christopher. Cost: brackets can't be used as private notes ("[fiks senere]" shows as "fiks senere"); a new starting text must be added to the list, which a test enforces |

## 2026-12-02: the sign-up form for a course

Decided by Christopher, 2026-12-02: with no course, the page leads to the short form ("Bli med"); a course leads to the official sign-up form, which goes to post@filmlabung.no, is printed, and is finished at the office when the young person arrives. For anyone under 15 a guardian signs the photo consent on the printout. Built before K3's batch 4, at his request. The official form is the full form from the mockup, kept as it is (decided 2026-11-15). Built by Claude the same day, on the branch `pamelding`; the rest below is Claude's, settled while building.

| Decision | Why |
|---|---|
| The form sends itself through the site's own server code, the same way as the short form, instead of opening the visitor's e-mail app as the mockup did | The e-mail app does nothing on a device without one set up: Christopher found the button did nothing on the hidden course page the same day, as with the short form on 2026-11-24 |
| The fields, the guidelines and the photo question are the mockup's, word for word; the messages too, except the e-mail address example (the short form's) | Kept as it is (2026-11-15) |
| The tick covers the guidelines shown in the form; "reglement for utleie" and "branninstruks" are read and signed at the office | The two documents aren't online (the mockup's links went nowhere), and nobody should tick that they have read what they can't open. With the documents as files, the tick can name them again |
| Under 18 (as the paper form has it), a guardian's name, phone and tick are needed; the server checks it too, and a guardian's details are dropped for anyone 18 or over | The paper form's rule. Without scripts the browser can't know the age, so the server must; collect only what is needed |
| The e-mail prints only what applies, with lines to sign: the young person, a guardian under 18, a guardian for photos and film under 15, and whoever takes it in | It is printed and finished at the office (Christopher). The photo consent under 15 is signed there (Christopher) |
| `/kurs/pamelding/` exists only while the course can be joined; a hidden copy is always built, and a send from it is marked TEST | As with the course page: the checks test the form at every save, and it can be tried before a course is published, without a test looking like a real sign-up |
| "Sett meg på venteliste" uses the same form, marked as the waiting list | Whoever gets a freed place needs the same details |
| The Personvern page gets a few lines for the form: what is collected and why, that it arrives as an e-mail that is printed, and that the e-mail is deleted once printed. Nothing about the paper at the office. Approved by Rawad 2026-12-02 (via Christopher) | The page must say what is collected before the form can be reached. Only what was already decided, so there was nothing for Rawad to fill in; the paper at the office stays the organisation's own routine ("Rawad settles consent properly with the official sign-up form", 2026-11-19) |
| The server code's two forms share one table and one route through the checks (origin, limit, size, trap) | One way of handling a form, not two |

## 2026-12-02: the templates and the guided page between courses (Kurs module K3, batch 3)

Built by Claude, 2026-12-02, on the branch `k3-3-maler`, following the plan's design for the templates (KURS_PLAN, approved 2026-12-01). Which templates, their names and their words are Claude's proposal: Christopher and Bilge decide, and changing them means editing their files.

| Decision | Why |
|---|---|
| The button "Start fra en mal" is a Pages CMS action on each course form, which starts a GitHub workflow (`mal.yml`) | The plan. Pages CMS has no templates of its own. Its old (2.1.8) and new (3.0.x) versions take the same action settings and send the same payload (both read in their code), so it works whichever the hosted tool runs |
| The workflow calls `sjekk.yml` itself after saving | A commit pushed by a workflow starts no other workflow (GitHub's rule), so nothing would be checked or put live. Calling it makes the button's run green only when the template has passed the checks and, on `main`, gone live; a template the checks stop gets the same notice as a stopped save |
| The save is named as the tool names its own, "Update src/data/kurs.json (via Pages CMS)", the template and who pressed in its body, made by github-actions[bot] | The notice recognises a save from the tool by that first line, so it needs no second rule; no editor's e-mail address goes into Git |
| Only a template from a fixed list, in the form it is made for, and only the two course files; what Pages CMS sends reaches commands only as environment values | Pages CMS's docs: treat the whole payload as user input. Tested, including names like `__proto__` |
| The run can't be stopped from the tool (`cancelable: false`) | Stopped between the save and the checks, the parts would be saved but not checked or live |
| A template replaces all the parts; everything else in the form stays | The plan. The dialog says so, and asks to save first; the old parts stay only in Git |
| Templates are files in the code (`src/data/maler/`), not made in the tool | The plan. A template is design work; making them in the tool would need a collection of its own and a longer form |
| Three templates: Mellom kursene (the guided page between courses), Ferieuke (a week told in full), Kort og enkelt (only what is needed) | Claude's proposal ("a couple", Christopher 2026-11-27). None picks photos (photos are chosen with the team); none uses batch 4's parts yet, which can join them then |
| Each form offers only its own templates, listed as "<name>: <about>" | A template made for one page never lands on the other. The dialog's list and the files are checked against each other (`maler.test.ts`) |
| Every template is checked against the form's own rules (choices offered, lengths, required fields, no unknown fields), reading `.pages.yml` with `yaml` (now a development dependency; it was already installed, through Astro) | The tool refuses to save a form whose values break its rules: a template that did would leave the editor with an English error and a form that can't be saved |
| The guided page between courses is the template Mellom kursene, put in place once with the button's own script | The plan: one way, not two. Filled in where the site already knows (what a course is, from Hjem's five steps and "fast gruppe, egen veileder"; the facts; the way to the studio and the phone number; the short form); in brackets what only Bilge can write, a quote and three answers (Christopher, 2026-12-01: a guide, but not overdone) |
| Each template has its own hidden page, `/kurs/forhandsvisning/mal-<name>/`, on the page it is made for, with that page's own top and facts | The plan ("with the course's real name and dates"): what pressing now would give |
| A waiting Spraytekst's note gets the same white label as other waiting parts | Seen in this batch's screenshots: the label's look reached only parts inside a frame, so a waiting Spraytekst's note was bare white text over the letters (batch 2). Its own commit, so it can be left out |

## 2026-12-02: the course page's parts, batch 2 (Kurs module K3: Fakta, Program, Hvem leder kurset, Sitat, Oppfordring, Spraytekst, Sted og oppmøte)

Built by Claude, 1–2 December, on the branch `k3-2-deler`, through the steps every batch goes through; the editing-tool test was Christopher's. Calls marked "told" were agreed with Christopher before the session (all three spray looks from the preview; Hvem leder kurset = the team from om-oss.json plus an optional guest with a photo of their own; Fakta from the course's own facts; Sted og oppmøte's video = the preview's copy); the rest are Claude's, settled while building, as the plan asks.

| Decision | Why |
|---|---|
| Any square bracket in a field makes it a placeholder, not only a whole field in brackets; the form's help says the page can't use square brackets | Found in Christopher's editing-tool test: typing beside the starting words ("[Skriv teksten her]434") made the field count as written, so Spraytekst and Sted og oppmøte would have shown the brackets to visitors, unmarked on the hidden page. Claude's proposal, approved by Christopher. Cost: real text can't use square brackets, which a course page hardly needs; the help line says so. No e-mail when a save leaves parts waiting (discussed: it would fire for every half-written draft); the hidden page lists them |
| Fakta, Oppfordring and Sted og oppmøte show what the course form already holds: the facts, the sign-up (button and line) and the place. The parts get the page they are on | Typed once (told, for Fakta). A course whose seats or deadline change can't disagree with itself |
| Fakta's "5 dager" counts the days from the first to the last, both included | How the rest of the site already treats a course (Kalender shows every day between); a course meeting once a week would need its own form |
| Store tall shows only facts with a number; "Gratis" is "0 kroner", as in the preview. With no number to show, the labels | A word like "Ungdom" has no place in a big-number look |
| Fakta has a headline field and its size switch, though the preview gave it only a small label | Every kind keeps its main line in `title` (the form's folded list prints it), and the same fields in the same order help the form stay "oversiktlig". It starts empty |
| Hvem leder kurset finds the team on Om oss by name (the first name is enough) and cuts each portrait around the face measured there; anyone else is a guest, with a photo of their own (cut around its focus point) or an empty frame | Told. Typing the name instead of picking it: the editing tool's choice lists are fixed in `.pages.yml`, so a picked list would need a developer each time the team changes. Portraits are decoration (alt=""): the name is written beside them |
| New Hvem leder kurset parts start with Rawad, Bilge and Eirik, each with "[Skriv jobben på kurset]" | Filled in where the site knows, but nobody is shown as being on a course until a job is written for them |
| Castingbilder two across on phones, not a sideways row as in the preview | All the people at once, and no sideways scrolling to make reachable by keyboard |
| Rulletekst rolls only while on screen, can be stopped, and stands still as a plain list without scripts and for "less motion" | It moves for over five seconds (WCAG 2.2.2) and the motion rules from the Iris |
| Dagsplan, Klippetidslinje: one day at a time with scripts; every day without | Nothing is lost without scripts. The playhead moves by position only and runs across the week once, in four seconds |
| Dagsplan's info: the place, the hours, the phone and e-mail (site.json); scenes numbered through the week | A call sheet's contact lines; the preview's "Lunsj" and "Ferdig" would have had to be guessed from the plan |
| Ukeplan slides sideways on phones and the row can be reached with the keyboard (tabindex) | As the preview; a sideways region nobody can reach by keyboard fails the accessibility check |
| Spraytekst: all three looks (told). It lies across the edge between the parts around it, and its lines take their colours from what they lie on: over a white or coloured part, black instead of the colour or white; a single line lying on both a dark and a light part gets a thin black outline | Readable wherever Bilge moves it. Which earlier spray Christopher meant (asked twice) is still open, and not blocking |
| Spraytekst's drips are drawn again whenever the letters' box changes size | Safari measured the stand-in letters before the spray font arrived and put the drips in the wrong place |
| On the catalogue page a Spraytekst shares one block of captions with the parts either side of it | Otherwise it would lie between two caption lines, not between parts |
| The door film is the preview's copy (told), its chapters read off the film frame by frame: Gata 0:00, Døra 0:08, Trappa 0:09, 3. etasje 0:13, Studioet 0:16 | The preview's were estimates (0:10, 0:14, 0:18) |
| The film's still is fetched only when the film comes near the screen | Browsers fetch a poster at once, wherever it is on the page: with it, the catalogue's first screen was 376 of 300 kB |
| The handwriting font in one weight | Each weight is 51 kB, fetched as soon as any text uses it |
| Oppfordring: "Send til en venn" is not shown without scripts; on a phone it opens the share menu, elsewhere it copies the course page's address (`/kurs/`, never the hidden one) | Without scripts it couldn't work. The plan's wording |
| Kinobillett: the shadow on an outer box, the notches on the inner one | The preview's shadow was cut off by its own notch ("Known, not fixed in v1") |
| The door photo is shown in colour | It helps people find the door; the other photos keep the Foto switch |

Tried before the tool test: 50 unit tests (6 new) and 50 checks on the Mac; the catalogue in Chrome and WebKit at 360, 390 and 1280 wide: no sideways scrolling, no script errors, every part appears when scrolled to; the day buttons, the clips, the credits and their stop button, the share button, the drips and the film's chapters tried in both. A rehearsal with the course switched on and every new kind added as the tool would start it, plus finished ones: `/kurs/` showed only the finished parts and items and no brackets, the hidden page listed the rest, and all 53 checks passed. The form's settings checked against Pages CMS 3.0's rules, read from its code. NOT tried: the editing tool itself, and a real phone. Found on the way, not changed (outside this batch): the site's server never sends part of a film, so in Chrome no film on the site can be jumped forward (the door film's chapters included); Safari can.

## 2026-12-01: the course page's parts, batch 1 (Kurs module K3: the frame, the catalogue page, Tekst, Spørsmål og svar, Bilder)

Decided by Christopher, 2026-12-01: all of K3 is built, organised carefully, with the templates woven in, following the plan he approved (the frame set once, in this batch; then every batch through the same steps). What the plan left open is Claude's, settled while building.

| Decision | Why |
|---|---|
| One list of parts, written once in `.pages.yml` (the component `delene`) and used by both course forms | A kind added once is in both forms; the two can't drift apart. Pages CMS expands components all the way down before it fills a new part (its code, read 2026-12-01) |
| Every part's form in the same order: Vis på siden, Utseende, the words and photos, then the switches grouped as "Visning" | The plan's "oversiktlig" form: the same place for the same thing in every kind, the switches out of the way at the end |
| Folded, a part reads "3. Vises · Lurer du på noe?", the tool's tag naming its kind. "Vis på siden" stores the words Vises and Skjult, the one Norwegian value in the content files | The tool prints stored values in the folded line as they are; a true/false switch would print "true". Vises or Skjult comes first, because a phone's narrow form cuts the end of the line off |
| A placeholder is a whole field in square brackets | The plan's suggestion, kept: no real words can be mistaken for one ("Skriv til oss her" could be a real button text). Tested. CHANGED 2026-12-02: any square bracket in a field (batch 2, below) |
| Christopher's rule (a question whose answer still says Skriv svaret her never goes live, neither the question nor the answer) applied to every list; outside a list a placeholder holds back the whole part; a list with nothing finished holds back the part | Claude's reading in the plan, built. The hidden pages show the waiting parts and items marked "Vises ikke ennå", and list them under the strip, numbered as in the form |
| New parts start with words in brackets (Tekst's headline and text, Bilder's headline), and Spørsmål og svar with Claude's three example questions and "[Skriv svaret her]" | A part added and forgotten never reaches visitors half-written, and the brackets say what to write. The three questions are the ones from 2026-12-01 |
| Starting items go in a field's own `default`, not in `list.default` | The plan said `list.default`, but Pages CMS 3.0's rules allow only min, max and collapsible under `list`, so the whole file would be marked invalid; its code reads `default` too |
| Each kind takes the switches the preview's table gave it (`KINDS[…].view` in `deler.ts`); a switch it doesn't take keeps its standard | The form shows only those; the code agrees, so a stray value from a hand edit can't change a part |
| Bilder's look "Ett stort bilde" became "Store bilder": every photo as big as the screen allows and always whole, one under the other; a tall photo or a flyer is as tall as most of the screen, so narrower on a laptop | The preview showed one wide photo; with more, showing only the first would hide photos without a word. First built across the whole width, cropping to fit the screen's height: Christopher's test in the editing tool with a tall photo showed it cut to a band on a laptop, and most phone photos are tall. The plan for this look said "a flyer shown whole". Each photo's `sizes` comes from its shape, so a laptop fetches the file it shows |
| Plakatvegg's names shrink to fit their longest word, like the headlines; the form takes 14 characters | At 14 characters a name broke in the middle of the word on a phone ("FOTOVEILEDNI / NG") |
| Kontaktark's frame numbers are printed over the film's sprocket holes | In the preview the holes covered the first digit ("▸ .4" for "▸ 14") |
| Filmkorn stands still | In the preview it flickered without end: anything that moves for over five seconds needs a pause button (WCAG 2.2.2), and it ran even off screen |
| "Fremkalles" fades the photos in from paper-coloured frames, and the words in; no filters move | The motion rules from the Iris (2026-11-19): only opacity and position. The preview animated blur and brightness |
| A part is a plain `<section>` with its `<h2>`, not a named region | Found in the editing-tool test: two new parts both start with the headline "[Skriv overskriften her]", and two regions with the same name fail the accessibility check. The hidden pages are checked at every save, so adding two parts would have stopped every save on the site. Screen readers still get each part's headline in the outline. The catalogue has two parts with the same headline, so the checks keep this in view |
| Spørsmål og svar uses the browser's own `<details>` | Works without scripts, with the keyboard and with screen readers; the plus sign is hidden from screen readers |
| Photos open in the browser's own `<dialog>`, made by the script at the first tap; each photo is a link to a 1600 px copy | Esc, keeping the keyboard inside and giving it back afterwards come with the browser. Without scripts the link still shows the large picture. Tried with mouse, keyboard and no scripts in Chrome and WebKit |
| The catalogue page, `/kurs/forhandsvisning/alle-delene/`, with its content in `src/data/katalog.json`, outside the editing tool | Claude's idea in the plan, approved: the checks try every look at every save, even looks no page uses. It has every background per kind and the hard cases (one photo and twelve, a tall photo, the longest words, empty fields, a placeholder, two parts with one headline); the build stops if it leaves a part out |
| A page with parts is scanned for accessibility a second time, with "less motion" | Parts further down wait, invisible, until scrolled to, and the scan doesn't scroll: it saw 2 of the catalogue's 16 parts. Tried: a label made unreadable on purpose in two parts far down was caught |
| The catalogue's photos are twelve of the site's own; nine kept the descriptions they already had | Example content for a hidden page. The other three descriptions (the warm-up, the shoot with the bat, the still from Et fordømt liv) were written from the photos |
| The film grain texture moved into `global.css` (`--grain`), used by Filmplakat and the parts | One copy instead of two; Filmplakat looks the same |

Tried in the real editing tool on the branch (Christopher, 2026-12-01): a part of each kind added in the course form, Spørsmål og svar in the page between courses, a photo uploaded. The tool saved exactly what the settings were worked out to give: the three example questions, the words in brackets, the standard switches; the hidden pages marked and listed all of it. Tried before that: 44 unit tests (9 new) and 50 checks pass; the catalogue in Chrome and WebKit at 360, 390 and 1280 wide: all 16 parts appear when scrolled to, nothing is wider than the screen, no script errors; the forms' settings checked against Pages CMS 3.0's rules, and each new part's starting values worked out as the tool would and read by the site's code; a rehearsal with the example course switched on and five parts in it (one hidden, one unfinished, two waiting questions, one waiting photo): `/kurs/` showed only the finished ones and no brackets, the hidden page showed all of them marked and listed, and all 53 checks passed. NOT tried yet: a real phone.

## 2026-12-01: only the PNG icon on the page

| Decision | Why |
|---|---|
| The page lists one icon, the square PNG; the SVG is no longer offered | A week after the PNG went live, Google's results still showed the site without our icon. Google's own icon service held one made from the SVG, not the PNG (edge to edge, with a white corner where the SVG is see-through; the PNG has a black frame). Google doesn't say how it picks between several icons, and its results take neither SVG nor a non-square icon (the SVG is 155 × 153), so the page offers only the one it can use. Browser tabs now show the black square too. Replaces "The PNG is listed before the SVG" (2026-11-24) |
| `public/favicon.svg` deleted | Nothing links to it any more, and it was a copy of `src/assets/symbol.svg` (the header's and footer's symbol), which stays as the source. Its old address now answers "not found", so Google can't fetch it again |

## 2026-12-01: the course page starts switched off, and the page between courses is Bilge's (K2, before it went live)

Decided by Christopher, 2026-12-01, on seeing K2: the page for no course copied Hjem's Kurs section, so it becomes a fully editable course page of its own that Bilge designs, starting from a guided example. Until it is published the site stays as it was (Kurs in the menu scrolls to Kurs on Hjem); once published, the page goes live and the menu links to it.

| Decision | Why |
|---|---|
| A switch of its own, "Kurssiden: hva vises", with three positions: Ingenting ennå, Siden mellom kursene, Kurset. It starts on Ingenting ennå | Christopher's decision above; the three positions are Claude's, approved by him |
| With Ingenting ennå, `/kurs/` is not built at all and the menu's "Kurs" leads to Hjem's Kurs section | The site stays as it is until an editor publishes. Checked: every built page's words and links are the same as the live site's |
| The page between courses is a course page of its own, with its own form and the course's building blocks (four first screens, colour, heading style; the sections in K3). The fixed "Neste kurs fremkalles" page and its darkroom band are gone | It copied Hjem's Kurs section. Bilge designs this page herself; when a course ends, the switch goes back to it, still as she left it |
| Its first version: Kinoskilt with "Kommer snart" over "Neste kurs", the site's own description as the short line, the facts the site already states (Gratis, 13–20 år, Kulturkammeret), the button to the short form and Åpent studio's days | Claude's choices, a start for her to change. Kinoskilt so it looks like neither Hjem's poster nor the course page, which starts on Filmplakat |
| Both pages can always be seen at hidden addresses, whatever the switch says; `/kurs/forhandsvisning/` says what `/kurs/` shows and leads to both. No Kladd position any more | She can prepare either page at any time; the switch only says what everyone sees (proposed by Claude, approved by Christopher) |
| A mistake on a hidden page is listed there, in Norwegian; only the page `/kurs/` shows stops the build | The hidden pages are built and checked at every save, so a draft must never stop someone else's change from going live |
| The two forms share their top and look through components in `.pages.yml` (`toppen`, `utseende`) | One definition, so the two forms can't drift apart. Pages CMS expands components inside components (its code, read 2026-12-01) |
| `/kurs/` is `src/pages/kurs/[...rest].astro` | Only an address with a part of its own can leave its page out of the build (an empty `getStaticPaths`). A page that answers "not found" instead is still listed in the sitemap |

Tried before it went in: the site built with each of the three positions and all checks run on each (47, 50 and 50 passed); every public page with the switch off compared with the live site; a broken draft (no headline, a picture that isn't there) with the switch off builds and lists both on its hidden page; the same with the switch on stops the build, and a missing picture alone stops it with "No picture at", as elsewhere.

## 2026-11-27: the course page (Kurs module K2)

Parts of this were changed on 2026-12-01, before it went live; those rows are marked.

Built from the course page preview (K1), approved by Christopher; Bilge saw it and liked it. Christopher asked for it to be built without further questions, with more options for Bilge rather than fewer.

| Decision | Why |
|---|---|
| (Replaced 2026-12-01.) `/kurs/` always exists: the course page when one is published, otherwise "Neste kurs fremkalles" | Christopher, 2026-11-24: no course is a real page, not a hidden one. The menu's "Kurs" now leads there instead of to Hjem's Kurs section |
| (Replaced 2026-12-01.) One switch in the course form with three positions: Ingen kurs, Kladd, Publisert. Kladd shows the course page only at `/kurs/forhandsvisning/` | The draft switch Christopher confirmed on 2026-11-24: a sandbox Bilge can work in for days while visitors see nothing. The hidden address is out of the menu and the sitemap and asks search engines to stay away |
| (Replaced 2026-12-01.) With Ingen kurs, the hidden address shows a note saying how to make a draft, not "not found" | Whoever opens a saved link to it learns what to do instead of meeting an error |
| All four first screens from the preview: Filmplakat, Kinoskilt, Ramme, Flyer. The page opens on Filmplakat | More options for Bilge to try (Christopher). Filmplakat and Kinoskilt were made for his note that v1's top looked too much like Hjem's poster |
| Kinoskilt fills the first screen, the sign in the middle (in the preview it was only as tall as the sign) | Without sections under it yet, the footer showed right under the sign. Claude's choice; easy to undo |
| The course colour runs through the course page (buttons, headline colour, details); the buttons keep their shape; header and footer stay orange | Christopher's note on v1: when the course colour changes, the rest of the course page should follow, buttons included; shown in v2 |
| Five colours, two extra heading styles. No free colours, sizes or fonts | The guard rails approved with the plan: Bilge combines looks that were tried on phones; she can't make text unreadable or break the layout |
| The name shrinks to fit its longest word; the form takes at most 22 characters | The guard rail "a title too long for a phone". Tried with "Dokumentarfilmkurs" in every look and style |
| A flyer is always shown whole and in colour; photos are black and white | A flyer's words must not be cut, and it is the file she prints from. Photos follow the site's rule |
| The share card is made from the first screen's picture: a photo cut around its focus point, a flyer's top band | The plan's "the course's own share card". A whole upright flyer would be under 600 px wide, which chat apps show as a small thumbnail |
| While a course is published and its sign-up open or full, Hjem's Kurs section, the top film's button and "Bli med" lead to `/kurs/`. With sign-up closed they lead where they do without a course; the menu always leads to `/kurs/` (the menu part replaced 2026-12-01) | The plan's "pointing to the course page while a course is published"; a closed course has nothing to sign up for, so "Bli med" goes back to the short form |
| The published course joins Kalender and Hjem's tickets by itself, its row and ticket leading to the course page | Christopher, 2026-11-24: the calendars are linked, the dates entered once |
| The scripts in the browser get the course as data in the page, never from the course form | A draft must not reach every visitor's downloads, and the course form will grow with the sections |
| Sign-up is still an e-mail to post@ with the course in the subject; "Stengt" leads to the short form | Sign-up was not settled yet (Christopher, 2026-11-24); settled 2026-12-02 ("the sign-up form for a course", above) |
| A mistake that would break the page stops the build, naming the field | The guard rail "the form refuses what would break the page", for what the editing tool can't check itself (the last day before the first) |
| The drying line of course steps moved into `Prints.astro`, served as AVIF | The page for no course showed it just under the first screen, so phones fetched it at once: that page weighed 290 of 300 kB, then 208. Since 2026-12-01 only Hjem shows it, still half the weight |
| The form holds the preview's example course (Vinterkurs 2027, invented dates and numbers) | A filled-in form to start from; nothing of it shows until the switch says Kurset (since 2026-12-01) |
| Left for K3: the sections, the ready-made templates, the button on a course-colour background (A decided, B kept as an option) | They belong with the sections; none of the four first screens has a course-colour background |

Tried before it went in: every look, heading style, colour and sign-up state at phone and laptop size in Chrome, the spray letters and the sign also in WebKit (the engine of Safari); axe found nothing; with Filmplakat and spray letters the course page weighs 142 kB on a phone. Not tried: a real phone.

## 2026-11-24: the notice when a save is stopped

| Decision | Why |
|---|---|
| When a check stops a save from the editing tool, or its upload fails, post@ gets an e-mail in Norwegian: what, when, who, why, and what to do | Until now nobody was told; the editor just saw no change (the weak spot written down with the editing tool, 2026-11-17). GitHub's own e-mails about failed runs reach no person for the tool's saves (often made by its own account) and are in technical English |
| Only for saves from the editing tool, not for pushes of code | GitHub already e-mails whoever pushed, and the person who looks after the code knows what a red run means |
| Only when something is stopped | No e-mail means it went live: one e-mail per problem, nothing to wade through |
| GitHub hands a short report to the site's server code, which writes and sends the e-mail | The same sending as the short form: free, and no password anywhere. Cloudflare's free plan can't send e-mail straight from GitHub |
| A key on both sides (a secret), compared in constant time; the server code accepts only a checked report and writes the text itself | Only GitHub can send a notice, and even someone with the key can't make it send text of their choosing |
| The reason is read from the build's error and the checks' results file | Plain words for the four things an editor can cause (a picture that isn't there, a page too heavy, an accessibility finding, a broken link) and for a failed upload; anything else asks the reader to pass the e-mail on to whoever looks after the code |
| post@ only | The one address confirmed in Cloudflare, and the organisation's inbox outlives any one person. Anyone else needs their address confirmed first |

## 2026-11-24: the short form sends itself

| Decision | Why |
|---|---|
| Send hands the form to the site's own server code, which e-mails it to post@; the visitor's e-mail app is no longer opened | It needed an e-mail app that is set up: many teenagers hardly use e-mail, school Chromebooks and many computers open nothing, and a second Send in another app loses people (outside review, 2026-11-24). Replaces "Send opens the visitor's own e-mail app" and the "copy" screen (2026-11-16) |
| Cloudflare's own e-mail, on the free plan | Free, because it only ever writes to an address confirmed in the account; no password stored anywhere; Cloudflare already hosts the site, so no new company sees the form. Not SMTP through post@ (its password in Cloudflare and GitHub, where anyone who got it could read all of post@; and it breaks when the password changes). Not Formspree and the like (an outside company would get teenagers' names and addresses). Not Workers Paid (the organisation's card; only needed to write to the visitor) |
| It sends from `skjema@nettside.filmlabung.no` | Cloudflare can only send from a name with Email Routing on, and refuses to switch it on for filmlabung.no while post@'s mail is at Uniweb. A name of its own leaves post@'s mail settings untouched |
| The sending is held to that one sender and to post@ (`send_email` in `wrangler.jsonc`) | Nobody can use the form to send e-mail to anyone else |
| Against spam: a hidden trap field, at most 10 sends a minute from one address, forms sent from other sites turned away. No CAPTCHA | Enough for a form that can only write to us. A CAPTCHA loads another company's script and stops some people. 10, not fewer: a school class can share one address |
| Up to four tries before "Ikke sendt" (waiting 1, 2 and 4 seconds) | post@'s mail server turned a new sender's first tries away "for now" (seen 2026-11-24); a lost message is worse than a short wait |
| After Send the visitor lands on a page of its own, "Takk!" or "Ikke sendt", kept out of search results and the sitemap | Works with scripts off, and reloading "Takk!" doesn't send the form again (the server answers with a 303 redirect) |
| The server code runs first only for `/skjema/*` (`run_worker_first`); every other address is answered from the files as before | Without it, Cloudflare answers a browser at an address with no file with the "not found" page, and the code never runs |
| The e-mail's Reply-To is the person who wrote; its last line says when to delete it | "Svar" answers them directly. Personvern promises deletion once we have said the course is open, and after 12 months at the latest |
| The rules for the fields are in one file, `src/lib/skjema.ts`, used by the page and the server code | The page and the server can never disagree about what is allowed |

## 2026-11-24: the icon in Google's results

| Decision | Why |
|---|---|
| PNG and ICO versions of the icon beside the SVG | Google showed the site without our icon: its favicon rules list BMP, GIF, ICO, PNG, JPEG, PPM and TIFF, not SVG, and want an exactly square icon (the SVG is 155 × 153) |
| The orange symbol centred on a black square, with a margin | The site's own colours; the symbol fills its box edge to edge, and a margin keeps it clear at 16 px and inside an iPhone's rounded corners |
| The PNG is listed before the SVG in the page head | Firefox takes the last icon it can use, so browsers that show SVG keep it; Google and older Safari, which don't take SVG, get the PNG. Replaced 2026-12-01: only the PNG is listed (above) |
| `favicon.ico` is in place but not linked | Some programs ask for `/favicon.ico` without looking at the page; it answered "not found" |

## 2026-11-24: the supporters in the editing tool

| Decision | Why |
|---|---|
| The supporters' logos moved from the component into a content file, `src/data/stotte.json`, with a form "Støttespillere" | Who supports FilmLab Ung changes from year to year; adding or removing one should not need whoever looks after the code. Replaces "not in the forms: the supporters' logos" (2026-11-17) |
| Each logo's size is worked out from the file: about the same area (4,000 px²), at most 48 px high | That was the rule behind the hand-set sizes; it gives every logo the same size within a pixel (Arendal kommune and Sparebanken Norge are now 1 px narrower) |
| An optional size in percent per logo | UKM had been made smaller by eye (a solid logo looks bigger than its area). It keeps 62 × 44 px with 91%, and an editor has the same lever for a new logo |
| "How the logo is shown" is a choice of three stopgaps, left empty for a logo made for dark backgrounds | The same three filters as before, named in plain Norwegian; empty is the goal |
| Logos have their own media folder in the tool, which also takes SVG | Logos usually come as SVG. In Pages CMS a field can only narrow its folder's file types, so allowing SVG in the shared folder would offer it for every photo, and a photo field can't use one |
| With no supporters, the band is left out | The tool leaves out an empty list; the pages must not break on it |

## 2026-11-20: search engines

| Decision | Why |
|---|---|
| The list of pages for search engines (sitemap) is written by Astro's own add-on at every build | A list kept by hand goes stale the day a page is added. The add-on only runs at build; visitors download nothing extra |
| `robots.txt` is built from `site` and only says where that list is | The address stays in one place. Nothing on the site is hidden, so it needs no rules; Bing, DuckDuckGo and others find the list there without anyone signing up |
| AI companies are told not to train on the site, and known training crawlers are turned away: set in Cloudflare's dashboard, not written into our `robots.txt` | The site shows children and young people. Cloudflare keeps the list of crawlers up to date and can actually turn them away; a line in a file is only a request, and a list kept by hand goes stale. Search engines are not affected |

## 2026-11-19: the real address

| Decision | Why |
|---|---|
| The domain's address book (DNS) moved from Uniweb to Cloudflare; the registration and post@'s mailbox stay at Uniweb | Showing the site on the bare filmlabung.no needs Cloudflare to hold the address book. Cloudflare does not register .no domains, and the mailbox is paid for at Uniweb anyway. The mail lines were copied across and checked letter by letter before the switch |
| filmlabung.no is connected to the site in `wrangler.jsonc` (a Custom Domain), not by hand in the dashboard | Written in the code, the next developer sees where the site lives, and every upload keeps it so |
| www.filmlabung.no is sent to filmlabung.no by a redirect rule in Cloudflare, not by code | Cloudflare's own advice. In code, every visit would have to run a script first, which turns free and unlimited static files into counted requests with a daily limit. The rule, the www placeholder and "Always Use HTTPS" are the only parts of the site set in the dashboard; README, "The address", lists them |
| The test address (workers.dev) and the preview addresses are switched off | One address: a second copy splits search results, and with the "stay away" rule gone it would be listed too. A change is tried on the Mac (`npm run preview`) before it goes live |
| The "stay away" rule in `public/_headers` is gone (it was the file's only rule); the line in each page stays | Nothing is left to hide. The line follows `site`, so a copy built for a test address still asks search engines to stay away by itself |

## 2026-11-19: the Iris taken out before launch

| Decision | Why |
|---|---|
| Header links change page with the same 0.2 s fade as text links; the Iris (a circle closing to black around the link, then opening on the new page) is taken out | On an older iPhone it froze; after a fix it was slow and, page after page, crashed the phone to the lock screen. In Safari on a Mac it was slower and animated differently. A decoration must never put a visitor's phone at risk. It is in git history (commits "Add the Iris and the fade between pages" and "Keep the Iris from freezing on iPhones"), to be rebuilt lighter and tried on that iPhone after launch |
| A page change still running 1.5 s after the new page shows is ended (a one-line script in the head) | Kept from the Iris fix: whatever a browser does, nobody is left looking at a half-finished page change |

## 2026-11-19: Personvern approved, and the age of consent set to 15

| Decision | Why |
|---|---|
| Personvern is approved (Rawad): only he reads post@, and a "beskjed om neste kurs" is deleted after 12 months at the latest | The draft note and the yellow gaps don't belong on the live site |
| Under 15, a guardian must say yes before the short form is sent: said in Personvern only, not on the form | Not required by law (checked 2026-11-19): the age limit in personopplysningsloven § 5 (13 today, 15 proposed) covers online services that are paid for or run on ads, and this site is neither. Kept in Personvern as a careful choice, left off the form so it doesn't put off 13–14-year-olds. The full sign-up form will settle consent properly |
| Personvern also names what Cloudflare sees when someone visits (IP address, browser) and that it is an American company | Every visit passes through Cloudflare, so the page should say so, even though we use none of it |

## 2026-11-19: the pause buttons

| Decision | Why |
|---|---|
| Every film's pause button is a small 28px square, the same everywhere, with a 44px touch target | At 36px (top film) and 44px (the films) they drew the eye on the films. An invisible edge keeps them as easy to hit with a finger as the other controls. Set once, in LoopControl.astro; the close buttons keep their size |

## 2026-11-19: Om oss

| Decision | Why |
|---|---|
| On wide screens a person's e-mail sits under their role, not above their text | The way to reach someone belongs with their name, where it already sat on phones; the right column holds only the text |
| A phone number per person can be added in the editing tool (Om oss → Teamet); it shows under the e-mail, in the same quiet style | In case the team wants their numbers on the page; empty until someone fills it in. The form takes only eight digits (spaces allowed), so "47 …" can't slip in as it once did with the footer's number; the site adds +47 to the call link. The contact lines are an `<address>`, the element for a person's contact details |
| The e-mail is a quiet line on every screen: grey, smaller, regular weight, 16px under the role (on phones 20px above the text) | In white and bold it competed with the name. Grey and smaller is how the page already gives contact details (the supporters' line); name, role and e-mail read as one block, like a credit. The faint underline still marks it as a link |

## 2026-11-19: the new top film

| Decision | Why |
|---|---|
| Screens held upright get an upright cut of the top film (tried 2026-11-19) | Held upright, a phone showed the wide film as a band about a quarter of the screen high; the upright cut fills the width and nearly the screen. Each shot is framed on its people (they were not shot for an upright frame, so a fixed middle third would cut most of them). The logo opening is left out there: the name spans 64–71% of the width and an upright frame holds 32%, so it could only sit as a band in the black, unlike the rest of the film. Wide screens and phones held sideways keep it |
| Screens held upright also get the growing film and the rising "Har du en idé?", as on wide screens | Once the film was upright and filled the screen, the plain version (film, then the question a screen further down) lost the moment. The frame starts at 60% of the width (40% on wide screens, where the page is wider). The question stops two thirds down, below the faces in the upright shots, not just below the middle. Phones held sideways keep the plain version: the question would not fit on so short a screen |
| The top film is the team's own, shot for the site (20 s) | It shows real work: costumes, make-up, filming, editing, a shoot outside |
| The whole film repeats, logo opening included | Chosen over playing the opening only once. That was tried and left out: it needs a host that sends part of a file on request, and Cloudflare's static files don't (checked 2026-11-19) |
| Where the film plays by itself, its box stays black until it starts | The film opens on black, so its still flashed up just before the lamp came on. The still stays for those who get it instead of the film: no scripts, less motion, or a browser that refuses to play it (an iPhone saving power) |
| Held upright, the box shows the upright cut's first frame until the film starts | Without the logo opening the upright cut starts on the clapperboard, so the black box read as the film starting on black. The first frame is the same picture the film starts with: no jump. It is shown, and so downloaded, only on screens held upright |
| The logo opening in colour, the rest in black and white with a little more contrast | The orange logo stands out as a title card, and on wide screens "Har du en idé?" and its orange button read more clearly over grey. All colour is one setting away (README, "Adding a film") |
| No text cards in the film, unlike the old one | They clashed with "Har du en idé?" on wide screens, were tiny on phones, came in any order on a loop, and could not be read by screen readers or changed in the editing tool. The page says it in real text |
| 25 frames a second, from the 50 it was shot at | Every second frame, so the motion stays even (30 from 50 would stutter), and lighter than 50 |

## 2026-11-17: after the first phone check

| Decision | Why |
|---|---|
| The header button reads "Bli med" and leads to the short form, always | The form is the way in for anyone curious: a question, "tell me about the next course", or just hello. Before, there was only one link to it while no course was open. "Kom innom" stays on the poster and the top film |
| "Bli med", not "Meld deg på" | The form says it is not a sign-up; "Meld deg på" would promise a commitment that puts off the unsure |
| The short form is headed "Vil du bli med?" and opens with the Åpent studio line | It now covers questions and interest too; whoever only wants to drop by learns that before the form |
| The short form has an optional message box, last, at most 500 characters | Somewhere easy to ask; some e-mail apps cut long text passed to them from a link |
| The phone's back button closes a whole film instead of leaving Hjem | Opening a film adds one step to the browser's history; "Lukk" takes it back out |
| Social links are logos in thin rings, centred under the footer logo (like NFFTY) | Read faster than names and fit on one line; drawings in the page, so nothing loads from the platforms |
| The footer logo is desktop-sized on phones too | It is then wider than the row of rings, so it keeps to the left edge with the rest of the footer |
| Social rings: 44 px, dim grey ring, white logo, spread across exactly the logo's width | At 48 px in full white, a little narrower than the logo, they competed with it and looked slightly off |
| Supporters' logos link to the supporters' own websites, each address checked by hand | Usual courtesy to funders; kulturkammeret.no and sparebankstiftelsen.no turned out to be OTHER organisations (Oslo; DNB) |
| On phones the supporters' logos sit in a grid of three at 70% size | The band took two-thirds of a phone screen (570 px, now 420) in ragged rows |
| Kulturtanken, Bufdir and Agder Sparebank are shown all white | Dark on black, they could hardly be seen; stopgap until we have their logos for dark backgrounds |

## 2026-11-17: film quality

The films looked blocky and soft. Measured: the web copies had 10–25 times less data per second than the originals (the whole films 1–2.4 Mbit/s at 1080p, where 5–8 is usual), and on an upright phone the 960×540 loop was cut to its middle and blown up about four times.

| Decision | Why |
|---|---|
| Every film file is made again from the originals: the loops and the top film by quality (`-crf`) with a cap for the busiest scenes; the whole films sized to land just under Cloudflare's 25 MB | Measured against the originals (SSIM, 1 = identical): UKM reklame 0.964 → 0.976, Et fordømt liv 0.991 (it was already fine), both as good as when made without a size limit |
| The whole Fiskebolle stays the copy from 2026-11-15 | 2½ busy minutes do not fit in 25 MB at a better quality: squeezed to fit it measures 0.958, the same as today's copy (the mockup had 0.977 at 52 MB, made without a size limit 0.986 at 104 MB) |
| Not done (yet): keeping the whole films in Cloudflare's file storage (R2) | Built and tested on 2026-11-17 (the commit "Serve the whole films from R2 storage", then taken out again): no 25 MB limit, free at our size, no charge for watching. Switching R2 on needs a payment card on the account, and that has to be the organisation's, not a volunteer's. Bring it back for Fiskebolle once a card is in place. The other way, Fiskebolle alone as a YouTube film that loads only on a click, breaks "nothing from YouTube" |
| The loops for screens held upright are cut upright (720×1280) from the original | The phone gets the part of the picture it shows, at full sharpness, instead of a middle strip blown up four times. Chosen by the screen's shape (`orientation: portrait`), not its width, so a phone on its side or a narrow window gets the wide loop |
| Limits raised: loops 2.5 MB upright, 5 MB wide; top film 5 MB phones, 15 MB wide | The old ones (0.6 / 1 / 2.5 / 7 MB) were what kept the films blocky. None of it loads before the visitor scrolls to it; a phone that scrolls past all three films downloads 4.6 MB of loops instead of 1.3 |

## 2026-11-17: the editing tool

| Decision | Why |
|---|---|
| Pages CMS, the hosted one at app.pagescms.org | Free, saves straight into this repository and needs no server of ours. Editors are invited by e-mail and need no GitHub account. Sveltia CMS needs a GitHub account per editor; Decap CMS is barely maintained |
| Every photo is named in a content file, by its place in the project (`/src/assets/...`) | That is what the tool writes, and the build can look the file up directly. A name with no file stops the build |
| One focus point per photo, in percent, used as the crop position on every screen size | A swapped photo keeps its people in view without anyone writing CSS. It replaced a hand-set crop per screen size; phones show exactly what they showed before |
| The team's face measurements are in percent too | One scale for every "where in the photo" number an editor meets |
| Opening days are stored by name (`"tirsdag"`) | Readable in the file, and what the form's list of weekdays stores |
| The phone number is stored once; its link is worked out from it | A form with two fields for one number invites them to disagree |
| What is on is read through one tidying step (`tidy()`, `src/lib/innhold.ts`) | The tool leaves out whatever is empty, also a whole empty list. One place puts it back, so no page has to check |
| The content files are stored in the layout the tool writes | A save then shows only what the editor changed |
| `merge` is on | What a form does not show (the menu, the site's name) survives a save |
| Not in the forms: the menu, Hjem's headlines and texts, the supporters' logos, Personvern and Tilgjengelighet | The menu is structure; the headlines are set word by word in the design; each logo is sized by hand; the two text pages wait for approval |
| A film's texts can be edited, but a new film is added by whoever looks after the code | A film is 15–25 MB and needs two silent loops cut from it; that is not a job for a form |
| GitHub uploads the site when the checks pass on `main` | An editor has no Mac to upload from. The same gate as `npm run deploy`: a change that breaks a check never goes live |
| The Cloudflare token is handed to the upload step only | The steps before it run other people's code (the tools the site is built with) |

## 2026-11-17: the automatic checks

| Decision | Why |
|---|---|
| One command, `npm run check`: the build, the date tests, then links, accessibility and weight on the built pages | One small set that is quick enough (about 10 seconds) to run every time, so it is run every time |
| `npm run deploy` runs the checks first and uploads nothing if one fails | The upload is done by hand; this is what makes "every change is tested before it goes live" true |
| GitHub runs the same checks at every push (`.github/workflows/sjekk.yml`) | A second machine catches what only works on one Mac, and the green tick shows anyone reading the code that it is tested |
| The checks drive the Chrome already on the machine (Playwright, with axe for the accessibility scan) | A real browser is the only way to know what a phone downloads and what a page looks like after its scripts have run. Using the installed Chrome saves downloading a second browser on every machine |
| The built site is served by Cloudflare's own tool (`wrangler dev`) while it is checked | The pages are answered as on the real site: same compression, same "not found" page |
| Links to a spot on a page are followed in the browser; links to other sites are not followed at all | A day in a later month of Kalender only exists once the page's script has turned to it. Other sites turn robots away for reasons that are not ours, and a check that cries wolf gets ignored |
| Weight is counted as sent over the network to a phone the size of a Galaxy S23, before scrolling | That is what a visitor on mobile data pays for the first screen |
| The weight check also fails if anything is fetched from another company's server, or a film before scrolling | Two rules of the house, free to check while counting |
| The top film's limit is today's size (2.5 MB phones, 7 MB wide screens) | It stops the film getting heavier by accident. The new film should aim for 1.5 MB on phones |
| One accessibility finding is accepted in writing: the logo reads "FilmLabUng", its name for screen readers is "FilmLab Ung, til forsiden" | The scan compares letter by letter. A person reads the logo as the two words the name starts with, so voice control works |
| The "not found" page no longer states an official address (`canonical`, `og:url`) | It shows at any wrong address and has none of its own. Found by the link check on its first run |

## 2026-11-16: Link previews, titles and descriptions

| Decision | Why |
|---|---|
| Every page carries its official address (`canonical`) and the tags for a share card (Open Graph): title, description, address, one picture | A shared link is how most young people will first meet the site; without the tags a chat app shows a bare address or guesses |
| One share picture for the whole site, the poster as a 1200 × 630 card (`public/delebilde.jpg`): photo, logo, headline, "Gratis · 13–20 år · Kulturkammeret, Arendal" | The picture is most of a card, and in some apps all of it, so it has to say who and what by itself. One picture is one thing to keep right |
| The share picture is a plain file, made by hand | A picture built by code on every build would need the fonts and a drawing tool in the build, for something that changes perhaps once a year |
| Hjem's title is "FilmLab Ung: lag film sammen med andre unge i Arendal", not the slogan | The title is what search results and share cards show. It should say what this is and where; the slogan is already in the picture |
| The site's address is set in one place (`site` in `astro.config.mjs`), and until launch it is the test address | Share cards need whole addresses. Pointing them at the real domain before it has moved would make every card fetch the old site. The "stay away" line for search engines follows the same setting, so launch day is one change less to forget |

## 2026-11-16: Kalender

| Decision | Why |
|---|---|
| A month is worked out by one set of functions (`src/lib/kalender.ts`), run when the site is built and again in the visitor's browser | The page arrives with a real month in it and reads with scripts off; the script only moves it to the visitor's own today and switches on the arrows. One piece of code to keep right, with tests |
| The page as built shows the month it was built in | A page built once cannot know today's date. A month with its name and year on it stays true even when it is old |
| Days Åpent studio is shut stay in the list, struck through, with the reason | With nothing special on, this is the calendar's real job: nobody turns up to a locked door |
| Public holidays carry their names ("Stengt: skjærtorsdag") | A shut day with no reason looks like a mistake |
| Shut days in the grid are links to their row (not in the mockup) | Tapping the struck-through day is how you find out why |
| Days gone by and struck-through text are a lighter grey than in the mockup | The mockup's grey was 2.9:1 against the black; this one is 4.6:1, over the 4.5:1 readability limit |
| At the first and last month an arrow is dimmed, not switched off | A button that is switched off while the keyboard is on it drops the keyboard's place on the page |
| Each ticket on Hjem links to its own day (`/kalender/#d-2027-02-22`) | Kalender opens on that month with the row lit up, also for a course months away |
| An event's "Meld deg på" button opens an e-mail to us with the event's name as its subject, until the sign-up form is built | Same as the Kurs section's button. Sending it to the Kurs section instead would land on "no course open" whenever `kurs.json` was not switched on too |
| When the rest of the month is empty, the list says so and offers the next month ("Se desember →") | The last days of a month would otherwise be a dead end under the grid |
| Above the month, Kalender lists every course and event still to come, whatever month it is in; a row turns the calendar to that month and goes to the event's row | One month at a time hid the julefest in December from a visitor in November. Showing every month in between instead would bury a course in March under some thirty-five rows of "Åpent studio" |
| In the page as built, those rows are not links; the script adds the links | With scripts off only one month's rows exist, so a link would lead nowhere. The name, date and hours still read |
| Titles and texts from the data file are escaped before they become HTML | An editor will type them; a stray `<` or `&` must show as itself |
| An event can have a picture (a flyer). It sits in the event's own row and opens large on a tap; the date, hours and text are always there as text too | A flyer is a picture of words: too small to read on a phone, and silent to a screen reader and to search engines. As a picture beside the text it adds life without carrying the facts alone |
| An event with a picture is laid out like a cinema programme: poster on the left, title and hours beside it, the text below on phones and beside a larger poster where the list is wide. The width of the list decides, not the width of the screen | Under the text, the poster looked dropped in and said everything twice. Beside the month grid the list can be narrow on a wide screen, so the screen's width would pick the wrong layout |
| The small picture is an ordinary link to the large one; a script opens it on top of the page in the browser's own `dialog` | Works with scripts off. Escape, focus and tap-outside come from the browser |
| An event picture is made as a flyer in the site's own look: black and white with a few colours picked out, lettering in the site's display type and orange | The julefest flyer (a frame from the team's video: red suit, green tree and gold star kept, the clapperboard rewritten in orange) set the pattern. It stands on its own when shared outside the site |
| The build makes each event picture in two sizes and hands their addresses to the page (`data-links`) | The script draws the rows again in the browser and cannot make pictures; the build can |
| An event can take the place of Åpent studio on its days (`replacesStudio`) | A "closed" entry would show Åpent studio struck through beside the party; here it is simply not that day's programme |
| The calendar reaches twelve months ahead | Far enough to plan a school year, and the arrows have an end |

## 2026-11-16: Om oss

| Decision | Why |
|---|---|
| The page's texts, the team and the board are in `src/data/om-oss.json` | One place to change them; an editing tool can be added on top later |
| The photo behind Oppdrag and Visjon is lined up by the browser, with no script | Each orange screen holds a copy of the photo laid out against the whole band, and only cuts it to its own shape (`clip-path`). The mockup measured and moved the copies with a script every time the window changed size |
| The orange screens grow with their text, and stay the same height as each other | The mockup's fixed shape silently cut off anything longer than about 115 characters |
| The film-strip frames are worked out when the site is built | The mockup drew the team with a script after the page loaded; now it is ordinary HTML |
| No quotes beside the team | The mockup's quotes were stand-ins nobody had said. The page is laid out to work without them |
| No private e-mail addresses. Each person has an `email` field that shows when filled in | Addresses on the domain are not made yet; published private addresses get collected for spam |
| One name field per person; on wide screens the last word (the surname) goes on its own line | Gives the same line breaks as the mockup without a setting per person |
| Styret is a plain list of roles and names | Information people look up, not a design moment |
| The supporters band is the same component as on Hjem, with its own heading and a closing line | The list of logos is stored once |

## 2026-11-16: the short form, Personvern and Tilgjengelighet

| Decision | Why |
|---|---|
| The short form ("Gi meg beskjed om neste kurs") asks for name, e-mail and an optional phone number, nothing else (2026-11-17: an optional message added) | It is not a sign-up; collect only what is needed to say when a course opens |
| Send opens the visitor's own e-mail app with the message written; the site stores and sends nothing | No server code, no database of young people's details to protect, and it matches how people get in touch today. Replaced 2026-11-24: the form sends itself (above) |
| After Send the page shows the finished message with a "copy" button | A phone with no e-mail app set up fails silently; the visitor can paste the text into any e-mail service. Replaced 2026-11-24: the form sends itself (above) |
| The form is an ordinary HTML form addressed to a `mailto:` link; the script only improves it | With scripts off, the browser still checks the fields and puts them in an e-mail. Replaced 2026-11-24: the form sends itself (above) |
| Our own error messages, shown above each field; focus moves to the first field that is wrong | The browser's own messages come in the browser's language and disappear after a few seconds |
| Field outlines are the light grey (`--grey`), not the darker grey from the mockup | The mockup's outline was 2.6:1 against the field; the limit for the edge of a control is 3:1 |
| Personvern and Tilgjengelighet are Markdown files with a shared layout (`src/layouts/Text.astro`) | Plain text that an editor can change without touching code |
| Text still waiting for an answer is wrapped in `<mark>` and shows in yellow; `approved: false` adds a "not approved yet" note | Gaps stay visible until they are closed, and can be searched for before launch |
| Tilgjengelighet says what is not done yet (subtitles, screen-reader test) | The page is only worth having if it is true |

## 2026-11-16: the effects on top of the plain page

| Decision | Why |
|---|---|
| The scroll effects (growing film, title sequence) are written as CSS scroll-driven animations, with no script | The browser ties them to the scroll position itself, so they cannot lag behind or shake, and there is no measuring code to maintain. In all three browser families since October 2026 |
| Every effect sits inside "motion is welcome" and "the browser knows how" checks; outside them the plain page stays | Visitors who ask for less motion, and older browsers, get a page that is complete without the effects |
| The film in the letters of LABEN: a black card with white letters, blended onto the film underneath (`mix-blend-mode: multiply`) | One copy of the heading in the page, which is also the real heading for screen readers |
| Kurs lies on top of the title card and lifts off it | The title sequence starts from a card that is already in place, in the same red light |
| Stacked films are pinned by the browser (`position: sticky`); a small script pauses a covered film and handles films taller than the screen | The visitor's own scrolling sets the pace; no snapping and no slowed scrolling |
| Keyboard focus on a film's button scrolls that film to the front | A pinned film can be hidden under the next one; focus must never land on something invisible |
| The growing film is for wide screens only; phones get the film as a plain block with "Har du en idé?" under it | The film file is widescreen: filling an upright phone screen would show only its middle third |
| Text links glow, and also keep the orange outline for the keyboard | The glow alone is too faint to mark where the keyboard is |
| The Iris uses the browser's own page transitions: the black screen travels to the new page as a picture | Nothing has to be stored in the visitor's browser to tell the new page that an Iris is under way |
| Animation settings are written out one by one (`animation-timing-function`, `animation-fill-mode`) | The build rewrites `animation: linear both` (no name) to `animation: none` and the settings are lost |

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
| Until the full sign-up form is built, "Meld deg på" opens an e-mail to us | The form is its own piece of work; the button already leads somewhere real |
| Opening-hour boxes have a thin quiet outline, like the fact labels | Only buttons are solid orange (the one rule) |
| Text links on Kurs's red are light, not orange | Orange on the red glow is 4.3:1, under the 4.5:1 readability limit |
| Big headings are sized by screen width plus a fixed part (`calc(15vw + .75rem)`) | Text sized by screen width alone does not grow when a visitor zooms the page |
| Hjem was first built without scroll effects | Build order: a plain page that works everywhere first, effects on top (see above) |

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

- Every page on a phone, before scrolling, not counting film: at most 300 kB as sent. Held by `npm run check` (a save of texts or photos: 600, with a warning over 300, since 2026-12-10). On 2026-12-02: Hjem 205 kB, Om oss 284 kB (198 since 2026-12-10), the course pages 120–175 kB (their parts are drawn only when near the screen, so a look's font waits until then), the other pages 68–89 kB.
- Every page works with the keyboard alone and shows a clear focus outline.
- Motion is switched off for visitors who ask their device to reduce it.
- No film file is downloaded before the visitor scrolls to it. Silent loops: at most 2.5 MB upright, 5 MB wide (raised 2026-11-17; see "Film quality"), 1.5 MB for the small loops Film fra oss plays on phones.
