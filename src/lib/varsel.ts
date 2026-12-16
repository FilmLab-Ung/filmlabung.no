// The notice ("varsel"). When the automatic checks on GitHub stop a save made in the editing tool, or its upload fails, post@ and
// whoever looks after the code get an e-mail in Norwegian: what was stopped, why in plain words, where the change is now, and what to
// do. A save that went live but made a page heavy to load gets one too, which says so. No e-mail means the save went live and all is
// well. Pushes of code get no notice: GitHub e-mails whoever pushed. README, "The notice". Tested in varsel.test.ts.
//   reportFrom(): on GitHub, after a run (.github/varsel.ts): what happened, from what the checks printed and found.
//   together(): on GitHub, when more than one save was set aside at once: which of them held the fault, if that can be known.
//   readReport() and noticeFor(): in the site's server code (worker/index.ts), which checks the report and sends the e-mail.
import { TO } from './skjema.ts';

// The site's address, for GitHub's small scripts (.github/), which run without packages and can't read astro.config.mjs
export const SITE = 'https://filmlabung.no';
export const NOTICE_FROM = { email: 'varsel@nettside.filmlabung.no', name: 'FilmLab Ung nettside' };

// 'tung': published, but a page is heavy. All the others: stopped.
const KINDS = ['bilde', 'vekt', 'tilgjengelighet', 'lenke', 'opplasting', 'annet', 'tung'] as const;
type Kind = typeof KINDS[number];
// A save: what was saved, by the room's name for its page ("Om oss", "Kurset (utkast)"), "Bilder" for a photo deleted, or else its form's
// name in the editing tool; who saved, when GitHub knows (empty for saves made through the tool's own account); when (ISO time)
export interface Save { form: string; who: string; when: string }
export interface Report extends Save {   // the save the notice is about: the newest, or the one that held the fault (found)
  kind: Kind;
  pages: string[];   // the pages a check stopped, or the heavy ones ("/om-oss/")
  picture: string;   // 'bilde': the picture that wasn't found
  aside: boolean;    // set aside, so the next save goes out as normal (.github/angre.ts)
  run: string;       // the run on GitHub, for whoever looks after the code
  saves: Save[];     // more than one save set aside at once (together(), below): each, newest first, or the one that held the fault first
  found: boolean;    // which of them held the fault is known: the first, which is the report's own save
}

// The pages Klipperommet saves, by their content files, with the room's name for each (src/pages/klipperommet/index.astro, PAGES): a
// save of one is called that, however it was saved. Kept in step with the room by varsel.test.ts.
export const ROOM: Record<string, string> = {
  'src/data/kurs.json': 'Kurset', 'src/data/mellom-kursene.json': 'Mellom kursene', 'src/data/hjem.json': 'Forsiden', 'src/data/om-oss.json': 'Om oss',
  'src/data/aktiviteter.json': 'Kalender', 'src/data/stotte.json': 'Støttespillere', 'src/data/site.json': 'Kontaktinfo',
};

// A run on GitHub that failed or published, as .github/varsel.ts hands it over
export interface Run {
  message: string;        // the save's commit message: "Update src/data/om-oss.json (via Pages CMS)", or "(via Klipperommet)"
  author: string;
  time: string;
  url: string;
  upload: string;         // how the upload to Cloudflare went: "success", "failure", or "skipped" when a check stopped the save before it
  log: string;            // what `npm run check` printed
  failed: { file: string; title: string }[];   // the checks that failed (Playwright's report)
  heavy: string[];        // the pages heavier than code may make them (checks/vekt.spec.ts, "tung"); listed once per try
  forms: Record<string, string>;               // content file → the form's name in the editing tool (.pages.yml)
}

// A save from the editing tool, from Klipperommet or from the nightly check when a course is over (theirs are named the same way, each
// with its own name: src/lib/github.ts, kursslutt.ts), by its commit; null for anything else. A page's draft saved in Klipperommet
// (src/data/utkast/, module E10) is named by its page: "Kurset (utkast)"
function named(message: string, author: string, time: string, forms: Record<string, string>): Save | null {
  const saved = message.match(/^(?:Create|Update|Delete) (\S+) \(via (?:Pages CMS|Klipperommet|the nightly check)\)/);
  if (!saved) return null;
  const file = saved[1], draft = file.replace('src/data/utkast/', 'src/data/'), name = (f: string) => ROOM[f] ?? forms[f];
  return {
    form: name(file) ?? (draft !== file && name(draft) ? `${name(draft)} (utkast)` : file.startsWith('src/assets/') ? 'Bilder' : file),
    who: author === 'pages-cms[bot]' ? '' : author,
    when: time,
  };
}

// null: not a save (named()), or one that was published with nothing to say about it
export function reportFrom(run: Run): Report | null {
  const saved = named(run.message, run.author, run.time, run.forms);
  if (!saved) return null;
  const base = { ...saved, run: run.url, pages: [] as string[], picture: '', aside: false, saves: [] as Save[], found: false };
  // The checks name a page first: "/om-oss/ on a phone", "/om-oss/ is light on a phone before scrolling"
  const pagesFrom = (check: string) => [...new Set(run.failed.filter(f => f.file === check).map(f => f.title.split(' ')[0]).filter(p => p.startsWith('/')))];
  const picture = run.log.match(/No picture at "([^"]+)"/);
  if (run.upload === 'success') return run.heavy.length ? { ...base, kind: 'tung', pages: [...new Set(run.heavy)] } : null;
  if (run.upload === 'failure') return { ...base, kind: 'opplasting' };
  if (picture) return { ...base, kind: 'bilde', picture: picture[1] };
  if (pagesFrom('vekt.spec.ts').length) return { ...base, kind: 'vekt', pages: pagesFrom('vekt.spec.ts') };
  if (pagesFrom('tilgjengelighet.spec.ts').length) return { ...base, kind: 'tilgjengelighet', pages: pagesFrom('tilgjengelighet.spec.ts') };
  if (run.failed.some(f => f.file === 'lenker.spec.ts')) {
    return { ...base, kind: 'lenke', pages: [...new Set([...run.log.matchAll(/on (\/\S*): \S+ (?:is not in the built site|has no spot called)/g)].map(m => m[1]))] };
  }
  return { ...base, kind: 'annet' };
}

// The saves set aside at once (.github/angre.ts), when there were more than one: the checks ran once for them all, as a newer save's run
// steps in for an older one's (sjekk.yml, "concurrency"), and the report is made from the newest. A picture that isn't there is found in
// the save that put its name in: the notice is then about that one, and names the others as set aside with it (Christopher's test,
// 2026-12-16: his good save of Mellom kursene was named for a picture missing on Om oss). Otherwise it names them all. added: the lines
// each save put in the content files.
export interface Aside { message: string; author: string; time: string; added: string }
export function together(r: Report, aside: Aside[], forms: Record<string, string>): Report {
  if (aside.length < 2) return r;
  const saves = aside.map(a => named(a.message, a.author, a.time, forms) ?? { form: a.message, who: a.author, when: a.time });
  const held = r.kind === 'bilde' ? aside.findIndex(a => a.added.includes(`"${r.picture}"`)) : -1;
  if (held < 0) return { ...r, saves, found: false };
  return { ...r, ...saves[held], saves: [saves[held], ...saves.filter((_, i) => i !== held)], found: true };
}

// The report as the server code receives it: anything else is turned away (null)
export function readReport(data: unknown): Report | null {
  const r = (data ?? {}) as Record<string, unknown>;
  const text = (value: unknown, max: number) => typeof value === 'string' && value.length <= max;
  const save = (s: Record<string, unknown>) => text(s.form, 100) && text(s.who, 100) && text(s.when, 40) && !isNaN(Date.parse(s.when as string));
  const pages = Array.isArray(r.pages) && r.pages.length <= 20 && r.pages.every(p => text(p, 100) && (p as string).startsWith('/'));
  // A report from before saves were named together has none (saves); one from before they were set aside isn't (aside)
  const saves = r.saves === undefined ? [] : Array.isArray(r.saves) && r.saves.length <= 20 && r.saves.every(s => s && save(s)) ? r.saves as Save[] : null;
  const ok = KINDS.includes(r.kind as Kind) && pages && save(r) && saves && text(r.picture, 300)
    && text(r.run, 300) && (r.run as string).startsWith('https://github.com/');
  return ok ? { kind: r.kind, form: r.form, who: r.who, when: r.when, pages: r.pages, picture: r.picture, run: r.run, aside: r.aside === true,
    saves: saves.map(({ form, who, when }) => ({ form, who, when })), found: saves.length > 1 && r.found === true } as Report : null;
}

const where = (pages: string[]) => pages.map(p => p === '/' ? 'forsiden' : `siden filmlabung.no${p}`).join(', ').replace(/, ([^,]*)$/, ' og $1');
// [why, what to do], in the room's words. The change is set aside by then, so what to do is to make it again, with what was wrong put right
const REASONS: Record<Exclude<Kind, 'tung'>, (r: Report) => [string, string]> = {
  bilde: r => [`Et bilde som er valgt, finnes ikke: «${r.picture}». Kanskje er det slettet med «Slett bildet», eller så har det fått et annet navn.`,
    'Gjør endringen en gang til, og velg bildet på nytt (eller last det opp igjen).'],
  vekt: r => [`Det ble for tungt å laste ${where(r.pages)} på mobil. Det er nesten alltid et bilde som er for stort.`,
    'Gjør endringen en gang til, med et mindre bilde.'],
  tilgjengelighet: r => [`Sjekken for universell utforming fant noe på ${where(r.pages)} som gjør den vanskelig å bruke for noen, for eksempel et bilde uten beskrivelse.`,
    'Gjør endringen en gang til, og sjekk at alle bildene på siden har en beskrivelse.'],
  lenke: r => [`En lenke ${r.pages.length ? `på ${where(r.pages)} ` : ''}fører ingen steder.`,
    'Gjør endringen en gang til, og sjekk lenkene og nettadressene du har skrevet inn (de skal begynne med https://).'],
  opplasting: () => ['Alle sjekkene gikk bra, men opplastingen til nettsiden feilet flere ganger på rad.',
    'Ingenting, hvis det ikke haster. Haster det, kan den som passer på koden, åpne lenken nederst og trykke «Re-run failed jobs».'],
  annet: r => [`En av de automatiske sjekkene stoppet ${r.saves.length > 1 && !r.found ? 'dem' : 'endringen'}, men grunnen kan ikke sies enkelt her.`,
    'Send denne e-posten til den som passer på koden.'],
};
// Where a change set aside is now. The earlier versions of the pages Klipperommet saves are there, however they were saved (lagring.ts,
// SIDES): all but the switch for what /kurs/ shows ("Kurssiden: hva vises") and the photos
const inRoom = (s: Save) => Object.values(ROOM).includes(s.form.replace(/ \(utkast\)$/, ''));
const kept = (saves: Save[], it: string) => saves.every(inRoom) ? `${it} ligger i Klipperommet under «Tidligere versjoner», merket «Ikke publisert».`
  : `den som passer på koden, kan hente ${it === 'den' ? 'den' : 'dem'} fram igjen.`;
const whereabouts = (r: Report, several: boolean) => r.aside
  ? several ? `Endringene er satt til side, så den neste som lagres, går ut som vanlig. De er ikke borte: ${kept(r.saves, 'de')}`
    : `Endringen er satt til side, så den neste som lagres, går ut som vanlig. Den er ikke borte: ${kept([r], 'den')}`
  : r.kind === 'opplasting' ? 'Endringen er lagret, og går ut sammen med den neste som lagres.'
  : 'Endringen ble ikke satt til side, så nye endringer kan også bli stoppet. Den som passer på koden, må se på det: send denne e-posten dit med en gang.';
// The saves set aside with the one that held the fault, though nothing was wrong with them: one in a sentence, more as a list
const listed = (saves: Save[]) => saves.map(s => `- «${s.form}», lagret ${at(s)}`);
function alongside(others: Save[]) {
  const [it, It] = others.length === 1 ? ['den', 'Den'] : ['dem', 'De'];
  const kept = others.every(inRoom) ? `${It} ligger også i Klipperommet under «Tidligere versjoner».` : `Den som passer på koden, kan hente ${it} fram igjen.`;
  const ok = `Det var ikke noe galt med ${it}, men ${it === 'den' ? 'den' : 'de'} må lagres en gang til. ${kept}`;
  return others.length === 1 ? [`Satt til side sammen med den, fordi de ble sjekket samtidig: «${others[0].form}», lagret ${at(others[0])}. ${ok}`]
    : ['Satt til side sammen med den, fordi de ble sjekket samtidig:', ...listed(others), ok];
}
// When and by whom: "16. desember 2026 kl. 11.09 av Bilge"
function at(s: Save) {
  const t = new Date(s.when);
  const day = t.toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Oslo' });
  const time = t.toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Oslo' }).replace(':', '.');
  return `${day} kl. ${time}${s.who ? ` av ${s.who}` : ' i redigeringsverktøyet'}`;
}
const NUMBERS = ['null', 'én', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti'];

// The e-mail, as it goes to post@ (the server code sends whoever looks after the code the same: worker/index.ts)
export function noticeFor(r: Report) {
  const saved = `Lagret ${at(r)}.`;
  const end = ['', '-- ', `For den som passer på koden: ${r.run}`];
  if (r.kind === 'tung') return {
    from: NOTICE_FROM,
    to: TO,
    subject: `Endringen i «${r.form}» er lagt ut, men en side er blitt tung`,
    text: [
      `En endring som ble lagret i «${r.form}», er lagt ut på filmlabung.no. Ingenting er galt, og det haster ikke.`, '',
      saved, '',
      `Men det er blitt tungt å laste ${where(r.pages)} på mobil. Det er nesten alltid et bilde som er for stort.`, '',
      'Hva du gjør: Bytt til et mindre bilde når det passer, eller send denne e-posten til den som passer på koden. Blir siden mye tyngre enn nå, kan neste endring bli stoppet.',
      ...end,
    ].join('\n'),
  };
  const [why, todo] = REASONS[r.kind](r), more = r.saves.length > 1, several = more && !r.found, n = NUMBERS[r.saves.length] ?? String(r.saves.length);
  const help = r.kind === 'annet' || r.kind === 'opplasting' ? '' : ' Hjelper ikke det, send denne e-posten til den som passer på koden.';
  return {
    from: NOTICE_FROM,
    to: TO,
    subject: several ? `${r.saves.length} endringer er ikke publisert` : `Endringen i «${r.form}» er ikke publisert`,
    text: [
      ...several ? [
        `${n[0].toUpperCase()}${n.slice(1)} endringer som ble lagret like etter hverandre, er ikke publisert på filmlabung.no. De ble sjekket samtidig, og det er ikke kjent hvilken av dem som ble stoppet. Nettsiden er som før, og de som lagret, har ikke gjort noe galt.`, '',
        ...listed(r.saves),
      ] : [
        `En endring som ble lagret i «${r.form}», er ikke publisert på filmlabung.no. Nettsiden er som før, og den som lagret, har ikke gjort noe galt.`, '',
        saved,
      ], '',
      `Hvorfor: ${why}`, '',
      whereabouts(r, several), '',
      ...more && r.found ? [...alongside(r.saves.slice(1)), ''] : [],
      `Hva du gjør: ${several && r.kind !== 'annet'
        ? 'Gjør endringene en gang til, én om gangen, og vent til den første er ute (5–10 minutter) før du lagrer den neste. Da stoppes bare den med feilen, og e-posten om den sier hva som må rettes.'
        : todo}${help}`, '',
      'Når en endring går gjennom, kommer det ingen slik e-post. Da er den ute på nettsiden etter 5–10 minutter.',
      ...end,
    ].join('\n'),
  };
}
