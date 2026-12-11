// Lagre and Publiser: a save from Klipperommet's room (README, "Klipperommet"). Reached only through the door (worker/index.ts), and
// taken only from the room's own page (its Origin) and as JSON, so no page on another site can send one. Who saves is read from
// Access's token again, for the name the save is signed with. What a save must pass before it goes to GitHub, where it goes (the page,
// or its draft), and the answers: src/lib/lagring.ts. New photos it brings along: src/lib/opplasting.ts. Switched on with "on" only: the copy on the Mac ("local") saves nothing.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import config from '../../../.pages.yml';
import kurssiden from '../../data/kurssiden.json';
import { who } from '../../lib/tilgang';
import { lagre } from '../../lib/lagring';
import { brought } from '../../lib/opplasting';
import { commit, contents, read } from '../../lib/github';

export const prerender = false;

const answer = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request, url }) => {
  if (env.KLIPPEROMMET !== 'on') return answer(403, { melding: 'Dette er en prøve på denne maskinen: herfra lagres ingenting.' });
  if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return answer(403, { melding: 'Lagre virker bare i Klipperommet.' });
  }
  if (Number(request.headers.get('Content-Length')) > 250_000) return answer(413, { melding: 'Siden er for stor til å lagres.' });
  const name = await who(request.headers.get('Cf-Access-Jwt-Assertion'), { team: env.ACCESS_TEAM, aud: env.ACCESS_AUD, editors: env.REDAKTORER });
  if (!name) return answer(403, { melding: 'Du er ikke logget inn lenger. Last inn siden på nytt; utkastet ditt er husket.' });
  const app = { id: env.GITHUB_APP, key: env.GITHUB_NOKKEL };
  try {
    const sent = await request.json().catch(() => null), photos = await brought(sent, config, folder => contents(app, folder));
    if ('status' in photos) return answer(photos.status, photos.body);
    const { status, body } = await lagre(sent, config, kurssiden.show, {
      commit: (changes, said) => commit(app, { changes, ...photos, said, name }),
      read: file => read(app, file),
    }, { name, at: new Date().toISOString() });
    return answer(status, body);
  } catch (error) {
    console.error(`Klipperommet: a save failed. ${(error as Error).message}`);   // no names or content
    return answer(502, { melding: 'GitHub svarte ikke som det skulle, så ingenting ble lagret. Prøv igjen om litt.' });
  }
};
