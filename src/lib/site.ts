// Who FilmLab Ung is and how to reach us, for every page. What an editor changes is in src/data/site.json ("Kontakt og adresse" in the
// forms, Kontakt in Klipperommet); what never changes with an edit is here: the name, the menu and the organisation number.
// Stored once, shown in many places. Tested in site.test.ts.
import saved from '../data/site.json' with { type: 'json' };

export interface Contact {
  age?: { from?: number | null; to?: number | null };   // the ages FilmLab Ung is for, the one place they are written
  description?: string; about?: string;
  place?: { name?: string; address?: string; postcode?: string };
  phone?: string; email?: string; social?: { text?: string; href?: string }[];
}
const FIXED = {
  name: 'FilmLab Ung',
  menu: [{ text: 'Hjem', href: '/' }, { text: 'Kurs', href: '/#kurs' }, { text: 'Kalender', href: '/kalender/' }, { text: 'Om oss', href: '/om-oss/' }],
  orgnr: '934832434',
};
// In the two texts the ages are written as this, and stand there as "13 og 20"
const AGES = '{alder}';

// A contact file as the pages use it
export function read({ age, description, about, place, phone, email, social }: Contact) {
  const from = age?.from ?? '…', to = age?.to ?? '…', text = (s?: string) => s?.trim().replaceAll(AGES, `${from} og ${to}`) ?? '';
  const name = place?.name?.trim() ?? '', address = place?.address?.trim() ?? '';
  return {
    ...FIXED, ages: `${from}–${to} år`, description: text(description), about: text(about),
    // The map opens at the address, whatever it is changed to
    place: { name, address, postcode: place?.postcode?.trim() ?? '',
      map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, address].filter(Boolean).join(', ')).replaceAll('%20', '+')}` },
    phone: phone?.trim() ?? '', email: email?.trim() ?? '',
    social: (social ?? []).map(s => ({ text: s.text?.trim() ?? '', href: s.href?.trim() ?? '' })),
  };
}
export type Site = ReturnType<typeof read>;
// A draft, with what is missing said in its place: a link with no words would stop the draft at the accessibility check
export function drafted(contact: Contact): Site {
  const s = read(contact), { place } = s;
  return { ...s, phone: s.phone || 'Telefon mangler', email: s.email || 'E-post mangler', place: { ...place, name: place.name || 'Sted mangler', address: place.address || 'Adresse mangler' },
    social: s.social.map(({ text, href }) => ({ text: text || 'Navn mangler', href })) };
}
export const site = read(saved);
// On a page drawn from a draft of the contact details (src/pages/kontakt/[utkast].astro), the draft's; on every other, as saved
export const siteOn = (locals: App.Locals): Site => locals.site ?? site;
