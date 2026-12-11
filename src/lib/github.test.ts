// Run with: npm test
// Klipperommet's key (github.ts), against a stand-in for GitHub: how it signs in as the app, and what it reads, saves and asks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { createHash } from 'node:crypto';
import { read, commit, versionOf, contents, blob, texts, checked, history, type App, type Fetch } from './github.ts';
import { undoMessage } from './angre.ts';

// The private key in the file GitHub gives (RSA's own format, PKCS #1), as it is pasted into Cloudflare
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const NOW = Date.parse('2026-12-03T12:00:00Z');
const REPO = 'https://api.github.com/repos/FilmLab-Ung/filmlabung.no';

// GitHub, played by a list of answers to what is asked: [method and address, answer]. Each app its own Client ID, so the key the
// code keeps from one test is never used in another.
let apps = 0;
function github(answers: Record<string, (body: Record<string, unknown>) => Response>) {
  const app: App = { id: `Iv23li${++apps}`, key: privateKey }, asked: { what: string; auth: string; body: Record<string, unknown> }[] = [];
  const fetcher: Fetch = async (url, init = {}) => {
    const what = `${init.method ?? 'GET'} ${url}`, headers = init.headers as Record<string, string>;
    const body = init.body ? JSON.parse(String(init.body)) : {};
    asked.push({ what, auth: headers.Authorization, body });
    assert.ok(headers['User-Agent'], 'GitHub turns away a request without a User-Agent');
    const answer = answers[what] ?? SIGN_IN[what.replace(/installations\/\d+/, 'installations/7')];
    return answer ? answer(body) : new Response(null, { status: 404 });
  };
  return { app, asked, fetcher };
}
const SIGN_IN: Record<string, () => Response> = {
  [`GET ${REPO}/installation`]: () => Response.json({ id: 7 }),
  'POST https://api.github.com/app/installations/7/access_tokens': () => Response.json({ token: 'ghs_nokkel', expires_at: new Date(NOW + 3600_000).toISOString() }),
};
const base64 = (text: string) => Buffer.from(text).toString('base64').replace(/(.{60})/g, '$1\n');   // GitHub breaks its lines

test('signs in as the app with a token of its own, signed with its key, at most ten minutes long', async () => {
  const { app, asked, fetcher } = github({ [`GET ${REPO}/contents/src/data/kurs.json?ref=main`]: () => Response.json({ content: base64('{}'), sha: 'a'.repeat(40) }) });
  await read(app, 'src/data/kurs.json', fetcher, NOW);
  const jwt = asked[0].auth.replace('Bearer ', ''), [head, claims, signature] = jwt.split('.');
  const c = JSON.parse(Buffer.from(claims, 'base64url').toString());
  assert.deepEqual(JSON.parse(Buffer.from(head, 'base64url').toString()), { alg: 'RS256', typ: 'JWT' });
  assert.equal(c.iss, app.id);
  assert.ok(c.iat <= NOW / 1000 && c.exp - c.iat <= 600, 'ten minutes at most');
  assert.ok(createVerify('RSA-SHA256').update(`${head}.${claims}`).verify(publicKey, Buffer.from(signature, 'base64url')), "signed with the app's key");
  // The key to the repository: this repository only, with only what Klipperommet does
  assert.deepEqual(asked[1].body, { repositories: ['filmlabung.no'], permissions: { contents: 'write', checks: 'read' } });
  assert.equal(asked[2].auth, 'Bearer ghs_nokkel');
});

test("the key to the repository is kept while it lasts, and a new one is asked for before it ends", async () => {
  const { app, asked, fetcher } = github({ [`GET ${REPO}/contents/src/data/kurs.json?ref=main`]: () => Response.json({ content: base64('{}'), sha: 'a'.repeat(40) }) });
  await read(app, 'src/data/kurs.json', fetcher, NOW);
  await read(app, 'src/data/kurs.json', fetcher, NOW + 50 * 60_000);
  assert.equal(asked.filter(a => a.what.endsWith('/access_tokens')).length, 1, 'kept for 50 minutes');
  await read(app, 'src/data/kurs.json', fetcher, NOW + 56 * 60_000);
  assert.equal(asked.filter(a => a.what.endsWith('/access_tokens')).length, 2, 'a new one five minutes before the hour');
});

test('reads a content file as saved on main, letters and all, with its version', async () => {
  const text = '{\n  "name": "Vinterkurs på Kulturkammeret – æøå 🎬"\n}\n';
  const { app, fetcher } = github({ [`GET ${REPO}/contents/src/data/kurs.json?ref=main`]: () => Response.json({ content: base64(text), sha: 'b'.repeat(40) }) });
  assert.deepEqual(await read(app, 'src/data/kurs.json', fetcher, NOW), { text, version: 'b'.repeat(40) });
});

test('a file that is not there is read as none', async () => {
  const { app, fetcher } = github({});
  assert.equal(await read(app, 'src/data/utkast/kurs.json', fetcher, NOW), null);
});

test("a file's version is git's own name for its content", async () => {
  for (const text of ['{}\n', '{\n  "name": "Vinterkurs – æøå 🎬"\n}\n']) {
    assert.equal(await versionOf(text), createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0`).update(text).digest('hex'));
  }
});

// GitHub's side of a commit, played: main at HEAD, with the files there (by name: their versions), and main moved on as asked, or
// refused as many times as said (someone saved on main in between, each time with these files instead)
const HEAD = 'a'.repeat(40), TREE = 't'.repeat(40), MADE = 'm'.repeat(40), V = (c: string) => c.repeat(40);
function main(files: Record<string, string>, { moves = [] as Record<string, string>[], refuse = 0 } = {}) {
  let there = files;
  const contents = (url: string) => {
    const [, file, ref] = url.match(/\/contents\/(.+)\?ref=(\w+)$/)!;
    assert.equal(ref, HEAD, 'the versions are read at the commit the new one goes on');
    return Object.hasOwn(there, file) ? Response.json({ content: base64('{}'), sha: there[file] }) : new Response(null, { status: 404 });
  };
  const gh = github({
    [`GET ${REPO}/branches/main`]: () => Response.json({ commit: { sha: HEAD, commit: { tree: { sha: TREE } } } }),
    [`POST ${REPO}/git/trees`]: () => Response.json({ sha: 'n'.repeat(40) }),
    [`POST ${REPO}/git/commits`]: () => Response.json({ sha: MADE }),
    [`PATCH ${REPO}/git/refs/heads/main`]: () => {
      if (refuse-- > 0) { there = moves.shift() ?? there; return Response.json({ message: 'Update is not a fast forward' }, { status: 422 }); }
      return Response.json({ object: { sha: MADE } });
    },
  });
  // A file asked for at a commit: as main has it now
  const fetcher: Fetch = async (url, init) => /\/contents\/.+\?ref=/.test(url) ? (await gh.fetcher(url, init), contents(url)) : gh.fetcher(url, init);
  const sent = (what: string) => gh.asked.filter(a => a.what === what).map(a => a.body);
  return { ...gh, fetcher, sent };
}

test('saves content files on main as one commit, only if each is still at its version: the page written and its draft taken away', async () => {
  const text = '{\n  "name": "Sommerkurs – æøå"\n}\n';
  const gh = main({ 'src/data/kurs.json': V('b'), 'src/data/utkast/kurs.json': V('e') });
  const saved = await commit(gh.app, { changes: [{ file: 'src/data/kurs.json', version: V('b'), text }, { file: 'src/data/utkast/kurs.json', version: V('e'), text: null }],
    said: 'Publisert', name: 'Bilge' }, gh.fetcher, NOW);
  assert.deepEqual(saved, { commit: MADE, versions: { 'src/data/kurs.json': await versionOf(text) } });
  assert.deepEqual(gh.sent(`POST ${REPO}/git/trees`), [{ base_tree: TREE, tree: [
    { path: 'src/data/kurs.json', mode: '100644', type: 'blob', content: text },
    { path: 'src/data/utkast/kurs.json', mode: '100644', type: 'blob', sha: null },
  ] }]);
  const [made] = gh.sent(`POST ${REPO}/git/commits`);
  assert.equal(made.message, 'Update src/data/kurs.json (via Klipperommet)\n\nPublisert av Bilge i Klipperommet.');
  assert.deepEqual([made.tree, made.parents, made.author], ['n'.repeat(40), [HEAD], { name: 'Bilge', email: 'klipperommet@nettside.filmlabung.no' }]);
  assert.deepEqual(gh.sent(`PATCH ${REPO}/git/refs/heads/main`), [{ sha: MADE, force: false }], 'main only moves forward');
});

test('a new draft: the page only held to its version, the draft made where there was none, and a draft that is not there not taken away', async () => {
  const gh = main({ 'src/data/kurs.json': V('b') });
  const saved = await commit(gh.app, { changes: [{ file: 'src/data/kurs.json', version: V('b') }, { file: 'src/data/utkast/kurs.json', version: '', text: '{}\n' }],
    said: 'Lagret som utkast', name: 'Bilge' }, gh.fetcher, NOW);
  assert.deepEqual(saved, { commit: MADE, versions: { 'src/data/utkast/kurs.json': await versionOf('{}\n') } });
  assert.deepEqual(gh.sent(`POST ${REPO}/git/trees`)[0].tree, [{ path: 'src/data/utkast/kurs.json', mode: '100644', type: 'blob', content: '{}\n' }]);
  assert.match(String(gh.sent(`POST ${REPO}/git/commits`)[0].message), /^Create src\/data\/utkast\/kurs\.json \(via Klipperommet\)\n\nLagret som utkast av Bilge i Klipperommet\.$/);
  const plain = main({ 'src/data/kurs.json': V('b') });
  await commit(plain.app, { changes: [{ file: 'src/data/kurs.json', version: V('b'), text: '{}\n' }, { file: 'src/data/utkast/kurs.json', version: '', text: null }],
    said: 'Lagret', name: 'Bilge' }, plain.fetcher, NOW);
  assert.deepEqual(plain.sent(`POST ${REPO}/git/trees`)[0].tree, [{ path: 'src/data/kurs.json', mode: '100644', type: 'blob', content: '{}\n' }]);
});

test('saved elsewhere since: any file not at its version, or there when it should not be, and nothing is saved', async () => {
  for (const [files, changes] of [
    [{ 'src/data/kurs.json': V('c') }, [{ file: 'src/data/kurs.json', version: V('b'), text: '{}\n' }]],
    [{ 'src/data/kurs.json': V('b'), 'src/data/utkast/kurs.json': V('f') }, [{ file: 'src/data/kurs.json', version: V('b'), text: '{}\n' }, { file: 'src/data/utkast/kurs.json', version: '', text: null }]],
    [{ 'src/data/kurs.json': V('b'), 'src/data/utkast/kurs.json': V('f') }, [{ file: 'src/data/kurs.json', version: V('b') }, { file: 'src/data/utkast/kurs.json', version: V('e'), text: '{}\n' }]],
    [{ 'src/data/kurs.json': V('b') }, [{ file: 'src/data/kurs.json', version: V('b') }, { file: 'src/data/utkast/kurs.json', version: V('e'), text: '{}\n' }]],
  ] as const) {
    const gh = main(files);
    assert.equal(await commit(gh.app, { changes: [...changes], said: 'Lagret', name: 'Bilge' }, gh.fetcher, NOW), 'utdatert', JSON.stringify(changes));
    assert.deepEqual(gh.sent(`POST ${REPO}/git/trees`), [], 'nothing made');
  }
});

test('main moved on in between: it starts again, and looks at the versions anew', async () => {
  const changes = [{ file: 'src/data/kurs.json', version: V('b'), text: '{}\n' }];
  const other = main({ 'src/data/kurs.json': V('b') }, { refuse: 1, moves: [{ 'src/data/kurs.json': V('b'), 'src/data/om-oss.json': V('o') }] });
  assert.equal((await commit(other.app, { changes, said: 'Lagret', name: 'Bilge' }, other.fetcher, NOW) as { commit: string }).commit, MADE, 'another file saved: saved all the same');
  assert.equal(other.sent(`PATCH ${REPO}/git/refs/heads/main`).length, 2);
  const same = main({ 'src/data/kurs.json': V('b') }, { refuse: 1, moves: [{ 'src/data/kurs.json': V('c') }] });
  assert.equal(await commit(same.app, { changes, said: 'Lagret', name: 'Bilge' }, same.fetcher, NOW), 'utdatert', 'the same file saved: refused');
  const busy = main({ 'src/data/kurs.json': V('b') }, { refuse: 5 });
  await assert.rejects(commit(busy.app, { changes, said: 'Lagret', name: 'Bilge' }, busy.fetcher, NOW), /kept moving/);
});

test('anything else GitHub refuses is said, never taken for a save', async () => {
  const changes = [{ file: 'src/data/kurs.json', version: V('b'), text: '{}\n' }];
  const down = main({ 'src/data/kurs.json': V('b') });
  const refused: Fetch = (url, init) => url.endsWith('/git/refs/heads/main') ? Promise.resolve(new Response(null, { status: 500 })) : down.fetcher(url, init);
  await assert.rejects(commit(down.app, { changes, said: 'Lagret', name: 'Bilge' }, refused, NOW), /main could not be moved on \(500\)/);
  const noTree: Fetch = (url, init) => url.endsWith('/git/trees') ? Promise.resolve(new Response(null, { status: 422 })) : down.fetcher(url, init);
  await assert.rejects(commit(down.app, { changes, said: 'Lagret', name: 'Bilge' }, noTree, NOW), /No tree \(422\)/);
  await assert.rejects(commit(down.app, { changes: [{ file: 'src/data/kurs.json', version: V('b') }], said: 'Lagret', name: 'Bilge' }, down.fetcher, NOW), /nothing in it/);
  const notInstalled = github({ [`GET ${REPO}/installation`]: () => new Response(null, { status: 404 }) });
  await assert.rejects(read(notInstalled.app, 'src/data/kurs.json', notInstalled.fetcher, NOW), /not installed/);
  await assert.rejects(read({ id: 'x' }, 'src/data/kurs.json', notInstalled.fetcher, NOW), /no GitHub App/);
});

test("a folder's files on main, each with its id; none when it isn't there yet", async () => {
  const { app, fetcher } = github({ [`GET ${REPO}/contents/src/assets/kursside?ref=main`]: () => Response.json([{ name: 'jente_kamera.jpg', sha: V('a'), type: 'file' }, { name: 'eldre', sha: V('b'), type: 'dir' }]) });
  assert.deepEqual([...await contents(app, 'src/assets/kursside', fetcher, NOW)], [['jente_kamera.jpg', V('a')], ['eldre', V('b')]]);
  assert.deepEqual([...await contents(app, 'src/assets/ny', fetcher, NOW)], []);
});

test("a photo's content is handed to GitHub, on no page yet; the save then puts it on main in its own commit, with the text", async () => {
  const gh = github({ [`POST ${REPO}/git/blobs`]: () => Response.json({ sha: V('e') }) });
  assert.equal(await blob(gh.app, '/9j/AAAA', gh.fetcher, NOW), V('e'));
  assert.deepEqual(gh.asked.at(-1)!.body, { content: '/9j/AAAA', encoding: 'base64' });
  const down = github({ [`POST ${REPO}/git/blobs`]: () => new Response(null, { status: 500 }) });
  await assert.rejects(blob(down.app, '/9j/AAAA', down.fetcher, NOW), /could not be sent \(500\)/);
  const save = main({ 'src/data/kurs.json': V('b') });
  await commit(save.app, { changes: [{ file: 'src/data/kurs.json', version: V('b'), text: '{}\n' }], photos: [{ file: 'src/assets/kursside/premiere-0a1b2c.jpg', sha: V('e') }], said: 'Lagret', name: 'Bilge' }, save.fetcher, NOW);
  assert.deepEqual(save.sent(`POST ${REPO}/git/trees`)[0].tree, [{ path: 'src/data/kurs.json', mode: '100644', type: 'blob', content: '{}\n' },
    { path: 'src/assets/kursside/premiere-0a1b2c.jpg', mode: '100644', type: 'blob', sha: V('e') }]);
  assert.equal(save.sent(`POST ${REPO}/git/commits`).length, 1);
});

const GRAPHQL = 'POST https://api.github.com/graphql';
test("every content file on main with its text, the drafts and the templates in their folders too; one that can't be read as none", async () => {
  const file = (path: string, text: string | null, isTruncated = false) => ({ path, object: { text, isTruncated } });
  const gh = github({ [GRAPHQL]: () => Response.json({ data: { repository: { object: { entries: [file('src/data/om-oss.json', '{}'), file('src/data/stor.json', '{', true),
    { path: 'src/data/utkast', object: { entries: [file('src/data/utkast/kurs.json', '{ }')] } }] } } } }) });
  assert.deepEqual(await texts(gh.app, gh.fetcher, NOW), [{ file: 'src/data/om-oss.json', text: '{}' }, { file: 'src/data/stor.json', text: null }, { file: 'src/data/utkast/kurs.json', text: '{ }' }]);
});
test('a photo deleted: a commit of its own, named as the notice knows it', async () => {
  const gh = main({});
  await commit(gh.app, { changes: [], photos: [{ file: 'src/assets/team/kari-0a1b2c.jpg', sha: null }], said: 'Slettet', name: 'Bilge' }, gh.fetcher, NOW);
  assert.deepEqual(gh.sent(`POST ${REPO}/git/trees`)[0].tree, [{ path: 'src/assets/team/kari-0a1b2c.jpg', mode: '100644', type: 'blob', sha: null }]);
  assert.equal(gh.sent(`POST ${REPO}/git/commits`)[0].message, 'Delete src/assets/team/kari-0a1b2c.jpg (via Klipperommet)\n\nSlettet av Bilge i Klipperommet.');
});
test('what the checks said about a save', async () => {
  const states: [object | undefined, string][] = [
    [undefined, 'venter'], [{ status: 'queued' }, 'sjekkes'], [{ status: 'in_progress' }, 'sjekkes'],
    [{ status: 'completed', conclusion: 'success' }, 'ferdig'], [{ status: 'completed', conclusion: 'failure' }, 'stoppet'],
    [{ status: 'completed', conclusion: 'timed_out' }, 'stoppet'], [{ status: 'completed', conclusion: 'cancelled' }, 'erstattet'],
  ];
  for (const [run, said] of states) {
    const { app, fetcher } = github({ [`GET ${REPO}/commits/${'d'.repeat(40)}/check-runs?check_name=sjekk`]: () => Response.json({ check_runs: run ? [run] : [] }) });
    assert.equal(await checked(app, 'd'.repeat(40), fetcher, NOW), said, JSON.stringify(run));
  }
});

// Stopped, or stepped aside for a newer save: what came after it on main tells. main: the commits, newest first, each with how its run
// went (none: an undoing, or not started yet); the save asked about is 'd'
test('a save that was stopped, or stepped aside: what became of it, by what came after', async () => {
  const D = 'd'.repeat(40), ran = { ferdig: ['completed', 'success'], stoppet: ['completed', 'failure'], erstattet: ['completed', 'cancelled'], sjekkes: ['in_progress', null] } as const;
  const undo = (...of: string[]) => undoMessage('a'.repeat(40), of.map(c => ({ sha: c.repeat(40), subject: 'Update it', name: 'Bilge' })));
  type On = [string, keyof typeof ran | undefined, string?][];
  const became = async (...main: On) => {
    const { app, fetcher, asked } = github({
      [GRAPHQL]: () => Response.json({ data: { repository: { object: { history: { nodes: main.map(([c, , message = 'Update it (via Klipperommet)']) => ({ oid: c.repeat(40), message })) } } } } }),
      ...Object.fromEntries(main.map(([c, how]) => [`GET ${REPO}/commits/${c.repeat(40)}/check-runs?check_name=sjekk`,
        () => Response.json({ check_runs: how ? [{ status: ran[how][0], conclusion: ran[how][1] }] : [] })])) });
    return { said: await checked(app, D, fetcher, NOW), asked: asked.length };
  };
  const said = async (...main: On) => (await became(...main)).said;
  assert.equal(await said(['d', 'stoppet'], ['a', 'ferdig']), 'stoppet', 'the newest: stopped');
  assert.equal(await said(['u', undefined, undo('d')], ['d', 'stoppet']), 'stoppet', 'set aside');
  assert.equal(await said(['e', 'ferdig'], ['u', undefined, undo('d')], ['d', 'stoppet']), 'stoppet', 'set aside: a later save that went live went without it');
  assert.equal(await said(['e', 'sjekkes'], ['d', 'erstattet']), 'erstattet', 'stepped aside: the newer one is being checked');
  assert.equal(await said(['e', undefined], ['d', 'erstattet']), 'erstattet', 'or waits to be');
  assert.equal(await said(['e', 'ferdig'], ['d', 'erstattet']), 'ferdig', 'live, with the newer one');
  assert.equal(await said(['e', 'stoppet'], ['d', 'erstattet']), 'stoppet', 'stopped, with the newer one: both are told, before it is set aside');
  assert.equal(await said(['u', undefined, undo('e', 'd')], ['e', 'stoppet'], ['d', 'erstattet']), 'stoppet', 'and after');
  assert.equal(await said(['f', 'sjekkes'], ['e', 'ferdig'], ['d', 'stoppet']), 'ferdig', 'the upload failed, and a later save took it along');
  assert.equal(await said(['e', 'sjekkes'], ['d', 'stoppet']), 'stoppet');
  assert.equal((await became(['d', 'ferdig'])).asked, 3, 'live: nothing more is asked');
  // GitHub doesn't say what came after, or it is too long ago (not among the last hundred): its own run is the answer
  for (const answer of [{ errors: [{ type: 'FORBIDDEN' }] }, { data: { repository: { object: { history: { nodes: [{ oid: 'e'.repeat(40), message: 'Update it' }] } } } } }]) {
    const lost = github({ [GRAPHQL]: () => Response.json(answer),
      [`GET ${REPO}/commits/${D}/check-runs?check_name=sjekk`]: () => Response.json({ check_runs: [{ status: 'completed', conclusion: 'failure' }] }) });
    assert.equal(await checked(lost.app, D, lost.fetcher, NOW), 'stoppet');
  }
});

// A page's saves (module E11), from GitHub's GraphQL API: one question for the page's and its draft's, each save with its file
const node = (oid: string, time: string, message: string, file: object | null) => ({ oid: oid.repeat(40), committedDate: time, message, author: { name: 'Bilge' }, file });
test("a page's saves, newest first, each with the file as it was saved there, and its draft's, in one question", async () => {
  const page = '{\n  "name": "Sommerkurs – æøå 🎬"\n}\n';
  const answer = { data: { repository: { object: {
    page: { edges: [
      { cursor: 'c1', node: node('a', '2026-12-05T16:16:00Z', 'Update src/data/kurs.json (via Klipperommet)\n\nLagret av Bilge i Klipperommet.', { object: { text: page, isTruncated: false } }) },
      { cursor: 'c2', node: { ...node('b', '2026-12-02T09:10:00Z', 'Update src/data/kurs.json (via Pages CMS)', { object: { text: '{', isTruncated: true } }), author: null } },
    ] },
    draft: { nodes: [node('c', '2026-12-06T10:00:00Z', 'Create src/data/utkast/kurs.json (via Klipperommet)', { object: { text: '{}', isTruncated: false } }),
      node('d', '2026-12-04T10:00:00Z', 'Update src/data/kurs.json (via Klipperommet)', null)] },
  } } } };
  const { app, asked, fetcher } = github({ [GRAPHQL]: () => Response.json(answer) });
  const headers: Record<string, string>[] = [];
  const found = await history(app, { file: 'src/data/kurs.json', draft: 'src/data/utkast/kurs.json', first: 21 }, (url, init) => {
    if (url.endsWith('/graphql')) headers.push(init!.headers as Record<string, string>);
    return fetcher(url, init);
  }, NOW);
  assert.deepEqual(found, {
    page: [
      { commit: 'a'.repeat(40), time: '2026-12-05T16:16:00Z', name: 'Bilge', message: 'Update src/data/kurs.json (via Klipperommet)\n\nLagret av Bilge i Klipperommet.', text: page, cursor: 'c1' },
      { commit: 'b'.repeat(40), time: '2026-12-02T09:10:00Z', name: '', message: 'Update src/data/kurs.json (via Pages CMS)', text: null, cursor: 'c2' },
    ],
    draft: [
      { commit: 'c'.repeat(40), time: '2026-12-06T10:00:00Z', name: 'Bilge', message: 'Create src/data/utkast/kurs.json (via Klipperommet)', text: '{}' },
      { commit: 'd'.repeat(40), time: '2026-12-04T10:00:00Z', name: 'Bilge', message: 'Update src/data/kurs.json (via Klipperommet)', text: null },
    ],
  });
  const [sent] = asked.filter(a => a.what === GRAPHQL);
  assert.equal(sent.auth, 'Bearer ghs_nokkel', "with the app's key to the repository");
  assert.equal(headers[0]['X-GitHub-Api-Version'], undefined, "the REST API's version is not sent");
  assert.deepEqual(sent.body.variables, { owner: 'FilmLab-Ung', name: 'filmlabung.no', file: 'src/data/kurs.json', draft: 'src/data/utkast/kurs.json', first: 21, after: null, drafts: true });
  assert.match(String(sent.body.query), /page: history\(path: \$file, first: \$first, after: \$after\)/);
});

test("an older list of a page's saves: from where the one before ended, without the draft's", async () => {
  const { app, asked, fetcher } = github({ [GRAPHQL]: () => Response.json({ data: { repository: { object: { page: { edges: [] } } } } }) });
  assert.deepEqual(await history(app, { file: 'src/data/kurs.json', first: 21, after: 'a1b2 20' }, fetcher, NOW), { page: [], draft: [] });
  assert.deepEqual(asked.at(-1)!.body.variables, { owner: 'FilmLab-Ung', name: 'filmlabung.no', file: 'src/data/kurs.json', draft: 'src/data/kurs.json', first: 21, after: 'a1b2 20', drafts: false });
});

test("what GitHub's GraphQL API can't answer is said, though it answers 200", async () => {
  const wrong = github({ [GRAPHQL]: () => Response.json({ data: null, errors: [{ type: 'NOT_FOUND', message: "Could not resolve to a Repository with the name 'x'." }] }) });
  await assert.rejects(history(wrong.app, { file: 'src/data/kurs.json', first: 21 }, wrong.fetcher, NOW), /saves could not be read \(NOT_FOUND\)/);
  const down = github({ [GRAPHQL]: () => new Response(null, { status: 502 }) });
  await assert.rejects(history(down.app, { file: 'src/data/kurs.json', first: 21 }, down.fetcher, NOW), /saves could not be read \(502\)/);
});
