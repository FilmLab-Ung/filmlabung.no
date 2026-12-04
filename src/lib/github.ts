// Klipperommet's key (README, "Klipperommet"): saving on GitHub. A GitHub App owned by the organisation, installed on this repository
// only, may read and write its content and read the checks' results. The server code signs in as the app with its private key (a
// secret on Cloudflare) and is given a key to the repository that lasts an hour, kept while it lasts. With it:
//   read()     a content file as saved on main now, with its version (GitHub's "sha": git's own name for the file's content)
//   save()     a content file saved on main as one commit, only if the file is still at the version the draft began from
//   checked()  what the automatic checks (.github/workflows/sjekk.yml) said about a save
// GitHub's REST API with fetch, and Web Crypto for the app's signature: no package. Tested in github.test.ts.

export const REPO = { owner: 'FilmLab-Ung', name: 'filmlabung.no' };
const API = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;
// The address a save is signed with, beside the editor's name: the site's own sending address, so no editor's address goes into Git
const AUTHOR = 'klipperommet@nettside.filmlabung.no';

// The app's settings, from Cloudflare (README, "Klipperommet")
export interface App {
  id?: string;    // GITHUB_APP: the app's Client ID
  key?: string;   // GITHUB_NOKKEL, a secret: its private key, the file GitHub gives, as it is
}
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const b64url = (data: string | ArrayBuffer) => btoa(typeof data === 'string' ? latin1(new TextEncoder().encode(data)) : latin1(new Uint8Array(data)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const latin1 = (b: Uint8Array) => { let s = ''; for (const c of b) s += String.fromCharCode(c); return s; };
const unbase64 = (s: string) => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));

// The private key. GitHub gives it in RSA's own format (PKCS #1); Web Crypto reads only the general one (PKCS #8), which is the
// same key with a fixed header saying "RSA" around it. Wrapped here, so the file from GitHub can be pasted in as it is.
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
const length = (n: number) => n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255];
function pkcs8(pem: string) {
  const der = unbase64(pem.replace(/-----[^-]+-----/g, ''));
  if (!/BEGIN RSA PRIVATE KEY/.test(pem)) return der;
  const inner = [0x02, 1, 0, 0x30, 13, 6, 9, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 1, 1, 1, 5, 0, 0x04, ...length(der.length), ...der];
  return new Uint8Array([0x30, ...length(inner.length), ...inner]);
}
let signer: { pem: string; key: CryptoKey } | null = null;
let kept: { app: string; token: string; until: number } | null = null;

// The app's own token (a JWT, at most 10 minutes long), signed with its private key; then the key to the repository, kept until five
// minutes before it ends
async function token(app: App, fetcher: Fetch, now: number) {
  if (!app.id || !app.key) throw new Error('Klipperommet has no GitHub App: GITHUB_APP and GITHUB_NOKKEL (README, "Klipperommet")');
  if (kept?.app === app.id && kept.until > now) return kept.token;
  if (signer?.pem !== app.key) signer = { pem: app.key, key: await crypto.subtle.importKey('pkcs8', pkcs8(app.key), RSA, false, ['sign']) };
  const s = Math.floor(now / 1000), unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ iat: s - 60, exp: s + 540, iss: app.id }))}`;
  const jwt = `${unsigned}.${b64url(await crypto.subtle.sign(RSA, signer.key, new TextEncoder().encode(unsigned)))}`;
  const installed = await ask(fetcher, `${API}/installation`, jwt);
  const { id } = await answered(installed, 'The app is not installed on the repository');
  // Only this repository, and only what Klipperommet does, whatever more the app may be given later
  const made = await ask(fetcher, `https://api.github.com/app/installations/${id}/access_tokens`, jwt, { method: 'POST',
    body: JSON.stringify({ repositories: [REPO.name], permissions: { contents: 'write', checks: 'read' } }) });
  const { token: t, expires_at } = await answered(made, 'No key to the repository');
  kept = { app: app.id, token: t, until: Date.parse(expires_at) - 5 * 60_000 };
  return t;
}
const ask = (fetcher: Fetch, url: string, bearer: string, init: RequestInit = {}) => fetcher(url, { ...init, headers: {
  Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'filmlabung.no Klipperommet', Authorization: `Bearer ${bearer}`,
} });
async function answered(answer: Response, what: string) {
  if (!answer.ok) throw new Error(`GitHub: ${what} (${answer.status})`);
  return answer.json();
}
const call = async (app: App, path: string, fetcher: Fetch, now: number, init?: RequestInit) => ask(fetcher, API + path, await token(app, fetcher, now), init);

// A content file on main now: its text and its version
export async function read(app: App, file: string, fetcher: Fetch = fetch, now = Date.now()) {
  const { content, sha } = await answered(await call(app, `/contents/${file}?ref=main`, fetcher, now), `${file} could not be read`);
  return { text: new TextDecoder().decode(unbase64(content)), version: sha as string };
}

// A content file saved on main, as one commit, named the way the notice to post@ knows it (src/lib/varsel.ts) and signed with the
// editor's name. base: the version the draft began from. GitHub refuses the save if the file has been saved since ('utdatert').
// Otherwise: the file's new version and the commit's.
export async function save(app: App, { file, text, base, name }: { file: string; text: string; base: string; name: string },
  fetcher: Fetch = fetch, now = Date.now()): Promise<{ version: string; commit: string } | 'utdatert'> {
  const answer = await call(app, `/contents/${file}`, fetcher, now, { method: 'PUT', body: JSON.stringify({
    message: `Update ${file} (via Klipperommet)\n\nLagret av ${name} i Klipperommet.`,
    content: btoa(latin1(new TextEncoder().encode(text))), sha: base, branch: 'main', author: { name, email: AUTHOR },
  }) });
  if (answer.status === 409) return 'utdatert';
  const { content, commit } = await answered(answer, `${file} could not be saved`);
  return { version: content.sha, commit: commit.sha };
}

// The names of the files in a folder on main now (none if there is no such folder yet)
export async function names(app: App, folder: string, fetcher: Fetch = fetch, now = Date.now()): Promise<string[]> {
  const answer = await call(app, `/contents/${folder}?ref=main`, fetcher, now);
  if (answer.status === 404) return [];
  const found = await answered(answer, `${folder} could not be read`);
  return Array.isArray(found) ? found.map((f: { name: string }) => f.name) : [];
}

// A new file on main, as one commit, named the way the editing tool names an upload ("Create src/assets/… (via Pages CMS)"), so the
// notice to post@ knows it too (src/lib/varsel.ts), and signed with the editor's name. content: the file in base64, as the room sent
// it. Sent with no version to replace, so GitHub never writes it over a file that is there: it refuses instead ('finnes').
export async function upload(app: App, { file, content, name }: { file: string; content: string; name: string },
  fetcher: Fetch = fetch, now = Date.now()): Promise<{ commit: string } | 'finnes'> {
  const answer = await call(app, `/contents/${file}`, fetcher, now, { method: 'PUT', body: JSON.stringify({
    message: `Create ${file} (via Klipperommet)\n\nLastet opp av ${name} i Klipperommet.`, content, branch: 'main', author: { name, email: AUTHOR },
  }) });
  if (answer.status === 422) return 'finnes';
  const { commit } = await answered(answer, `${file} could not be uploaded`);
  return { commit: commit.sha };
}

// What the checks said about a save (the job "sjekk" in sjekk.yml, which also puts it live on main):
//   venter: not started yet; sjekkes: running; ferdig: passed, and live; stoppet: stopped, and post@ gets the notice;
//   erstattet: stepped aside for a newer save, whose run checks this one too (sjekk.yml's concurrency)
export type Checked = 'venter' | 'sjekkes' | 'ferdig' | 'stoppet' | 'erstattet';
export async function checked(app: App, commit: string, fetcher: Fetch = fetch, now = Date.now()): Promise<Checked> {
  const { check_runs: runs } = await answered(await call(app, `/commits/${commit}/check-runs?check_name=sjekk`, fetcher, now), 'The checks could not be read');
  const run = runs?.[0];
  if (!run) return 'venter';
  if (run.status !== 'completed') return 'sjekkes';
  return run.conclusion === 'success' ? 'ferdig' : run.conclusion === 'cancelled' ? 'erstattet' : 'stoppet';
}
