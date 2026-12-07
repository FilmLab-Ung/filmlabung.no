// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportFrom, readReport, noticeFor, type Run } from './varsel.ts';

const run = (changes: Partial<Run>): Run => ({
  message: 'Update src/data/om-oss.json (via Pages CMS)', author: 'pages-cms[bot]', time: '2026-11-24T15:52:00+01:00',
  url: 'https://github.com/FilmLab-Ung/filmlabung.no/actions/runs/1', uploadFailed: false, log: '', failed: [],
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
  assert.deepEqual([report.kind, report.form, report.who, report.pages], ['vekt', 'Kurssiden: kurset', 'Bilge', ['/kurs/']]);
});

test("a draft saved in Klipperommet is named by its page's form", () => {
  const report = reportFrom(run({ message: 'Create src/data/utkast/kurs.json (via Klipperommet)\n\nLagret som utkast av Bilge i Klipperommet.', author: 'Bilge',
    forms: { 'src/data/kurs.json': 'Kurssiden: kurset' } }))!;
  assert.deepEqual([report.form, report.who], ['Kurssiden: kurset (utkast)', 'Bilge']);
});

// The nightly check's own save when a course is over (kursslutt.ts): if the checks stop it, the finished course stays up, so post@ hears
test("the nightly check's save gets the notice too, named by the switch's form", () => {
  const report = reportFrom(run({ message: 'Update src/data/kurssiden.json (via the nightly check)\n\nKurset «Vinterkurs 2027» (22.–26. februar) er over.',
    author: 'FilmLab Ung nettside', forms: { 'src/data/kurssiden.json': 'Kurssiden: hva vises' } }))!;
  assert.deepEqual([report.kind, report.form, report.who], ['annet', 'Kurssiden: hva vises', 'FilmLab Ung nettside']);
});

test('a deleted picture is a change in Media', () => {
  assert.equal(reportFrom(run({ message: 'Delete src/assets/team/rawad.jpg (via Pages CMS)' }))!.form, 'Media');
});

test('a page too heavy, and the pages are named once each', () => {
  const report = reportFrom(run({ failed: [{ file: 'vekt.spec.ts', title: '/om-oss/ is light on a phone before scrolling' }] }))!;
  assert.deepEqual([report.kind, report.pages], ['vekt', ['/om-oss/']]);
  const access = reportFrom(run({ failed: [{ file: 'tilgjengelighet.spec.ts', title: '/om-oss/ on a phone' }, { file: 'tilgjengelighet.spec.ts', title: '/om-oss/ on a desktop' }] }))!;
  assert.deepEqual([access.kind, access.pages], ['tilgjengelighet', ['/om-oss/']]);
});

test('a broken link, found on a page', () => {
  const report = reportFrom(run({ failed: [{ file: 'lenker.spec.ts', title: 'every link on our own site leads somewhere' }],
    log: '  - "on /om-oss/: /src/assets/x.png is not in the built site",' }))!;
  assert.deepEqual([report.kind, report.pages], ['lenke', ['/om-oss/']]);
});

test('the checks passed, the upload did not; anything else is "annet"', () => {
  assert.equal(reportFrom(run({ uploadFailed: true }))!.kind, 'opplasting');
  assert.equal(reportFrom(run({ failed: [{ file: 'skjema.spec.ts', title: 'the form is sent, and the visitor is thanked' }] }))!.kind, 'annet');
  assert.equal(reportFrom(run({ failed: [{ file: 'vekt.spec.ts', title: 'no file is too big' }] }))!.kind, 'annet');
});

test('the server code takes a report only as reportFrom makes it', () => {
  const report = reportFrom(run({ author: 'christopherdepauw', failed: [{ file: 'vekt.spec.ts', title: '/om-oss/ is light on a phone before scrolling' }] }))!;
  assert.deepEqual(readReport(JSON.parse(JSON.stringify(report))), report);
  for (const wrong of [{ kind: 'noe' }, { run: 'https://example.com/' }, { when: 'i går' }, { pages: ['om-oss'] }, { form: 'x'.repeat(101) }]) {
    assert.equal(readReport({ ...report, ...wrong }), null, JSON.stringify(wrong));
  }
  assert.equal(readReport('tekst'), null);
});

test('the e-mail says what, when, who, why and what to do, in Norwegian', () => {
  const mail = noticeFor(reportFrom(run({ author: 'christopherdepauw', failed: [{ file: 'vekt.spec.ts', title: '/om-oss/ is light on a phone before scrolling' }, { file: 'vekt.spec.ts', title: '/ is light on a phone before scrolling' }] }))!);
  assert.equal(mail.to, 'post@filmlabung.no');
  assert.equal(mail.subject, 'Endringen i «Om oss» ble ikke lagt ut');
  assert.match(mail.text, /^En endring som ble lagret i «Om oss», ble ikke lagt ut på filmlabung\.no\. Nettsiden er som før\.\n/);
  assert.match(mail.text, /\nLagret 24\. november 2026 kl\. 15\.52 av christopherdepauw\.\n/);
  assert.match(mail.text, /Hvorfor: Det ble for tungt å laste siden filmlabung\.no\/om-oss\/ og forsiden på mobil\./);
  assert.match(mail.text, /Hva du gjør: Bruk et mindre bilde, og lagre på nytt\. Hjelper ikke det, send denne e-posten til den som passer på koden\./);
  assert.match(mail.text, /For den som passer på koden: https:\/\/github\.com\/FilmLab-Ung\/filmlabung\.no\/actions\/runs\/1$/);
});
