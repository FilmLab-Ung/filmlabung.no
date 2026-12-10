// The notice ("varsel"). When the automatic checks on GitHub stop a save made in the editing tool, or its upload fails,
// post@ gets an e-mail in Norwegian: what was stopped, why in plain words, and what to do. A save that went live but made a page
// heavy to load gets one too, which says so. No e-mail means the save went live and all is well. Pushes of code get no notice:
// GitHub e-mails whoever pushed. README, "The notice". Tested in varsel.test.ts.
//   reportFrom(): on GitHub, after a run (.github/varsel.ts): what happened, from what the checks printed and found.
//   readReport() and noticeFor(): in the site's server code (worker/index.ts), which checks the report and sends the e-mail.
import { TO } from './skjema.ts';

export const NOTICE_FROM = { email: 'varsel@nettside.filmlabung.no', name: 'FilmLab Ung nettside' };

// 'tung': published, but a page is heavy. All the others: stopped.
const KINDS = ['bilde', 'vekt', 'tilgjengelighet', 'lenke', 'opplasting', 'annet', 'tung'] as const;
type Kind = typeof KINDS[number];
export interface Report {
  kind: Kind;
  form: string;      // what was saved, by its name in the editing tool ("Om oss"), or "Media" for a picture
  who: string;       // who saved, when GitHub knows; empty for saves made through the tool's own account
  when: string;      // when it was saved (ISO time)
  pages: string[];   // the pages a check stopped, or the heavy ones ("/om-oss/")
  picture: string;   // 'bilde': the picture that wasn't found
  run: string;       // the run on GitHub, for whoever looks after the code
}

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

// null: not a save from the editing tool, from Klipperommet or from the nightly check when a course is over (theirs are named the same
// way, each with its own name: src/lib/github.ts, kursslutt.ts), or one that was published with nothing to say about it
export function reportFrom(run: Run): Report | null {
  const saved = run.message.match(/^(?:Create|Update|Delete) (\S+) \(via (?:Pages CMS|Klipperommet|the nightly check)\)/);
  if (!saved) return null;
  // A page's draft saved in Klipperommet (src/data/utkast/, module E10) by its page's form: "Kurssiden: kurset (utkast)"
  const file = saved[1], draft = file.replace('src/data/utkast/', 'src/data/');
  const base = {
    form: run.forms[file] ?? (draft !== file && run.forms[draft] ? `${run.forms[draft]} (utkast)` : file.startsWith('src/assets/') ? 'Media' : file),
    who: run.author === 'pages-cms[bot]' ? '' : run.author,
    when: run.time, run: run.url, pages: [] as string[], picture: '',
  };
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

// The report as the server code receives it: anything else is turned away (null)
export function readReport(data: unknown): Report | null {
  const r = (data ?? {}) as Record<string, unknown>;
  const text = (value: unknown, max: number) => typeof value === 'string' && value.length <= max;
  const pages = Array.isArray(r.pages) && r.pages.length <= 20 && r.pages.every(p => text(p, 100) && (p as string).startsWith('/'));
  const ok = KINDS.includes(r.kind as Kind) && pages && text(r.form, 100) && text(r.who, 100) && text(r.picture, 300)
    && text(r.when, 40) && !isNaN(Date.parse(r.when as string)) && text(r.run, 300) && (r.run as string).startsWith('https://github.com/');
  return ok ? { kind: r.kind, form: r.form, who: r.who, when: r.when, pages: r.pages, picture: r.picture, run: r.run } as Report : null;
}

const where = (pages: string[]) => pages.map(p => p === '/' ? 'forsiden' : `siden filmlabung.no${p}`).join(', ').replace(/, ([^,]*)$/, ' og $1');
// [why, what to do]
const REASONS: Record<Exclude<Kind, 'tung'>, (r: Report) => [string, string]> = {
  bilde: r => [`Et bilde som er valgt i skjemaet, finnes ikke: «${r.picture}». Kanskje er det slettet under Media, eller så har det fått et annet navn.`,
    'Åpne skjemaet, velg bildet på nytt (eller last det opp igjen under Media), og lagre.'],
  vekt: r => [`Det ble for tungt å laste ${where(r.pages)} på mobil. Det er nesten alltid et bilde som er for stort.`,
    'Bruk et mindre bilde, og lagre på nytt.'],
  tilgjengelighet: r => [`Sjekken for universell utforming fant noe på ${where(r.pages)} som gjør den vanskelig å bruke for noen, for eksempel et bilde uten beskrivelse.`,
    'Sjekk at alle bildene i skjemaet har en beskrivelse, og lagre på nytt.'],
  lenke: r => [`En lenke ${r.pages.length ? `på ${where(r.pages)} ` : ''}fører ingen steder.`,
    'Sjekk lenkene og nettadressene i skjemaet (de skal begynne med https://), og lagre på nytt.'],
  opplasting: () => ['Alle sjekkene gikk bra, men opplastingen til nettsiden feilet. Det er ikke din feil.',
    'Lagre en gang til om noen minutter.'],
  annet: () => ['En av de automatiske sjekkene stoppet endringen, men grunnen kan ikke sies enkelt her.',
    'Send denne e-posten til den som passer på koden.'],
};

// The e-mail to post@
export function noticeFor(r: Report) {
  const at = new Date(r.when);
  const day = at.toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Oslo' });
  const time = at.toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Oslo' }).replace(':', '.');
  const saved = `Lagret ${day} kl. ${time}${r.who ? ` av ${r.who}` : ' i redigeringsverktøyet'}.`;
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
  const [why, todo] = REASONS[r.kind](r);
  return {
    from: NOTICE_FROM,
    to: TO,
    subject: `Endringen i «${r.form}» ble ikke lagt ut`,
    text: [
      `En endring som ble lagret i «${r.form}», ble ikke lagt ut på filmlabung.no. Nettsiden er som før.`, '',
      saved, '',
      `Hvorfor: ${why}`, '',
      `Hva du gjør: ${todo}${r.kind === 'annet' ? '' : ' Hjelper ikke det, send denne e-posten til den som passer på koden.'}`, '',
      'Når en endring går gjennom, kommer det ingen slik e-post. Da er den ute på nettsiden etter et par minutter.',
      ...end,
    ].join('\n'),
  };
}
