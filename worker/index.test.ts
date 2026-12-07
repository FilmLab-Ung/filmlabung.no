// Run with: npm test
// The server code itself, handed a sign-up as a browser sends it, with the page's hidden fields changed the way anyone who
// knows how can change them (outside review, 2026-12-06). Cloudflare's parts are stood in for: e-mail (kept here, not sent), the
// limit per visitor (always allowed) and the films' cache (read when the code loads, not used here). The rules themselves are
// tested in src/lib/pamelding.test.ts; this holds the server to the course form.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signupCourse } from '../src/lib/kurs.ts';

Object.assign(globalThis, { caches: { default: null } });
const { default: worker } = await import('./index.ts');

const mail: { subject: string; text: string }[] = [];
const env = { EPOST: { send: async (m: (typeof mail)[number]) => { mail.push(m); } }, GRENSE: { limit: async () => ({ success: true }) } };
const signUp = (fields: Record<string, string>) => worker.fetch(new Request('https://filmlabung.no/skjema/pamelding', {
  method: 'POST',
  body: new URLSearchParams({ fornavn: 'Ola', etternavn: 'Nordmann', dag: '27', mnd: '3', aar: '2000', adresse: 'Storgata 1, 4836 Arendal',
    tlf: '900 00 000', epost: 'ola@eksempel.no', regler: 'ja', bilder: 'Ja', ...fields }),
}), env as never, { waitUntil() {} });

// The course form may say anything when this runs (published or not, open, full or closed): the e-mail must say the same
test('a sign-up is for the course in the course form, whatever the page sends', async () => {
  const sent = await signUp({ kurs: 'Gratis iPhone til alle', liste: signupCourse.waiting ? 'nei' : 'venteliste' });
  assert.equal(sent.headers.get('Location'), 'https://filmlabung.no/kurs/pamelding/takk/');
  const { subject, text } = mail.at(-1)!;
  assert.ok(subject.endsWith(`${signupCourse.waiting ? 'Venteliste' : 'Påmelding'}: ${signupCourse.name}: Ola Nordmann`), subject);
  assert.doesNotMatch(subject + text, /iPhone/);
  // No TEST mark sent: while the course can't be joined, the e-mail says so anyway
  assert.equal(subject.startsWith('OBS, kurset er ikke åpent – '), !signupCourse.open, subject);
});
