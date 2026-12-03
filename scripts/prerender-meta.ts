/**
 * Bakes each static route's <head> into its own HTML file after the Vite build.
 *
 * Why this exists: the site is a single-page app, so every URL was served the
 * same `index.html`, whose head said `<title>Joseph Center</title>` and nothing
 * else. @unhead filled in the real title and the og: tags, but it filled them
 * in *in the browser*, and the crawlers that build link previews — Facebook,
 * LinkedIn, Slack, iMessage — do not run JavaScript. They read the bytes and
 * leave. So every link anyone shared, for the life of the site, rendered as a
 * bare blue URL with no card.
 *
 * This is not server rendering. The body stays exactly as Vite built it and the
 * app boots and takes over as usual; only the head is written per route. That
 * is the whole of what a crawler reads, and it avoids the trouble real
 * prerendering would bring here — every page fetches its content from Sanity on
 * mount, so rendering components at build time would produce empty bodies.
 *
 * Netlify serves a real file in preference to the non-forced `/*` catch-all in
 * netlify.toml, so writing dist/donate/index.html is enough to make /donate
 * serve it. Query strings are untouched: /donate?campaign=x still matches.
 *
 * Idempotent — it strips its own previous output before injecting, so running
 * it twice over the same dist is harmless.
 *
 *   node scripts/prerender-meta.ts
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  headTags,
  prerenderablePaths,
  resolveMeta,
  schemaJsonLd,
} from '../src/lib/seoMeta.ts';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const START = '<!-- seo:start -->';
const END = '<!-- seo:end -->';

/** Attribute-safe. The descriptions contain apostrophes and ampersands. */
const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function headFor(path: string): string {
  const m = resolveMeta(path);
  const lines = [
    START,
    `<link rel="canonical" href="${esc(m.canonical)}" />`,
    ...headTags(m).map(
      (t) => `<meta ${t.key}="${esc(t.attr)}" content="${esc(t.content)}" />`
    ),
    // JSON.stringify can emit a literal "</script>" inside a string value and
    // close the tag early. Escaping "<" as < is still valid JSON and
    // cannot terminate the element.
    `<script type="application/ld+json">${JSON.stringify(schemaJsonLd).replace(
      /</g,
      '\\u003c'
    )}</script>`,
    END,
  ];
  return lines.join('\n    ');
}

/** Remove a previous run's block so the template is pristine again. */
function strip(html: string): string {
  const i = html.indexOf(START);
  if (i < 0) return html;
  const j = html.indexOf(END);
  if (j < 0) return html;
  return html.slice(0, i).replace(/\s+$/, '\n    ') + html.slice(j + END.length);
}

function inject(template: string, path: string): string {
  const m = resolveMeta(path);
  let html = strip(template);
  if (!/<title>[\s\S]*?<\/title>/.test(html)) {
    throw new Error('dist/index.html has no <title> to replace');
  }
  html = html.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${esc(m.title)}</title>`
  );
  if (!html.includes('</head>')) throw new Error('dist/index.html has no </head>');
  return html.replace('</head>', `  ${headFor(path)}\n  </head>`);
}

const template = strip(await readFile(join(DIST, 'index.html'), 'utf8'));
const paths = prerenderablePaths();

for (const path of paths) {
  const html = inject(template, path);
  // '/' is the template's own file; everything else gets a directory so
  // Netlify's pretty-URL handling serves it without a redirect.
  const out = path === '/' ? join(DIST, 'index.html') : join(DIST, path, 'index.html');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html, 'utf8');
}

console.log(`prerender-meta: wrote ${paths.length} pages with static head tags`);
