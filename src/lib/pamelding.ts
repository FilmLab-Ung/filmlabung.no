// The sign-up form for a course, "Meld deg på" (README, "The sign-up form"): its rules, and the e-mail it becomes.
// The form they have been using, kept as it is (Christopher, 2026-11-15: Kulturkammeret's key-card contract, built as
// MOCKUPS/pamelding.html), finished the way Christopher set out on 2026-12-02: it is sent to post@, Rawad prints it, and it is
// signed at the office when the young person comes; for anyone under 15, a guardian signs the photo consent there.
// Shared by the page (components/course/SignupForm.astro, which shows a message by each field that is wrong) and the server
// code (worker/index.ts, which checks again), so the two can never disagree. Tested in pamelding.test.ts.
import { FROM, TO, MAX as SHORT, valid } from './skjema.ts';

// The fields, in the form's order, each with the message shown when it is wrong (the mockup's words)
export const MESSAGES = {
  fornavn: 'Skriv fornavnet ditt',
  etternavn: 'Skriv etternavnet ditt',
  fodt: 'Skriv en gyldig fødselsdato, for eksempel 27 3 2011',
  adresse: 'Skriv adressen din',
  tlf: 'Skriv telefonnummeret ditt, med minst 8 siffer',
  epost: 'Skriv en e-postadresse, for eksempel navn@eksempel.no',
  fnavn: 'Skriv navnet til en foresatt',
  ftlf: 'Skriv telefonnummeret til en foresatt, med minst 8 siffer',
  regler: 'Kryss av for at du godtar retningslinjene',
  fregler: 'En foresatt må krysse av for at de godtar retningslinjene',
  bilder: 'Svar ja eller nei på bilder og film',
} as const;
export type Field = keyof typeof MESSAGES;

export const MAX = { navn: 60, adresse: 150, tlf: SHORT.tlf, epost: SHORT.epost };
export const ADULT = 18, PHOTOS_ALONE = 15;   // under 18: a guardian signs too; under 15: a guardian signs the photo consent

// What the form holds, as typed. The birth date is three boxes (easier to type than a date picker).
export interface Values {
  fornavn: string; etternavn: string; dag: string; mnd: string; aar: string; adresse: string; tlf: string; epost: string;
  fnavn: string; ftlf: string; regler: boolean; fregler: boolean; bilder: string;
}

// The birth date, or null until the three boxes make a real day in the past. The day is read as a date in Norway.
export function born({ dag, mnd, aar }: Pick<Values, 'dag' | 'mnd' | 'aar'>, today: Date) {
  if (![dag, mnd, aar].every(s => /^\d+$/.test(s))) return null;
  const [d, m, y] = [+dag, +mnd, +aar], b = new Date(Date.UTC(y, m - 1, d));
  return y > 1900 && b.getUTCFullYear() === y && b.getUTCMonth() === m - 1 && b.getUTCDate() === d && b <= today ? b : null;
}
// Age in whole years on a given day, counted in Norway's calendar (the evening before a birthday, it is not yet that age)
export function age(b: Date, today: Date) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo' }).format(today).split('-').map(Number);
  return y - b.getUTCFullYear() - (m < b.getUTCMonth() + 1 || (m === b.getUTCMonth() + 1 && d < b.getUTCDate()) ? 1 : 0);
}

// The fields that break a rule, in the form's order. A guardian's fields count only under 18.
export function wrong(v: Values, today: Date): Field[] {
  const b = born(v, today), minor = !!b && age(b, today) < ADULT;
  const name = (s: string) => s !== '' && s.length <= MAX.navn, phone = (s: string) => s !== '' && valid.tlf(s);
  const ok: Record<Field, boolean> = {
    fornavn: name(v.fornavn), etternavn: name(v.etternavn), fodt: !!b, adresse: v.adresse !== '' && v.adresse.length <= MAX.adresse,
    tlf: phone(v.tlf), epost: valid.epost(v.epost),
    fnavn: !minor || name(v.fnavn), ftlf: !minor || phone(v.ftlf),
    regler: v.regler, fregler: !minor || v.fregler, bilder: v.bilder === 'Ja' || v.bilder === 'Nei',
  };
  return (Object.keys(MESSAGES) as Field[]).filter(f => !ok[f]);
}

// The course a sign-up is for, from the course form (forSignup in kurs.ts): name, "Vinterkurs 2027, 22.–26. februar"; waiting:
// it is full; open: it can be joined; age: its "Alder" as written, "13–20 år"; start: its first day, "2027-02-22" (or empty).
// Handed in by the server code, never read from what the page sends, which a visitor can change.
export interface Course { name: string; waiting: boolean; open: boolean; age: string; start: string }

// The course's age group, from its "Alder" as written ("13–20 år", "13-20", "13 til 20 år"): null if it doesn't give two ages
export function ageGroup(text: string) {
  const m = /(\d{1,2})\s*(?:[-–—]|til)\s*(\d{1,2})/.exec(text);
  return m && +m[1] <= +m[2] ? { from: +m[1], to: +m[2] } : null;
}

export interface Signup extends Values {
  born: Date;
  course: string;     // the course's name, "Vinterkurs 2027, 22.–26. februar"
  waiting: boolean;   // the course is full: a place on the waiting list
  test: boolean;      // sent from the hidden preview page, so not a real sign-up
  closed: boolean;    // sent while the course couldn't be joined (not published, or sign-up closed): maybe not a real sign-up
  outside: string;    // outside the course's age group on its first day: what the e-mail says, "21 år … (13–20 år)"; else empty
}

// What was sent, tidied: spaces trimmed and lines joined. 'trap': the field only robots fill in is not empty. null: a rule is
// broken. A guardian's details are kept only for someone under 18: nothing is collected that isn't needed.
// The course, and whether it is full or can be joined, come from the course form (course). The page sends only one field of its
// own besides what was typed, the preview copy's TEST mark: it can only mark a sign-up as a test, never make one look real.
// Outside the course's age group on its first day, a sign-up still goes to post@, saying so (outside): what to do about it is the
// office's call, not the site's (Christopher, 2026-12-07). With no age group to read, or no first day yet, nothing is said.
export function readSignup(data: FormData, today: Date, course: Course): Signup | 'trap' | null {
  const get = (name: string) => String(data.get(name) ?? '').trim(), line = (name: string) => get(name).replace(/\s+/g, ' ');
  if (get('nettside')) return 'trap';
  const v: Values = {
    fornavn: line('fornavn'), etternavn: line('etternavn'), dag: get('dag'), mnd: get('mnd'), aar: get('aar'), adresse: line('adresse'),
    tlf: line('tlf'), epost: get('epost'), fnavn: line('fnavn'), ftlf: line('ftlf'),
    regler: get('regler') === 'ja', fregler: get('fregler') === 'ja', bilder: get('bilder'),
  };
  const b = born(v, today);
  if (!b || !course.name || wrong(v, today).length) return null;
  const minor = age(b, today) < ADULT, group = ageGroup(course.age);
  const then = /^\d{4}-\d{2}-\d{2}$/.test(course.start) ? age(b, new Date(`${course.start}T12:00:00Z`)) : null;   // on the first day
  const outside = group && then !== null && (then < group.from || then > group.to)
    ? `${then} år når kurset starter, utenfor aldersgruppen for kurset (${course.age.trim()})` : '';
  return { ...v, ...(minor ? {} : { fnavn: '', ftlf: '', fregler: false }), born: b,
    course: course.name, waiting: course.waiting, test: get('test') === 'ja', closed: !course.open, outside };
}

// The e-mail to post@, laid out to be printed and signed at the office. Its Reply-To is the young person, so "Svar" answers them.
// Only what applies is printed: a guardian's part under 18, the photo consent's signature under 15.
export function emailFor(s: Signup, sent: Date) {
  const day = (d: Date) => d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Oslo' });
  const years = age(s.born, sent), name = `${s.fornavn} ${s.etternavn}`, sign = (who: string) => `${who}: ________________________________`;
  const what = s.waiting ? 'Venteliste' : 'Påmelding';
  return {
    from: FROM,
    to: TO,
    replyTo: { email: s.epost, name },
    subject: `${s.test ? 'TEST fra forhåndsvisningen – ' : s.closed ? 'OBS, kurset er ikke åpent – ' : ''}${what}: ${s.course}: ${name}`,
    text: [
      `${what.toUpperCase()}: ${s.course}`,
      ...(s.test ? ['TEST, sendt fra forhåndsvisningen av påmeldingen. Ikke en ekte påmelding.']
        : s.closed ? ['OBS: Kurset var ikke åpent for påmelding da dette ble sendt (ikke publisert, eller påmeldingen stengt). Kan være en test, eller fra noen som hadde skjemaet åpent fra før.'] : []),
      ...(s.outside ? [`Merk: ${s.outside}.`] : []),
      '',
      'DELTAKER',
      `Navn: ${name}`, `Fødselsdato: ${day(s.born)} (${years} år)`, `Adresse: ${s.adresse}`, `Telefon: ${s.tlf}`, `E-post: ${s.epost}`,
      ...(years < ADULT ? ['', 'FORESATT', `Navn: ${s.fnavn}`, `Telefon: ${s.ftlf}`] : []),
      '',
      'REGLER',
      'Har lest og godtar retningslinjene for nøkkelkortet: Ja',
      ...(years < ADULT ? ['En foresatt har lest og godtar det samme: Ja'] : []),
      'Reglement for utleie og branninstruks: leses og skrives under på kontoret.',
      '',
      'BILDER OG FILM',
      `Kan vise bilder og film der deltakeren er med, på nettsiden og i sosiale medier: ${s.bilder}`,
      ...(years < PHOTOS_ALONE ? ['Under 15 år: svaret gjelder først når en foresatt har skrevet under på det nedenfor.'] : []),
      '',
      'SKRIVES UNDER PÅ KONTORET',
      `${sign('Deltaker')}   Dato: ____________`,
      ...(years < ADULT ? [sign('Foresatt')] : []),
      ...(years < PHOTOS_ALONE ? [sign('Foresatt, for bilder og film')] : []),
      sign('Tatt imot av'),
      '', '-- ',
      `Sendt fra påmeldingsskjemaet på filmlabung.no ${day(sent)}. Trykk Svar for å svare ${name}.`,
      'Personvern: slett e-posten når påmeldingen er skrevet ut.',
    ].join('\n'),
  };
}
