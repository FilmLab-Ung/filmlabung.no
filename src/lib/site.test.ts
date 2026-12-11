// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drafted, read } from './site.ts';

const contact = { age: { from: 14, to: 21 }, description: 'For deg mellom {alder} år.', about: 'For unge mellom {alder} år i Arendal.',
  place: { name: 'Kulturkammeret', address: 'Nedre Tyholmsvei 6, Arendal', postcode: '4836' }, phone: ' 465 88 809 ', email: 'post@example.no', social: [{ text: 'Instagram', href: 'https://www.example.com/' }] };

test('the ages, written once, are in the two texts and in "14–21 år"; the map opens at the address', () => {
  const s = read(contact);
  assert.deepEqual([s.ages, s.description, s.about, s.phone], ['14–21 år', 'For deg mellom 14 og 21 år.', 'For unge mellom 14 og 21 år i Arendal.', '465 88 809']);
  assert.equal(s.place.map, 'https://www.google.com/maps/search/?api=1&query=Kulturkammeret%2C+Nedre+Tyholmsvei+6%2C+Arendal');
  assert.equal(read({ ...contact, place: { name: 'Huset', address: 'Østregate 1, Arendal' } }).place.map, 'https://www.google.com/maps/search/?api=1&query=Huset%2C+%C3%98stregate+1%2C+Arendal');
});

test('a draft not finished is read all the same', () => {
  for (const c of [{}, { age: {}, place: {}, social: [{}] }, { age: { from: null, to: 20 } }]) {
    assert.doesNotMatch(JSON.stringify(drafted(c)), /undefined|null|NaN/);
    assert.deepEqual([drafted(c).phone, drafted(c).email, drafted(c).place.name], ['Telefon mangler', 'E-post mangler', 'Sted mangler']);
  }
  assert.equal(drafted({ social: [{}] }).social[0].text, 'Navn mangler');
  assert.deepEqual(drafted(contact), read(contact));
});
