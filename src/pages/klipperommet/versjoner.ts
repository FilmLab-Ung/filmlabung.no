// Tidligere versjoner (module E11; README, "Earlier versions"): a page's saves for the room's list, asked when she opens it, and for each
// older list. ?side=<the room's name for the page>, and for an older list &etter=<where the one before ended>. Answers the list
// (src/lib/versjoner.ts, versions()), or { melding } in her words. Reached only through the door (worker/index.ts). Read from GitHub
// with Klipperommet's key, so only while the switch is "on": the copy on the Mac has no key.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { SIDES } from '../../lib/lagring';
import { history } from '../../lib/github';
import { versions, MANY } from '../../lib/versjoner';

export const prerender = false;

const answer = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export const GET: APIRoute = async ({ url }) => {
  const side = url.searchParams.get('side') ?? '', after = url.searchParams.get('etter') ?? undefined;
  if (!Object.hasOwn(SIDES, side) || (after !== undefined && !/^[\w+/= -]{1,200}$/.test(after))) return answer(400, {});
  if (env.KLIPPEROMMET !== 'on') return answer(403, { melding: 'Dette er en prøve på denne maskinen: tidligere versjoner hentes bare på filmlabung.no.' });
  const page = SIDES[side as keyof typeof SIDES];
  try {
    // The draft's saves come with the first list only: they are all from after the page was last published
    const found = await history({ id: env.GITHUB_APP, key: env.GITHUB_NOKKEL }, { file: page.file, draft: after ? undefined : page.draft, first: MANY + 1, after });
    return answer(200, versions(found));
  } catch (error) {
    console.error(`Klipperommet: the earlier versions could not be read. ${(error as Error).message}`);   // no names or content
    return answer(502, { melding: 'GitHub svarte ikke som det skulle, så de tidligere versjonene kom ikke. Prøv igjen om litt.' });
  }
};
