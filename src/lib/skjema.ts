// The short form at /neste-kurs/ ("Vil du bli med?"): its rules, and the e-mail it becomes. Shared by the page
// (src/pages/neste-kurs.astro, which shows a message next to a field that is wrong) and the server code (worker/index.ts,
// which checks again, since anyone can send anything to an address), so the two can never disagree. Tested in skjema.test.ts.

export interface Form { navn: string; epost: string; tlf: string; melding: string }

// The only sender and the only recipient. They must match `send_email` in wrangler.jsonc, which holds Cloudflare to them.
export const FROM = { email: 'skjema@nettside.filmlabung.no', name: 'FilmLab Ung nettside' };
export const TO = 'post@filmlabung.no';

export const MAX = { navn: 100, epost: 254, tlf: 30, melding: 500 };
export const valid: Record<keyof Form, (value: string) => boolean> = {
  navn: v => v !== '' && v.length <= MAX.navn,
  epost: v => v.length <= MAX.epost && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  tlf: v => v === '' || (v.length <= MAX.tlf && v.replace(/\D/g, '').length >= 8),
  melding: v => v.length <= MAX.melding,
};

// What was sent, tidied: spaces trimmed, line breaks kept only in the message.
// 'trap': the hidden field that only robots fill in (the page hides it from people and screen readers) is not empty.
// null: something breaks a rule.
export function readForm(data: FormData): Form | 'trap' | null {
  const get = (name: string) => String(data.get(name) ?? '').trim();
  if (get('nettside')) return 'trap';
  const line = (name: string) => get(name).replace(/\s+/g, ' ');
  const form: Form = { navn: line('navn'), epost: get('epost'), tlf: line('tlf'), melding: get('melding').replace(/\r\n?/g, '\n') };
  return (Object.keys(valid) as (keyof Form)[]).every(key => valid[key](form[key])) ? form : null;
}

// The e-mail to post@. Its Reply-To is the person who wrote, so "Svar" in the e-mail app answers them.
// The last line is the promise in Personvern: deleted once we have said the course is open, and after 12 months at the latest.
export function emailFor({ navn, epost, tlf, melding }: Form, sent: Date) {
  const day = (d: Date) => d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Oslo' });
  const deleteBy = new Date(sent);
  deleteBy.setUTCFullYear(sent.getUTCFullYear() + 1);
  return {
    from: FROM,
    to: TO,
    replyTo: { email: epost, name: navn },
    subject: `Beskjed om neste kurs: ${navn}`,
    text: [
      'Jeg vil ha beskjed om neste kurs.', '',
      `Navn: ${navn}`, `E-post: ${epost}`, ...(tlf ? [`Telefon: ${tlf}`] : []),
      ...(melding ? ['', 'Melding:', melding] : []),
      '', '-- ',
      `Sendt fra skjemaet på filmlabung.no/neste-kurs/ ${day(sent)}. Trykk Svar for å svare ${navn}.`,
      `Personvern: slett e-posten når dere har sagt fra om neste kurs, og senest ${day(deleteBy)}.`,
    ].join('\n'),
  };
}
