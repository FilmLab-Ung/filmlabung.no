// Klipperommet's key (README, "Klipperommet"): saving on GitHub. A GitHub App owned by the organisation, installed on this repository
// only, may read and write its content and read the checks' results. The server code signs in as the app with its private key (a
// secret on Cloudflare) and is given a key to the repository that lasts an hour, kept while it lasts. With it:
//   read()     a content file as saved on main now, with its version (GitHub's "sha": git's own name for the file's content)
//   commit()   content files saved on main as one commit, only if each is still at the version the draft began from (since module
//              E10, a page and its draft can change together)
//   checked()  what the automatic checks (.github/workflows/sjekk.yml) said about a save
//   history()  a page's saves, each with the page as it was saved (module E11)
// GitHub's REST API with fetch (its GraphQL API for the saves on main, one after another), and Web Crypto for the app's signature: no package. Tested in
// github.test.ts.
import { setAside } from './angre.ts';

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
const AGENT = 'filmlabung.no Klipperommet';   // GitHub turns away a request without one
const ask = (fetcher: Fetch, url: string, bearer: string, init: RequestInit = {}) => fetcher(url, { ...init, headers: {
  Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': AGENT, Authorization: `Bearer ${bearer}`,
} });
async function answered(answer: Response, what: string) {
  if (!answer.ok) throw new Error(`GitHub: ${what} (${answer.status})`);
  return answer.json();
}
const call = async (app: App, path: string, fetcher: Fetch, now: number, init?: RequestInit) => ask(fetcher, API + path, await token(app, fetcher, now), init);

// A file's version as git names it (its blob id, what `git hash-object` prints): the name GitHub gives it too (its "sha")
export async function versionOf(text: string) {
  const content = new TextEncoder().encode(text), head = new TextEncoder().encode(`blob ${content.length}\0`);
  const hash = await crypto.subtle.digest('SHA-1', new Uint8Array([...head, ...content]));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// A content file on main now (or at a commit): its text and its version; null if there is no such file (a page with no draft)
export async function read(app: App, file: string, fetcher: Fetch = fetch, now = Date.now(), ref = 'main') {
  const answer = await call(app, `/contents/${file}?ref=${ref}`, fetcher, now);
  if (answer.status === 404) return null;
  const { content, sha } = await answered(answer, `${file} could not be read`);
  return { text: new TextDecoder().decode(unbase64(content)), version: sha as string };
}

// Content files saved on main as one commit. Each change names a file and the version it must still be at ('': it must not be there),
// and what becomes of it: its new text, null to take it away, or nothing: only held to its version. If any has been saved since the
// draft began, nothing is saved ('utdatert'). Otherwise the commit, named the way the notice to post@ knows it (src/lib/varsel.ts) by
// the first file it changes and what made it (via), saying what was done ("Lagret", "Publisert") and signed with the editor's name;
// and each file written, with its new version. photos: new photos the save brings along, sent ahead (blob, below), or one to delete
// (sha: null), which can also be all there is to it. In git's own steps (a tree, a commit, main moved on to it), and as main only
// moves forward: if anything was saved on main in between, it starts again and looks at the versions anew. The nightly check
// (kursslutt.ts) saves the same way, with a name and words of its own (via, note).
export interface Change { file: string; version: string; text?: string | null }
export async function commit(app: App, { changes, photos = [], said, name, via = 'Klipperommet', note = `${said} av ${name} i Klipperommet.` }:
  { changes: Change[]; photos?: { file: string; sha: string | null }[]; said?: string; name: string; via?: string; note?: string },
  fetcher: Fetch = fetch, now = Date.now()): Promise<{ commit: string; versions: Record<string, string> } | 'utdatert'> {
  // What changes: a file written, or one that is there taken away (one that isn't there is only held to not being there)
  const made = changes.filter(c => typeof c.text === 'string' || (c.text === null && c.version));
  if (!made.length && !photos.length) throw new Error('A commit with nothing in it');
  const first = made[0], verb = first ? first.text === null ? 'Delete' : first.version ? 'Update' : 'Create' : photos[0].sha ? 'Create' : 'Delete';
  const message = `${verb} ${(first ?? photos[0]).file} (via ${via})\n\n${note}`;
  for (let tries = 0; tries < 3; tries++) {
    const { commit: head } = await answered(await call(app, '/branches/main', fetcher, now), 'main could not be read');
    const versions = await Promise.all(changes.map(c => read(app, c.file, fetcher, now, head.sha).then(f => f?.version ?? '')));
    if (changes.some((c, i) => versions[i] !== c.version)) return 'utdatert';
    const tree = await answered(await call(app, '/git/trees', fetcher, now, { method: 'POST', body: JSON.stringify({ base_tree: head.commit.tree.sha,
      tree: [...made.map(c => ({ path: c.file, mode: '100644', type: 'blob', ...(c.text === null ? { sha: null } : { content: c.text }) })),
        ...photos.map(p => ({ path: p.file, mode: '100644', type: 'blob', sha: p.sha }))] }) }), 'No tree');
    const next = await answered(await call(app, '/git/commits', fetcher, now, { method: 'POST', body: JSON.stringify({
      message, tree: tree.sha, parents: [head.sha], author: { name, email: AUTHOR } }) }), 'No commit');
    const moved = await call(app, '/git/refs/heads/main', fetcher, now, { method: 'PATCH', body: JSON.stringify({ sha: next.sha, force: false }) });
    if (moved.ok) {
      const written = made.filter((c): c is Change & { text: string } => typeof c.text === 'string');
      return { commit: next.sha, versions: Object.fromEntries(await Promise.all(written.map(async c => [c.file, await versionOf(c.text)]))) };
    }
    if (moved.status !== 422) throw new Error(`GitHub: main could not be moved on (${moved.status})`);   // 422: saved on main in between
  }
  throw new Error('GitHub: main kept moving');
}

// The files in a folder on main now, each name with git's id for its content (none if there is no such folder yet)
export async function contents(app: App, folder: string, fetcher: Fetch = fetch, now = Date.now()): Promise<Map<string, string>> {
  const answer = await call(app, `/contents/${folder}?ref=main`, fetcher, now);
  if (answer.status === 404) return new Map();
  const found = await answered(answer, `${folder} could not be read`);
  return new Map(Array.isArray(found) ? found.map((f: { name: string; sha: string }) => [f.name, f.sha]) : []);
}

// A photo's content handed to GitHub (base64, as the room sent it), for the save that comes right after to put on main in its own commit
// (commit, photos). Until then it is in no branch and on no page; GitHub clears away what no commit takes. Its id there.
export async function blob(app: App, content: string, fetcher: Fetch = fetch, now = Date.now()): Promise<string> {
  const { sha } = await answered(await call(app, '/git/blobs', fetcher, now, { method: 'POST', body: JSON.stringify({ content, encoding: 'base64' }) }), 'A photo could not be sent');
  return sha;
}

// Every content file on main now with its text: src/data/ and the folders in it (the drafts and the templates). One question to GitHub's
// GraphQL API. text: null where it can't be read as text.
const TEXTS = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) { object(expression: "main:src/data") { ... on Tree { entries { path object { ...text ... on Tree { entries { path object { ...text } } } } } } } }
}
fragment text on Blob { text isTruncated }`;
interface Entry { path: string; object: { text?: string | null; isTruncated?: boolean; entries?: Entry[] } | null }
export async function texts(app: App, fetcher: Fetch = fetch, now = Date.now()): Promise<{ file: string; text: string | null }[]> {
  const found = await graphql(app, TEXTS, {}, 'The content files', fetcher, now);
  const flat = (list: Entry[]): { file: string; text: string | null }[] => list.flatMap(({ path, object: o }) => o?.entries ? flat(o.entries) : { file: path, text: o?.isTruncated ? null : o?.text ?? null });
  return flat(found.entries);
}

// What has become of a save (the job "sjekk" in sjekk.yml checks it, and puts it live on main):
//   venter: not started yet; sjekkes: running; ferdig: passed, and live; stoppet: stopped, and not live: set aside (angre.ts), or
//   waiting for whoever looks after the code; erstattet: stepped aside for a newer save, whose run, not done yet, checks this one too
//   (sjekk.yml's concurrency)
// Its own run says so, unless it was stopped or stepped aside: then what came after it on main does. Set aside, it is stopped whatever
// came later; published with a later save, it is live; otherwise the newest run decides.
export type Checked = 'venter' | 'sjekkes' | 'ferdig' | 'stoppet' | 'erstattet';
export async function checked(app: App, commit: string, fetcher: Fetch = fetch, now = Date.now()): Promise<Checked> {
  const run = await ranOn(app, commit, fetcher, now);
  if (run !== 'stoppet' && run !== 'erstattet') return run;
  // Not known what came after: its own run is the answer
  const later = await after(app, commit, fetcher, now).catch(error => { console.error(`Klipperommet: ${error.message}`); return []; });
  if (later.some(c => setAside(c.message).includes(commit))) return 'stoppet';
  // Newest first: a save that went live took every one before it along. The undoing commits have no run
  const runs: Checked[] = [];
  for (const c of later.filter(c => !setAside(c.message).length).slice(0, 20)) {
    const r = await ranOn(app, c.oid, fetcher, now);
    if (r === 'ferdig') return 'ferdig';
    runs.push(r);
  }
  return run === 'stoppet' || runs[0] === 'stoppet' ? 'stoppet' : 'erstattet';
}
async function ranOn(app: App, commit: string, fetcher: Fetch, now: number): Promise<Checked> {
  const { check_runs: runs } = await answered(await call(app, `/commits/${commit}/check-runs?check_name=sjekk`, fetcher, now), 'The checks could not be read');
  const run = runs?.[0];
  if (!run) return 'venter';
  if (run.status !== 'completed') return 'sjekkes';
  return run.conclusion === 'success' ? 'ferdig' : run.conclusion === 'cancelled' ? 'erstattet' : 'stoppet';
}
// The commits on main after a commit, newest first; none if it isn't among the last hundred (then its own run is all that is known).
// Asked of GitHub's GraphQL API, which gives only what is asked for: its REST API hands some 5 kB with each.
const AFTER = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) { object(expression: "main") { ... on Commit { history(first: 100) { nodes { oid message } } } } }
}`;
async function after(app: App, commit: string, fetcher: Fetch, now: number): Promise<{ oid: string; message: string }[]> {
  const main = await graphql(app, AFTER, {}, 'The saves after it', fetcher, now), list = main.history.nodes as { oid: string; message: string }[];
  return list.slice(0, Math.max(0, list.findIndex(c => c.oid === commit)));
}
// A question to GitHub's GraphQL API about main. It answers one it can't answer with 200 all the same, and says why in "errors": only its
// kind goes in the log
async function graphql(app: App, query: string, variables: object, what: string, fetcher: Fetch, now: number) {
  const answer = await fetcher('https://api.github.com/graphql', { method: 'POST',
    headers: { 'User-Agent': AGENT, Authorization: `Bearer ${await token(app, fetcher, now)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { owner: REPO.owner, name: REPO.name, ...variables } }) });
  const { data, errors } = await answered(answer, `${what} could not be read`);
  const main = data?.repository?.object;
  if (errors?.length || !main) throw new Error(`GitHub: ${what} could not be read (${errors?.[0]?.type ?? 'no main'})`);
  return main;
}

// A page's saves (module E11): the commits on main that changed its content file, newest first, as git log lists them, from where an
// earlier list ended (after: GitHub's mark for it, a "cursor"), each with the file as it was saved there; and, if asked, those of its
// draft of its own (draft), newest first. One question to GitHub's GraphQL API, which hands a commit's file with it: its REST API takes
// one question per save, and Cloudflare's free plan allows 50 a request. text: null where the file isn't there (a draft taken away
// when it was published) or can't be read as text. GitHub's API version is not sent here: it is for its REST API only.
export interface Saved { commit: string; time: string; name: string; message: string; text: string | null }
const HISTORY = `query($owner: String!, $name: String!, $file: String!, $draft: String!, $first: Int!, $after: String, $drafts: Boolean!) {
  repository(owner: $owner, name: $name) {
    object(expression: "main") {
      ... on Commit {
        page: history(path: $file, first: $first, after: $after) { edges { cursor node { ...saved file(path: $file) { object { ...text } } } } }
        draft: history(path: $draft, first: $first) @include(if: $drafts) { nodes { ...saved file(path: $draft) { object { ...text } } } }
      }
    }
  }
}
fragment saved on Commit { oid committedDate message author { name } }
fragment text on Blob { text isTruncated }`;
interface Found { oid: string; committedDate: string; message: string; author: { name: string | null } | null; file: { object: { text?: string | null; isTruncated?: boolean } | null } | null }
const saved = (c: Found): Saved => ({ commit: c.oid, time: c.committedDate, name: c.author?.name ?? '', message: c.message,
  text: c.file?.object && !c.file.object.isTruncated && typeof c.file.object.text === 'string' ? c.file.object.text : null });
export async function history(app: App, { file, draft, first, after }: { file: string; draft?: string; first: number; after?: string },
  fetcher: Fetch = fetch, now = Date.now()): Promise<{ page: (Saved & { cursor: string })[]; draft: Saved[] }> {
  const main = await graphql(app, HISTORY, { file, draft: draft ?? file, first, after: after ?? null, drafts: !!draft }, 'The saves', fetcher, now);
  return { page: (main.page.edges as { cursor: string; node: Found }[]).map(e => ({ ...saved(e.node), cursor: e.cursor })),
    draft: ((main.draft?.nodes ?? []) as Found[]).map(saved) };
}
