// A photo uploaded in Klipperommet's room (module E6; README, "Photos in the room"). Guarded as Lagre is (lagre.ts): reached only
// through the door (worker/index.ts), taken only from the room's own page (its Origin) and as JSON, so no page on another site can
// send one, and who uploads is read from Access's token again, for the name the upload is signed with. What an upload must pass
// before it goes to GitHub, and the answers: src/lib/opplasting.ts. Switched on with "on" only: the copy on the Mac uploads nothing.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import config from '../../../.pages.yml';
import { who } from '../../lib/tilgang';
import { lastOpp, MOST } from '../../lib/opplasting';
import { names, upload } from '../../lib/github';

export const prerender = false;

const answer = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request, url }) => {
  if (env.KLIPPEROMMET !== 'on') return answer(403, { melding: 'Dette er en prøve på denne maskinen: herfra lastes ingenting opp.' });
  if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return answer(403, { melding: 'Opplasting virker bare i Klipperommet.' });
  }
  if (Number(request.headers.get('Content-Length')) > MOST + 1000) return answer(413, { melding: 'Bildet er for stort til å lastes opp.' });
  const name = await who(request.headers.get('Cf-Access-Jwt-Assertion'), { team: env.ACCESS_TEAM, aud: env.ACCESS_AUD, editors: env.REDAKTORER });
  if (!name) return answer(403, { melding: 'Du er ikke logget inn lenger. Last inn siden på nytt; utkastet ditt er husket.' });
  const app = { id: env.GITHUB_APP, key: env.GITHUB_NOKKEL };
  try {
    const { status, body } = await lastOpp(await request.json().catch(() => null), config, {
      names: folder => names(app, folder),
      upload: (file, content) => upload(app, { file, content, name }),
    });
    return answer(status, body);
  } catch (error) {
    console.error(`Klipperommet: an upload failed. ${(error as Error).message}`);   // no names or content
    return answer(502, { melding: 'GitHub svarte ikke som det skulle, så bildet ble ikke lastet opp. Prøv igjen om litt.' });
  }
};
