// What the checks share: the list of pages, found in the built site (dist/), so a new page is checked without being added anywhere.
import { globSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const dist = 'dist';

// Every built page as its address: "index.html" → "/", "om-oss/index.html" → "/om-oss/".
// The "not found" page is what any unknown address shows, so it is checked at one.
export const pages = globSync('**/*.html', { cwd: dist }).map(file => file === '404.html' ? '/finnes-ikke/' : '/' + file.replace(/index\.html$/, '')).sort();

// Does this address lead to a file in the built site? A folder's address must end in "/", as the site's own links do.
export const isBuilt = (path: string) => statSync(join(dist, decodeURIComponent(path).replace(/\/$/, '/index.html')), { throwIfNoEntry: false })?.isFile() ?? false;

if (!pages.length) throw new Error('No pages in dist/. Build the site first: npm run build');
