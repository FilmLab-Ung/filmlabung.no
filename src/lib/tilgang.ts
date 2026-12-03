// Klipperommet's door (README, "Klipperommet"): who may come in. Cloudflare Access stands in front of /klipperommet and lets through
// only the addresses on its list, after a code sent to that address by e-mail. Each request it lets through carries its token, signed
// by Access (the Cf-Access-Jwt-Assertion header). The server code checks that token as well (worker/index.ts), so a mistake in
// Cloudflare's settings can't open the door: signed with one of our team's keys, made by our team for our application (its AUD tag),
// in date, and for an address on our own list of editors, which also gives the name a save is signed with ("Lagret av Bilge").
// Done with the browser's own cryptography (Web Crypto), no package. Tested in tilgang.test.ts.

// The door's settings, from Cloudflare (README, "Klipperommet")
export interface Door {
  team?: string;      // ACCESS_TEAM: the team's name at Access, as in "<team>.cloudflareaccess.com"
  aud?: string;       // ACCESS_AUD: the application's AUD tag
  editors?: string;   // REDAKTORER, a secret: who may edit, written as e-mail programs write it: "Bilge <bilge@…>, Christopher <…>"
}
type Fetch = (url: string) => Promise<Response>;

// The editors: address (in small letters) → name
export const editors = (list = '') =>
  new Map([...list.matchAll(/([^,<>]+?)\s*<([^<>\s@]+@[^<>\s]+)>/g)].map(m => [m[2].toLowerCase(), m[1].trim()]));

// Access's public keys for our team, by their id ("kid"), kept for an hour. Access changes its keys every six weeks or so: a token
// signed with a key we don't have yet fetches them again, at most once a minute, so nobody can make us fetch them at every request.
let cached: { team: string; keys: Map<string, CryptoKey>; fetched: number } | null = null;
async function keys(team: string, fetcher: Fetch, now: number, again = false) {
  if (cached?.team === team && now - cached.fetched < (again ? 60_000 : 3600_000)) return cached.keys;
  const answer = await fetcher(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
  if (!answer.ok) throw new Error(`Access's keys could not be fetched (${answer.status})`);
  const found = new Map<string, CryptoKey>();
  for (const k of ((await answer.json()) as { keys?: (JsonWebKey & { kid?: string })[] }).keys ?? []) {
    if (k.kty === 'RSA' && k.kid && k.n && k.e) found.set(k.kid, await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e }, RSA, false, ['verify']));
  }
  cached = { team, keys: found, fetched: now };
  return found;
}
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

// A token's parts are base64url ("-" and "_", no padding)
const bytes = (part: string) => Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const read = (part: string) => JSON.parse(new TextDecoder().decode(bytes(part)));

// The name of the editor whose token this is, or null: no token, a token that isn't Access's for us, or an address not on our list.
// Without all three settings nobody comes in.
export async function who(token: string | null, door: Door, now = Date.now(), fetcher: Fetch = fetch): Promise<string | null> {
  const list = editors(door.editors), { team, aud } = door;
  if (!token || !team || !/^[a-z0-9-]+$/.test(team) || !aud || !list.size) return null;
  const [head, claims, signature, ...more] = token.split('.');
  if (!signature || more.length) return null;
  try {
    const h = read(head), c = read(claims);
    if (h.alg !== 'RS256' || typeof h.kid !== 'string') return null;   // only Access's own kind of signature: never "none"
    const key = (await keys(team, fetcher, now)).get(h.kid) ?? (await keys(team, fetcher, now, true)).get(h.kid);
    if (!key || !await crypto.subtle.verify(RSA, key, bytes(signature), new TextEncoder().encode(`${head}.${claims}`))) return null;
    const seconds = now / 1000, auds = Array.isArray(c.aud) ? c.aud : [c.aud];
    if (c.iss !== `https://${team}.cloudflareaccess.com` || !auds.includes(aud)) return null;
    if (!(typeof c.exp === 'number' && c.exp > seconds) || (typeof c.nbf === 'number' && c.nbf > seconds + 60)) return null;
    return typeof c.email === 'string' ? list.get(c.email.toLowerCase()) ?? null : null;
  } catch {
    return null;   // not a token at all, or Access's keys out of reach: the door stays shut
  }
}
