// The site is static files (dist/), served by Cloudflare as they are. The one exception is the whole films:
// at a quality worth watching they are 30–130 MB each, and Cloudflare refuses static files over 25 MB.
// They are kept in Cloudflare's file storage (R2, the bucket named in wrangler.jsonc) and handed out from here,
// at /film/<name>.mp4. Everything else goes straight to the static files.
// A browser fetches a film in pieces ("Range" requests) so it can start playing and skip ahead; R2 answers those itself.

interface Film { size: number; httpEtag: string; range?: { offset?: number; length?: number; suffix?: number }; body?: ReadableStream; writeHttpMetadata(headers: Headers): void }
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  FILMER: { get(key: string, options: { range: Headers; onlyIf: Headers }): Promise<Film | null>; head(key: string): Promise<Film | null> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const name = new URL(request.url).pathname.match(/^\/film\/([a-z0-9_]+\.mp4)$/)?.[1];
    if (!name) return env.ASSETS.fetch(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });

    const film = request.method === 'HEAD' ? await env.FILMER.head(name) : await env.FILMER.get(name, { range: request.headers, onlyIf: request.headers });
    if (!film) return new Response('Fant ikke filmen.', { status: 404 });

    const headers = new Headers({ 'Accept-Ranges': 'bytes', ETag: film.httpEtag, 'Cache-Control': 'public, max-age=86400' });
    film.writeHttpMetadata(headers);   // the type (video/mp4) given when the film was uploaded
    if (request.method === 'HEAD') return new Response(null, { headers: { ...Object.fromEntries(headers), 'Content-Length': String(film.size) } });
    if (!film.body) return new Response(null, { status: 304, headers });   // the browser already has this version

    const part = request.headers.has('Range') && film.range;
    if (!part) return new Response(film.body, { headers });
    const start = part.suffix !== undefined ? film.size - part.suffix : part.offset ?? 0;
    const end = part.suffix !== undefined || part.length === undefined ? film.size - 1 : start + part.length - 1;
    headers.set('Content-Range', `bytes ${start}-${end}/${film.size}`);
    return new Response(film.body, { status: 206, headers });
  },
};
