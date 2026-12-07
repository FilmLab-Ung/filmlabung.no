// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readForm, emailFor, TO } from './skjema.ts';

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};
const filled = { navn: 'Ola Nordmann', epost: 'ola@eksempel.no' };

test('a filled-in form is read and tidied', () => {
  assert.deepEqual(readForm(form({ navn: '  Ola \n Nordmann ', epost: ' ola@eksempel.no ', tlf: ' 465 88 809 ', melding: 'Hei!\r\nNår starter kurset? ' })),
    { navn: 'Ola Nordmann', epost: 'ola@eksempel.no', tlf: '465 88 809', melding: 'Hei!\nNår starter kurset?' });
});

test('the phone number and the message may be left out', () => {
  assert.deepEqual(readForm(form(filled)), { ...filled, tlf: '', melding: '' });
});

test('the hidden trap field gives a robot away', () => {
  assert.equal(readForm(form({ ...filled, nettside: 'https://spam.example' })), 'trap');
});

test('a form that breaks a rule is turned away', () => {
  for (const wrong of [{ navn: '' }, { navn: 'x'.repeat(101) }, { epost: 'ola' }, { epost: 'ola @eksempel.no' }, { epost: '' },
    { tlf: '1234 567' }, { tlf: '4'.repeat(31) }, { melding: 'x'.repeat(501) }] as Record<string, string>[]) {
    assert.equal(readForm(form({ ...filled, ...wrong })), null, JSON.stringify(wrong));
  }
});

test('the e-mail goes to post@, answers the person who wrote, and says when to delete it', () => {
  // 23.30 in London is 00.30 the next day in Oslo: the dates are Oslo's
  const mail = emailFor({ navn: 'Ola Nordmann', epost: 'ola@eksempel.no', tlf: '', melding: 'Hei' }, new Date('2026-11-24T23:30:00Z'));
  assert.equal(mail.to, TO);
  assert.deepEqual(mail.replyTo, { email: 'ola@eksempel.no', name: 'Ola Nordmann' });
  assert.equal(mail.subject, 'Beskjed om neste kurs: Ola Nordmann');
  assert.match(mail.text, /^Jeg vil ha beskjed om neste kurs\.\n\nNavn: Ola Nordmann\nE-post: ola@eksempel\.no\n\nMelding:\nHei\n/);
  assert.doesNotMatch(mail.text, /Telefon/);
  assert.match(mail.text, /neste-kurs\/ 25\. november 2026\./);
  assert.match(mail.text, /senest 25\. november 2027\.$/);
});
