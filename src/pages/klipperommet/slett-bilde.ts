// "Slett bildet" in Klipperommet's list of photos (README, "Photos in the room"): a photo no page uses, taken off main, and so off the site
// with the update after it. Guarded as Lagre is (lagre.ts beside it). Its rules: src/lib/opplasting.ts. Switched on with "on" only: the
// copy on the Mac deletes nothing.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import config from '../../../.pages.yml';
import { who } from '../../lib/tilgang';
import { slett } from '../../lib/opplasting';
import { commit, contents, texts } from '../../lib/github';

export const prerender = false;

const answer = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request, url }) => {
  if (env.KLIPPEROMMET !== 'on') return answer(403, { melding: 'Dette er en prøve på denne maskinen: herfra slettes ingenting.' });
  if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return answer(403, { melding: 'Bilder kan bare slettes i Klipperommet.' });
  }
  if (Number(request.headers.get('Content-Length')) > 1000) return answer(413, { melding: 'Bildet ble ikke slettet. Prøv igjen.' });
  const name = await who(request.headers.get('Cf-Access-Jwt-Assertion'), { team: env.ACCESS_TEAM, aud: env.ACCESS_AUD, editors: env.REDAKTORER });
  if (!name) return answer(403, { melding: 'Du er ikke logget inn lenger. Last inn siden på nytt; utkastet ditt er husket.' });
  const app = { id: env.GITHUB_APP, key: env.GITHUB_NOKKEL };
  try {
    const { status, body } = await slett(await request.json().catch(() => null), config, {
      texts: () => texts(app),
      contents: folder => contents(app, folder),
      remove: file => commit(app, { changes: [], photos: [{ file, sha: null }], said: 'Slettet', name }),
    });
    return answer(status, body);
  } catch (error) {
    console.error(`Klipperommet: a photo could not be deleted. ${(error as Error).message}`);   // no names or content
    return answer(502, { melding: 'GitHub svarte ikke som det skulle, så bildet ble ikke slettet. Prøv igjen om litt.' });
  }
};
