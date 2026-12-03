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
  prerenderablePaths,
  resolveMeta,
} from '../src/lib/seoMeta.ts';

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

for (const path of prerenderablePaths()) {
  const file = path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html');
  let html;
  try {
    html = await readFile(file, 'utf8');
  } catch {
    fail(path, 'no prerendered HTML — did prerender-meta.ts run?');
    continue;
  }

  const expected = resolveMeta(path);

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

// 3. Sanity check on the configured origin, since every URL is built from it.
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
  `check-og-tags: ${prerenderablePaths().length} pages carry complete tags, and ${OG_IMAGE_PATH} exists`
);
