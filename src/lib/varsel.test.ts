// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reportFrom, readReport, noticeFor, together, ROOM, SITE, type Run } from './varsel.ts';
import { SIDES } from './lagring.ts';

const run = (changes: Partial<Run>): Run => ({
  message: 'Update src/data/om-oss.json (via Pages CMS)', author: 'pages-cms[bot]', time: '2026-11-24T15:52:00+01:00',
  url: 'https://github.com/FilmLab-Ung/filmlabung.no/actions/runs/1', upload: 'skipped', log: '', failed: [], heavy: [],
  forms: { 'src/data/om-oss.json': 'Om oss' }, ...changes,
});

test('a push of code gets no notice', () => {
  assert.equal(reportFrom(run({ message: 'Send the short form from the site' })), null);
});

test('a picture that is not there', () => {
  const report = reportFrom(run({ log: 'Error: No picture at "/src/assets/team/rawad.jpg". Check the name …' }))!;
  assert.equal(report.kind, 'bilde');
  assert.equal(report.picture, '/src/assets/team/rawad.jpg');
  assert.equal(report.form, 'Om oss');
  assert.equal(report.who, '');   // saved through the tool's own account: GitHub doesn't know who
});

test('a save from Klipperommet gets the notice too, signed with the editor\'s name', () => {
  const report = reportFrom(run({ message: 'Update src/data/kurs.json (via Klipperommet)\n\nLagret av Bilge i Klipperommet.', author: 'Bilge',
    forms: { 'src/data/kurs.json': 'Kurssiden: kurset' }, failed: [{ file: 'vekt.spec.ts', title: '/kurs/ is light on a phone before scrolling' }] }))!;
  assert.deepEqual([report.kind, report.form, report.who, report.pages], ['vekt', 'Kurset', 'Bilge', ['/kurs/']]);
});

test("a draft saved in Klipperommet is named by its page", () => {
  const report = reportFrom(run({ message: 'Create src/data/utkast/kurs.json (via Klipperommet)\n\nLagret som utkast av Bilge i Klipperommet.', author: 'Bilge',
    forms: { 'src/data/kurs.json': 'Kurssiden: kurset' } }))!;
  assert.deepEqual([report.form, report.who], ['Kurset (utkast)', 'Bilge']);
});

// The room's words, not the old forms' (Christopher's checks, 2026-12-16)
test("a page is named as the room names it, whatever saved it", () => {
  const room = readFileSync(new URL('../pages/klipperommet/index.astro', import.meta.url), 'utf8');
  const names = [...room.matchAll(/\{ side: '([^']+)', name: '([^']+)'/g)].map(([, side, name]) => [SIDES[side as keyof typeof SIDES].file, name]);
  assert.equal(names.length, Object.keys(SIDES).length);
  assert.deepEqual(ROOM, Object.fromEntries(names));
  assert.equal(reportFrom(run({ message: 'Update src/data/aktiviteter.json (via Pages CMS)', forms: { 'src/data/aktiviteter.json': 'Åpent studio og kalender' } }))!.form, 'Kalender');
});

// The nightly check's own save when a course is over (kursslutt.ts): if the checks stop it, the finished course stays up, so post@ hears
test("the nightly check's save gets the notice too, named by the switch's form", () => {
  const report = reportFrom(run({ message: 'Update src/data/kurssiden.json (via the nightly check)\n\nKurset «Vinterkurs 2027» (22.–26. februar) er over.',
    author: 'FilmLab Ung nettside', forms: { 'src/data/kurssiden.json': 'Kurssiden: hva vises' } }))!;
  assert.deepEqual([report.kind, report.form, report.who], ['annet', 'Kurssiden: hva vises', 'FilmLab Ung nettside']);
});

test('a deleted picture is a change in Bilder', () => {
  assert.equal(reportFrom(run({ message: 'Delete src/assets/team/rawad.jpg (via Klipperommet)' }))!.form, 'Bilder');
});

test('a page too heavy, and the pages are named once each', () => {
  const report = reportFrom(run({ failed: [{ file: 'vekt.spec.ts', title: '/om-oss/ is light on a phone before scrolling' }] }))!;
  assert.deepEqual([report.kind, report.pages], ['vekt', ['/om-oss/']]);
  const access = reportFrom(run({ failed: [{ file: 'tilgjengelighet.spec.ts', title: '/om-oss/ on a phone' }, { file: 'tilgjengelighet.spec.ts', title: '/om-oss/ on a desktop' }] }))!;
  assert.deepEqual([access.kind, access.pages], ['tilgjengelighet', ['/om-oss/']]);
});

// A save may make a page heavier than code may (checks/vekt.spec.ts): it goes live, and post@ hears
test('published, but a page is heavy: each page named once; with no heavy page, or for code, nothing is sent', () => {
  const published = { upload: 'success', heavy: ['/om-oss/', '/om-oss/', '/'] };
  const report = reportFrom(run(published))!;
  assert.deepEqual([report.kind, report.pages], ['tung', ['/om-oss/', '/']]);
  assert.equal(reportFrom(run({ ...published, heavy: [] })), null);
  assert.equal(reportFrom(run({ ...published, message: 'Draw the team anew' })), null);
  // Stopped for something else, the reason is that, not the weight
  assert.equal(reportFrom(run({ heavy: ['/om-oss/'], failed: [{ file: 'lenker.spec.ts', title: 'every link on our own site leads somewhere' }] }))!.kind, 'lenke');
  const mail = noticeFor(readReport(JSON.parse(JSON.stringify(report)))!);
  assert.equal(mail.subject, 'Endringen i «Om oss» er lagt ut, men en side er blitt tung');
  assert.match(mail.text, /^En endring som ble lagret i «Om oss», er lagt ut på filmlabung\.no\. Ingenting er galt, og det haster ikke\.\n/);
  assert.match(mail.text, /tungt å laste siden filmlabung\.no\/om-oss\/ og forsiden på mobil\./);
  assert.doesNotMatch(mail.text, /ikke lagt ut|som før/);
});

test('a broken link, found on a page', () => {
  const report = reportFrom(run({ failed: [{ file: 'lenker.spec.ts', title: 'every link on our own site leads somewhere' }],
    log: '  - "on /om-oss/: /src/assets/x.png is not in the built site",' }))!;
  assert.deepEqual([report.kind, report.pages], ['lenke', ['/om-oss/']]);
});

test('the checks passed, the upload did not; anything else is "annet"', () => {
  assert.equal(reportFrom(run({ upload: 'failure' }))!.kind, 'opplasting');
  assert.equal(reportFrom(run({ failed: [{ file: 'skjema.spec.ts', title: 'the form is sent, and the visitor is thanked' }] }))!.kind, 'annet');
  assert.equal(reportFrom(run({ failed: [{ file: 'vekt.spec.ts', title: 'no file is too big' }] }))!.kind, 'annet');
});

test('the server code takes a report only as reportFrom makes it', () => {
  const report = reportFrom(run({ author: 'christopherdepauw', failed: [{ file: 'vekt.spec.ts', title: '/om-oss/ is light on a phone before scrolling' }] }))!;
  assert.deepEqual(readReport(JSON.parse(JSON.stringify(report))), report);
  for (const wrong of [{ kind: 'noe' }, { run: 'https://example.com/' }, { when: 'i går' }, { pages: ['om-oss'] }, { form: 'x'.repeat(101) },
    { saves: [{ form: 'Om oss', who: '', when: 'i går' }] }, { saves: 'Om oss' }]) {
    assert.equal(readReport({ ...report, ...wrong }), null, JSON.stringify(wrong));
  }
  assert.equal(readReport('tekst'), null);
});

test('the e-mail says what, when, who, why and what to do, in Norwegian', () => {
  const mail = noticeFor(reportFrom(run({ author: 'christopherdepauw', failed: [{ file: 'vekt.spec.ts', title: '/om-oss/ is light on a phone before scrolling' }, { file: 'vekt.spec.ts', title: '/ is light on a phone before scrolling' }] }))!);
  assert.equal(mail.to, 'post@filmlabung.no');
  assert.equal(mail.subject, 'Endringen i «Om oss» er ikke publisert');
  assert.match(mail.text, /^En endring som ble lagret i «Om oss», er ikke publisert på filmlabung\.no\. Nettsiden er som før, og den som lagret, har ikke gjort noe galt\.\n/);
  assert.match(mail.text, /\nLagret 24\. november 2026 kl\. 15\.52 av christopherdepauw\.\n/);
  assert.match(mail.text, /Hvorfor: Det ble for tungt å laste siden filmlabung\.no\/om-oss\/ og forsiden på mobil\./);
  assert.match(mail.text, /Hva du gjør: Gjør endringen en gang til, med et mindre bilde\. Hjelper ikke det, send denne e-posten til den som passer på koden\./);
  assert.match(mail.text, /Da er den ute på nettsiden etter 5–10 minutter\./);
  assert.match(mail.text, /For den som passer på koden: https:\/\/github\.com\/FilmLab-Ung\/filmlabung\.no\/actions\/runs\/1$/);
});

test('the e-mail says where the change is now: set aside, waiting for the next save, or in the way', () => {
  const text = (changes: Partial<Run>, aside: boolean) => noticeFor(readReport(JSON.parse(JSON.stringify({ ...reportFrom(run(changes)), aside })))!).text;
  const course = { message: 'Update src/data/kurs.json (via Klipperommet)', forms: { 'src/data/kurs.json': 'Kurssiden: kurset' } };
  assert.match(text(course, true), /satt til side, så den neste som lagres, går ut som vanlig\. Den er ikke borte: den ligger i Klipperommet under «Tidligere versjoner», merket «Ikke publisert»\./);
  assert.match(text({}, true), /satt til side.+den ligger i Klipperommet under «Tidligere versjoner»/);   // Om oss
  assert.match(text({ message: 'Update src/data/stotte.json (via Pages CMS)', forms: { 'src/data/stotte.json': 'Støttespillere' } }, true), /satt til side.+den ligger i Klipperommet under «Tidligere versjoner»/);
  assert.match(text({ message: 'Update src/data/kurssiden.json (via Pages CMS)', forms: { 'src/data/kurssiden.json': 'Kurssiden: hva vises' } }, true), /satt til side.+den som passer på koden, kan hente den fram igjen\.\n/);
  assert.match(text({ upload: 'failure' }, false), /Endringen er lagret, og går ut sammen med den neste som lagres\./);
  assert.match(text({}, false), /Endringen ble ikke satt til side, så nye endringer kan også bli stoppet\./);
  // A report from before saves were set aside says nothing of it, nor of other saves set aside with it
  const { aside, saves, found, ...older } = reportFrom(run({}))!;
  assert.deepEqual([readReport(older)!.aside, readReport(older)!.saves, readReport(older)!.found], [false, [], false]);
});

// Two saves close together are checked together (the newer run steps in for the older), and set aside together. Christopher's test,
// 2026-12-16: a portrait in Om oss pointing to a photo that isn't there, then a good save of Mellom kursene; the e-mail named his good one.
const two = [
  { message: 'Update src/data/mellom-kursene.json (via Klipperommet)', author: 'Christopher', time: '2026-12-16T10:09:00+01:00', added: '+  "heading": "Snart nytt kurs",' },
  { message: 'Update src/data/om-oss.json (via Pages CMS)', author: 'pages-cms[bot]', time: '2026-12-16T09:58:00+01:00', added: '+        "photo": "/src/assets/team/finnes-ikke.jpg",' },
];
const stopped = (changes: Partial<Run>) => ({ ...reportFrom(run({ message: two[0].message, author: two[0].author, time: two[0].time, ...changes }))!, aside: true });

test('two saves set aside together, a picture missing: the e-mail is about the save that put it in, and names the other', () => {
  const report = together(stopped({ log: 'Error: No picture at "/src/assets/team/finnes-ikke.jpg". Check the name …' }), two, {});
  assert.deepEqual([report.form, report.who, report.when, report.found], ['Om oss', '', '2026-12-16T09:58:00+01:00', true]);
  assert.deepEqual(report.saves.map(s => s.form), ['Om oss', 'Mellom kursene']);
  const mail = noticeFor(readReport(JSON.parse(JSON.stringify(report)))!);
  assert.equal(mail.subject, 'Endringen i «Om oss» er ikke publisert');
  assert.match(mail.text, /^En endring som ble lagret i «Om oss», er ikke publisert på filmlabung\.no\./);
  assert.match(mail.text, /\nLagret 16\. desember 2026 kl\. 09\.58 i redigeringsverktøyet\.\n/);
  assert.match(mail.text, /Hvorfor: Et bilde som er valgt, finnes ikke: «\/src\/assets\/team\/finnes-ikke\.jpg»\. Kanskje er det slettet med «Slett bildet»/);
  assert.match(mail.text, /\nSatt til side sammen med den, fordi de ble sjekket samtidig: «Mellom kursene», lagret 16\. desember 2026 kl\. 10\.09 av Christopher\. Det var ikke noe galt med den, men den må lagres en gang til\. Den ligger også i Klipperommet under «Tidligere versjoner»\.\n/);
  assert.match(mail.text, /Hva du gjør: Gjør endringen en gang til, og velg bildet på nytt \(eller last det opp igjen\)\./);
  assert.doesNotMatch(mail.text, /Media|skjema|et par minutter/);
});

test('two saves set aside together, the fault not known: the e-mail names both, and says to save them one at a time', () => {
  const report = together(stopped({ failed: [{ file: 'vekt.spec.ts', title: '/om-oss/ is light on a phone before scrolling' }] }), two, {});
  assert.deepEqual([report.form, report.found, report.saves.length], ['Mellom kursene', false, 2]);
  const mail = noticeFor(readReport(JSON.parse(JSON.stringify(report)))!);
  assert.equal(mail.subject, '2 endringer er ikke publisert');
  assert.match(mail.text, /^To endringer som ble lagret like etter hverandre, er ikke publisert på filmlabung\.no\. De ble sjekket samtidig, og det er ikke kjent hvilken av dem som ble stoppet\./);
  assert.match(mail.text, /\n- «Mellom kursene», lagret 16\. desember 2026 kl\. 10\.09 av Christopher\n- «Om oss», lagret 16\. desember 2026 kl\. 09\.58 i redigeringsverktøyet\n/);
  assert.match(mail.text, /Endringene er satt til side.+De er ikke borte: de ligger i Klipperommet under «Tidligere versjoner»/);
  assert.match(mail.text, /Hva du gjør: Gjør endringene en gang til, én om gangen, og vent til den første er ute \(5–10 minutter\) før du lagrer den neste\./);
  assert.doesNotMatch(mail.text, /Satt til side sammen med den/);
  // One save set aside: as before
  assert.deepEqual(together(stopped({}), two.slice(0, 1), {}).saves, []);
});

test("the address GitHub's scripts use is the site's", async () => {
  assert.equal(SITE, (await import('../../astro.config.mjs')).default.site);
});
