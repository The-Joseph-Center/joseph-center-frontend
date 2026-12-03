/**
 * Fails the build if a shared link would render badly.
 *
 * This check exists because of a specific, expensive silence: `og:image`
 * pointed at /og-image.png for months and that file had never existed. The SPA
 * catch-all answered the request with index.html and a 200, so nothing looked
 * broken from the outside — no 404 in any log — while every shared link
 * rendered as a bare URL, including every post of a Giving Tuesday campaign.
 *
 * Nothing here is clever. It asserts that each page the build claims to have
 * prerendered really carries the tags, and that the image those tags name is
 * actually a file in dist. That second assertion is the one that matters: a
 * meta tag naming a missing image is worse than no meta tag, because it looks
 * finished.
 *
 *   node scripts/check-og-tags.mjs
 */
import { readFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  OG_IMAGE_PATH,
  SITE_URL,
  pageMeta,
  prerenderablePaths,
  resolveMeta,
} from '../src/lib/seoMeta.ts';
import { absolute, fetchDynamicRoutes } from './sanity-routes.ts';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

const attr = (html, key, name) => {
  const re = new RegExp(
    `<meta[^>]*${key}=["']${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*content=["']([^"']*)["']`,
    'i'
  );
  return html.match(re)?.[1] ?? null;
};

// 1. The card image must be a real file. This is the check that was missing.
const imageFile = join(DIST, OG_IMAGE_PATH);
try {
  const s = await stat(imageFile);
  if (s.size < 1024) fail(OG_IMAGE_PATH, `only ${s.size} bytes — not a real image`);
} catch {
  fail(
    OG_IMAGE_PATH,
    'missing from dist. og:image names it on every page, and the SPA catch-all ' +
      'will answer with index.html and a 200, so this fails silently in production.'
  );
}

// 2. Every prerendered page carries the tags it is supposed to.
const REQUIRED = [
  ['property', 'og:title'],
  ['property', 'og:description'],
  ['property', 'og:url'],
  ['property', 'og:image'],
  ['name', 'description'],
  ['name', 'twitter:card'],
];

// The dynamic list is re-derived from Sanity rather than read back from
// anything the prerender wrote. A check that trusts its subject's own notes
// only proves the notes are self-consistent.
const dynamic = await fetchDynamicRoutes();
const pages = [
  ...prerenderablePaths().map((path) => ({ path, meta: undefined })),
  ...dynamic.map((r) => ({ path: r.path, meta: r.meta })),
];

for (const { path, meta } of pages) {
  const file = path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html');
  let html;
  try {
    html = await readFile(file, 'utf8');
  } catch {
    fail(path, 'no prerendered HTML — did prerender-meta.ts run?');
    continue;
  }

  const expected = resolveMeta(path, meta);

  const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
  if (!title) fail(path, 'no <title>');
  else if (title === 'Joseph Center')
    fail(path, 'still has the template <title> — the head was not injected');

  for (const [key, name] of REQUIRED) {
    if (!attr(html, key, name)) fail(path, `missing ${name}`);
  }

  const image = attr(html, 'property', 'og:image');
  if (image && !image.startsWith('https://')) {
    fail(path, `og:image "${image}" is not absolute — crawlers will not resolve it`);
  }

  const url = attr(html, 'property', 'og:url');
  if (url && url !== expected.canonical) {
    fail(path, `og:url is "${url}", expected "${expected.canonical}"`);
  }

  const canonical = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i)?.[1];
  if (!canonical) fail(path, 'no canonical link');

  // A nested file like dist/donate/index.html only works if the bundle is
  // referenced from the site root. A relative "./assets/..." would 404 at
  // every depth but the top, which no local preview of "/" would reveal.
  if (/(src|href)=["']\.?\.?\/?assets\//.test(html) && !html.includes('"/assets/')) {
    fail(path, 'asset URLs are relative — they will 404 from a nested path');
  }
}

// 3. The sitemap must describe the site that was just built.
//
// The file this replaced listed three literal route patterns — a crawler
// asking for "/programs/:slug" gets the SPA shell and a 200, so nothing
// anywhere reports the problem.
try {
  const sitemap = await readFile(join(DIST, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);

  if (!locs.length) fail('sitemap.xml', 'no <loc> entries');

  for (const loc of locs) {
    if (!loc.startsWith(`${SITE_URL}/`) && loc !== SITE_URL) {
      fail('sitemap.xml', `"${loc}" is not a URL on this site`);
      continue;
    }
    // "/programs/:slug" — a pattern that leaked out of the router.
    if (/\/:[a-zA-Z]/.test(loc)) {
      fail('sitemap.xml', `"${loc}" is a route pattern, not a URL`);
      continue;
    }
    const path = loc.replace(SITE_URL, '') || '/';
    const file = path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html');
    try {
      await stat(file);
    } catch {
      fail('sitemap.xml', `"${loc}" has no page in dist`);
    }
  }

  // And every indexable page must be listed, or it is invisible by omission.
  const listed = new Set(locs);
  for (const { path, meta } of pages) {
    const noindex = meta ? meta.noindex : pageMeta[path]?.noindex;
    if (noindex) {
      if (listed.has(absolute(path))) {
        fail('sitemap.xml', `${path} is noindex but is listed`);
      }
    } else if (!listed.has(absolute(path))) {
      fail('sitemap.xml', `${path} was prerendered but is not listed`);
    }
  }
} catch (err) {
  if (err?.code === 'ENOENT') fail('sitemap.xml', 'missing — did generate-sitemap.ts run?');
  else throw err;
}

// 4. Sanity check on the configured origin, since every URL is built from it.
if (!SITE_URL.startsWith('https://') || SITE_URL.endsWith('/')) {
  fail('SITE_URL', `"${SITE_URL}" should be an https origin with no trailing slash`);
}

if (problems.length) {
  console.error(`\ncheck-og-tags: ${problems.length} problem(s)\n`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  console.error('');
  process.exit(1);
}

console.log(
  `check-og-tags: ${pages.length} pages carry complete tags ` +
    `(${pages.length - dynamic.length} static, ${dynamic.length} from Sanity), ` +
    `${OG_IMAGE_PATH} exists, and the sitemap matches`
);
