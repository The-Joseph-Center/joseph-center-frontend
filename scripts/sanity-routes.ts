/**
 * The routes whose copy lives in Sanity rather than in src/lib/seoMeta.ts.
 *
 * Blog posts, events, programs and the seasonal forms all have real titles,
 * descriptions and images in the CMS. Until now every one of them shared the
 * site-wide default card, so a shared blog post and a shared program page
 * looked identical in a feed. This fetches them at build time so each gets its
 * own.
 *
 * Read by three build steps — prerender-meta.ts, generate-sitemap.ts and
 * check-og-tags.mjs. Each derives the list independently rather than trusting
 * a file an earlier step wrote, which is what makes the check worth running.
 *
 * Deliberately a plain fetch against the public CDN endpoint, with no token:
 * it reads exactly what the browser reads. A build that cannot reach Sanity
 * fails loudly rather than quietly shipping a site with no content URLs in its
 * sitemap.
 */
import { SITE_URL, type PageMeta } from '../src/lib/seoMeta.ts';

const PROJECT_ID = process.env.VITE_SANITY_PROJECT_ID || 'x8wdo9c6';
const DATASET = process.env.VITE_SANITY_DATASET || 'production';
const API_VERSION = process.env.VITE_SANITY_API_VERSION || '2024-01-01';

export interface DynamicRoute {
  path: string;
  meta: PageMeta;
  /** `_updatedAt`, for the sitemap's <lastmod>. */
  lastmod?: string;
}

interface Doc {
  slug: string;
  title: string;
  description?: string | null;
  excerpt?: string | null;
  image?: string | null;
  imageAlt?: string | null;
  publishedAt?: string | null;
  date?: string | null;
  updatedAt?: string | null;
}

/**
 * Ask the image CDN for exactly the card size.
 *
 * Facebook wants 1200x630; an uncropped 4000x3000 hero would be re-cropped by
 * whoever renders it, badly and differently each time. Asking Sanity for the
 * crop means the declared og:image:width/height are true, which lets a card
 * lay out on first scrape instead of after the image is fetched.
 *
 * jpg rather than auto=format on purpose — `auto` can answer with webp, and
 * several scrapers still will not render one.
 */
const card = (url?: string | null) =>
  url ? `${url}?w=1200&h=630&fit=crop&crop=entropy&fm=jpg&q=80` : undefined;

/** Meta descriptions are truncated by every consumer; do it on a word. */
function clamp(text: string, max = 200): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[.,;:–—-]$/, '')}…`;
}

const QUERY = `{
  "posts": *[_type == "post" && defined(slug.current) && !(_id in path("drafts.**"))]{
    "slug": slug.current, title, excerpt, publishedAt, "updatedAt": _updatedAt,
    "image": featuredImage.asset->url, "imageAlt": featuredImage.alt
  },
  "events": *[_type == "events" && defined(slug.current) && !(_id in path("drafts.**"))]{
    "slug": slug.current, title, date, "updatedAt": _updatedAt,
    "description": pt::text(description),
    "image": image.asset->url, "imageAlt": image.alt
  },
  "programs": *[_type == "program" && defined(slug.current) && !(_id in path("drafts.**"))]{
    "slug": slug.current, title, "description": metaDescription, "updatedAt": _updatedAt,
    "image": heroImage.asset->url, "imageAlt": heroImage.alt
  },
  "forms": *[_type == "dynamicForm" && defined(slug.current) && !(_id in path("drafts.**"))]{
    "slug": slug.current, title, description, "updatedAt": _updatedAt
  }
}`;

/**
 * The two Sanity-backed forms sit at fixed paths, not at /forms/<slug>:
 * router/index.ts passes the slug as a prop, and for Easter the two differ.
 * Mirrored here rather than guessed — a generated /forms/easter-basket-order
 * would be a URL that 404s into the SPA catch-all.
 */
const FORM_PATHS: Record<string, string> = {
  'angel-tree': '/forms/angel-tree',
  'easter-basket-order': '/forms/easter-basket',
};

export async function fetchDynamicRoutes(): Promise<DynamicRoute[]> {
  const url =
    `https://${PROJECT_ID}.apicdn.sanity.io/v${API_VERSION}/data/query/${DATASET}` +
    `?query=${encodeURIComponent(QUERY)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `sanity-routes: ${res.status} ${res.statusText} from Sanity. The build ` +
        'cannot enumerate content URLs, so it is stopping rather than shipping ' +
        'a sitemap with no blog posts in it.'
    );
  }
  const { result } = (await res.json()) as {
    result: { posts: Doc[]; events: Doc[]; programs: Doc[]; forms: Doc[] };
  };

  const routes: DynamicRoute[] = [];

  for (const p of result.posts) {
    routes.push({
      path: `/blog/${p.slug}`,
      lastmod: p.updatedAt ?? undefined,
      meta: {
        title: p.title,
        description: clamp(
          p.description ||
            p.excerpt ||
            `${p.title} — from The Joseph Center in Grand Junction, Colorado.`
        ),
        image: card(p.image),
        imageAlt: p.imageAlt || p.title,
        type: 'article',
        publishedAt: p.publishedAt ?? undefined,
      },
    });
  }

  for (const e of result.events) {
    // Mirrors the fallback Events:slug.vue already uses, so the card and the
    // live page say the same thing when an event has no description.
    const when = e.date
      ? new Date(e.date).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'America/Denver',
        })
      : '';
    routes.push({
      path: `/events/${e.slug}`,
      lastmod: e.updatedAt ?? undefined,
      meta: {
        title: e.title,
        description: clamp(
          e.description ||
            `${e.title} at The Joseph Center in Grand Junction, CO.${when ? ` ${when}.` : ''}`
        ),
        image: card(e.image),
        imageAlt: e.imageAlt || e.title,
      },
    });
  }

  for (const p of result.programs) {
    const desc = clamp(
      p.description || `${p.title} at The Joseph Center in Grand Junction, CO.`
    );
    routes.push({
      path: `/programs/${p.slug}`,
      lastmod: p.updatedAt ?? undefined,
      meta: {
        title: p.title,
        description: desc,
        image: card(p.image),
        imageAlt: p.imageAlt || p.title,
      },
    });
    // The resources page exists for every program — the route is unconditional
    // in router/index.ts. /programs/<slug>/donations is NOT generated: it is a
    // redirect to this page, and the old hand-written sitemap listed it.
    routes.push({
      path: `/programs/${p.slug}/resources`,
      lastmod: p.updatedAt ?? undefined,
      meta: {
        title: `${p.title} Resources`,
        description: clamp(
          `Community resources for people connected to the ${p.title} program at The Joseph Center.`
        ),
        image: card(p.image),
        imageAlt: p.imageAlt || p.title,
      },
    });
  }

  for (const f of result.forms) {
    const path = FORM_PATHS[f.slug];
    if (!path) continue; // a new form needs a route before it needs a card
    routes.push({
      path,
      lastmod: f.updatedAt ?? undefined,
      meta: {
        title: f.title,
        description: clamp(
          f.description || `${f.title} — The Joseph Center, Grand Junction, Colorado.`
        ),
      },
    });
  }

  return routes;
}

/** Absolute URL for a path, matching resolveMeta's canonical. */
export const absolute = (path: string) => `${SITE_URL}${path === '/' ? '' : path}`;
