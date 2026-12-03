// The status line after Lagre (README, "Klipperommet"): what the automatic checks have said about a save so far, asked by the room
// every few seconds until they are done. ?lagring=<the save's commit>. Answers { sjekk: 'venter' | 'sjekkes' | 'ferdig' | 'stoppet' |
// 'erstattet' } (src/lib/github.ts, checked()). Reached only through the door (worker/index.ts).
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { checked } from '../../lib/github';

export const prerender = false;

const answer = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export const GET: APIRoute = async ({ url }) => {
  const commit = url.searchParams.get('lagring') ?? '';
  if (!/^[0-9a-f]{40}$/.test(commit)) return answer(400, {});
  if (env.KLIPPEROMMET !== 'on') return answer(403, {});
  try {
    return answer(200, { sjekk: await checked({ id: env.GITHUB_APP, key: env.GITHUB_NOKKEL }, commit) });
  } catch (error) {
    console.error(`Klipperommet: the checks could not be read. ${(error as Error).message}`);
    return answer(502, {});
  }
};
