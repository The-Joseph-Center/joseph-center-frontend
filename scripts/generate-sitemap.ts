/**
 * Writes dist/sitemap.xml from the routes the build actually produced.
 *
 * It replaces a hand-maintained public/sitemap.xml that was last edited on
 * 7 May 2026 — before launch. It listed 20 URLs, three of which were literal
 * Vue route patterns (`/events/:slug`, `/programs/:slug`,
 * `/programs/:slug/donations`) that resolve to nothing, and it contained no
 * blog posts at all. A fourth problem was subtler: `/programs/:slug/donations`
 * is now a redirect to the resources page, so even expanded it would have
 * pointed Google at a 301 on every program.
 *
 * Generated from the same two sources the prerender uses — the static table in
 * src/lib/seoMeta.ts and the Sanity query in sanity-routes.ts — so a page
 * cannot exist without appearing here, and a URL cannot appear here without a
 * page behind it.
 *
 *   node scripts/generate-sitemap.ts
 */
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageMeta, prerenderablePaths } from '../src/lib/seoMeta.ts';
import { absolute, fetchDynamicRoutes } from './sanity-routes.ts';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

interface Entry {
  loc: string;
  lastmod?: string;
  priority: string;
}

/**
 * Priorities are a hint, not a ranking, and Google largely ignores them. They
 * are set anyway so the file says something honest about the site's shape:
 * the home page and the one that takes donations matter most.
 */
function priorityFor(path: string): string {
  if (path === '/') return '1.0';
  if (path === '/donate') return '0.9';
  if (path.startsWith('/programs/') || path.startsWith('/blog/')) return '0.7';
  if (/^\/(privacy-policy|terms-and-conditions|accessibility|cookie-policy)$/.test(path))
    return '0.3';
  return '0.6';
}

const entries: Entry[] = [];

for (const path of prerenderablePaths()) {
  // A page marked noindex asks search engines not to list it; putting it in
  // the sitemap would be asking for the opposite in the same breath.
  if (pageMeta[path]?.noindex) continue;
  entries.push({ loc: absolute(path), priority: priorityFor(path) });
}

for (const r of await fetchDynamicRoutes()) {
  if (r.meta.noindex) continue;
  entries.push({
    loc: absolute(r.path),
    lastmod: r.lastmod?.slice(0, 10),
    priority: priorityFor(r.path),
  });
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries.map((e) =>
    [
      '  <url>',
      `    <loc>${esc(e.loc)}</loc>`,
      ...(e.lastmod ? [`    <lastmod>${e.lastmod}</lastmod>`] : []),
      `    <priority>${e.priority}</priority>`,
      '  </url>',
    ].join('\n')
  ),
  '</urlset>',
  '',
].join('\n');

await writeFile(join(DIST, 'sitemap.xml'), xml, 'utf8');
console.log(`generate-sitemap: wrote ${entries.length} URLs to dist/sitemap.xml`);
