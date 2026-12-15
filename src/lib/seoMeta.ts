/**
 * Page metadata — one table, two readers.
 *
 * `useSeo()` reads it in the browser to keep the live document head correct.
 * `scripts/prerender-meta.ts` reads the same table at build time and bakes the
 * tags into the HTML that ships, because the crawlers that build link previews
 * do not run JavaScript. Facebook, Slack, iMessage and the rest see only what
 * is in the bytes. Before this existed, every og: tag on the site was written
 * by @unhead after page load, which meant no crawler ever saw one and every
 * shared link rendered as a bare URL.
 *
 * So: a route's copy lives HERE and nowhere else. Several page components used
 * to call useHead() with their own title and description on top of this table,
 * and the two disagreed — /donate had one description for Google and a
 * different one for Facebook. Those calls are gone. A static route that wants
 * different words changes them in this file; a page whose content comes from
 * Sanity still sets its own head at runtime, and is prerendered separately.
 *
 * This module must stay importable by plain Node: no Vue, no component
 * imports, nothing that touches `window`.
 */

// Vite defines import.meta.env; Node, running the prerender script, does not.
// Read it defensively rather than assuming the bundler is present.
const viteEnv = (import.meta as unknown as { env?: { VITE_SITE_URL?: string } }).env;

export const SITE_URL = viteEnv?.VITE_SITE_URL || 'https://josephcentergj.com';
export const SITE_NAME = 'The Joseph Center';

/** Served from `public/`. Kept as a path so the checker can look for the file. */
export const OG_IMAGE_PATH = '/og-image.png';
export const DEFAULT_IMAGE = `${SITE_URL}${OG_IMAGE_PATH}`;

// Declaring the dimensions lets Facebook lay the card out on first scrape
// instead of rendering a bare link while it fetches the image. Only correct
// for the default card, so a page that brings its own image gets no
// dimensions rather than wrong ones.
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_ALT = `${SITE_NAME} — Grand Junction, Colorado`;

export interface PageMeta {
  /** Short name. The site name is appended unless it already appears. */
  title: string;
  description: string;
  /** Absolute URL, when a page deserves its own card. Defaults to the site card. */
  image?: string;
  imageAlt?: string;
  /** Only set alongside `image`, and only when the size is actually known. */
  imageWidth?: number;
  imageHeight?: number;
  /** og:type. 'website' unless given. */
  type?: 'website' | 'article';
  /** ISO date. Emitted as article:published_time for articles. */
  publishedAt?: string;
  /** Excluded from the sitemap and marked noindex. */
  noindex?: boolean;
}

/**
 * Every static route worth sharing. Dynamic routes — blog posts, programs,
 * events, the Sanity-driven forms — are deliberately absent: their copy lives
 * in Sanity and they are handled at runtime today.
 *
 * Keys are resolved paths, matched exactly. A pattern like '/programs/:slug'
 * would never match anything, because `route.path` is already resolved by the
 * time it is looked up — three such entries sat in this table for months
 * holding placeholder text addressed to a human ("Dynamic — use event title
 * and date"). They are gone.
 */
export const pageMeta: Record<string, PageMeta> = {
  '/': {
    title: SITE_NAME,
    description:
      'Supporting people experiencing homelessness and poverty in Grand Junction, CO through shelter, food, financial services, housing programs, and community.',
  },
  '/about': {
    title: 'About',
    description:
      "Learn about The Joseph Center's mission to restore dignity and provide resources and encouragement to people in need in the Grand Junction community.",
  },
  '/our-story': {
    title: 'Our Story',
    description:
      'Founded in 2015 by Mona Highline, The Joseph Center has grown to serve hundreds of families in Grand Junction through programs rooted in dignity and hope.',
  },
  '/contact': {
    title: 'Contact',
    description:
      "Contact The Joseph Center in Grand Junction, Colorado. We're here to connect you with the help and resources you need.",
  },
  '/donate': {
    title: 'Donate',
    description:
      'Support The Joseph Center in Grand Junction with a one-time or monthly gift. 100% community & foundation funded — every dollar stays local.',
  },
  '/programs': {
    title: 'Programs',
    description:
      "Explore The Joseph Center's programs — day shelter, food bank, housing support, financial services, and family advocacy — all serving Grand Junction, CO.",
  },
  '/events': {
    title: 'Events',
    description:
      "Join The Joseph Center at upcoming events in Grand Junction. From fundraisers to community gatherings, there's always a way to get involved.",
  },
  '/events/donations': {
    title: 'Event Donations',
    description:
      'Sponsor an event or donate supplies to support The Joseph Center’s community gatherings in Grand Junction, CO.',
  },
  '/blog': {
    title: 'Blog',
    description:
      'News, stories, and updates from The Joseph Center on the Western Slope of Colorado.',
  },
  '/resources': {
    title: 'Resources',
    description:
      'Community resources for housing, food, legal aid, medical support, employment, and more in the Grand Valley.',
  },
  '/board': {
    title: 'Our Board',
    description:
      "Meet the board of directors who guide The Joseph Center's mission and ensure we serve our community with integrity and purpose.",
  },
  '/staff': {
    title: 'Our Staff',
    description:
      'Meet the dedicated team at The Joseph Center who work every day to support people experiencing homelessness and poverty in Grand Junction, Colorado.',
  },
  '/testimonies': {
    title: 'Testimonies',
    description:
      'Hear directly from guests of The Joseph Center — stories of hope, resilience, and new beginnings made possible by your support.',
  },
  '/links': {
    title: 'Links',
    description:
      'Everything The Joseph Center points to from social media, in one place — our programs, ways to give or volunteer, and how to stay in touch.',
  },
  '/transparency': {
    title: 'Transparency',
    description:
      'The Joseph Center is committed to financial transparency. View our annual reports and IRS Form 990s available for public review.',
  },
  '/media': {
    title: 'Media',
    description:
      'Watch and listen to Coffee Chat with Mona — honest conversations about hope, homelessness, and the people The Joseph Center is honored to serve.',
  },
  '/media/apply': {
    title: 'Apply to be a Guest — Coffee Chat with Mona',
    description:
      'Apply to share your story on Coffee Chat with Mona at The Joseph Center. We love sharing real stories of hope from our community.',
  },
  '/forms/volunteer': {
    title: 'Volunteer',
    description:
      'Sign up to volunteer with The Joseph Center in Grand Junction. Tell us a little about yourself and where you’d like to help.',
  },
  '/forms/referral': {
    title: 'Referral Form',
    description:
      "Refer an individual or family to The Joseph Center's programs in Grand Junction, Colorado. Complete the form and our team will follow up.",
  },
  '/forms/stay-connected': {
    title: 'Stay Connected',
    description:
      'Subscribe to The Joseph Center newsletter and text updates. Get monthly program highlights, event news, and stories of hope.',
  },
  '/forms/personal-letter': {
    title: 'Get a Personal Letter from Mona',
    description:
      'Share your mailing address and receive a personal year-end letter from Mona Highline, Founder and CEO of The Joseph Center.',
  },
  '/forms/partner-submit': {
    title: 'Partner Logo Submission',
    description:
      'Submit your organization to be considered as a listed partner on The Joseph Center website.',
    noindex: true,
  },
  '/privacy-policy': {
    title: 'Privacy Policy',
    description: 'Privacy Policy — The Joseph Center, Grand Junction, Colorado.',
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions',
    description: 'Terms & Conditions — The Joseph Center, Grand Junction, Colorado.',
  },
  '/accessibility': {
    title: 'Accessibility Statement',
    description: 'Accessibility Statement — The Joseph Center, Grand Junction, Colorado.',
  },
  '/cookie-policy': {
    title: 'Cookie Policy',
    description: 'Cookie Policy — The Joseph Center, Grand Junction, Colorado.',
  },
};

/**
 * Organization structured data.
 *
 * The address is the one in Sanity's siteSettings.businessContact, which is
 * what the footer shows and what mail actually reaches. It previously read
 * "2511 Belford Ave" with postal code 81521 — no suite, and 81521 is Fruita,
 * not Grand Junction. A wrong postal code in structured data is a wrong pin on
 * a local search result.
 */
export const schemaJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'NGO',
  name: SITE_NAME,
  url: SITE_URL,
  email: 'mhighline@josephcentergj.com',
  telephone: '+1-970-245-4672',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '2511 Belford Ave Ste B',
    addressLocality: 'Grand Junction',
    addressRegion: 'CO',
    postalCode: '81501',
    addressCountry: 'US',
  },
};

export interface ResolvedMeta {
  path: string;
  title: string;
  description: string;
  canonical: string;
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  type: string;
  publishedAt?: string;
  noindex: boolean;
}

const FALLBACK: PageMeta = {
  title: SITE_NAME,
  description: `Purpose-driven solutions from ${SITE_NAME}.`,
};

/**
 * Everything a head needs for one path, with defaults filled in.
 *
 * `meta` is passed explicitly for the Sanity-backed routes, whose copy is not
 * in the table above because it lives in the CMS — see scripts/sanity-routes.ts.
 */
export function resolveMeta(path: string, meta?: PageMeta): ResolvedMeta {
  const m = meta ?? pageMeta[path] ?? FALLBACK;
  const title = m.title.includes(SITE_NAME) ? m.title : `${m.title} — ${SITE_NAME}`;
  return {
    path,
    title,
    description: m.description,
    // The home page is the bare origin: a canonical of ".../" and "..." being
    // two URLs for one page is exactly what canonical exists to prevent.
    canonical: `${SITE_URL}${path === '/' ? '' : path}`,
    image: m.image ?? DEFAULT_IMAGE,
    imageAlt: m.imageAlt ?? OG_IMAGE_ALT,
    // A page bringing its own image must declare its size, or it gets the
    // site card's — which would be a lie. sanity-routes.ts asks the CDN for an
    // exact 1200x630 crop so the size is always known.
    imageWidth: m.image ? (m.imageWidth ?? OG_IMAGE_WIDTH) : OG_IMAGE_WIDTH,
    imageHeight: m.image ? (m.imageHeight ?? OG_IMAGE_HEIGHT) : OG_IMAGE_HEIGHT,
    type: m.type ?? 'website',
    publishedAt: m.publishedAt,
    noindex: m.noindex ?? false,
  };
}

/** Paths the build should emit static HTML for. */
export function prerenderablePaths(): string[] {
  return Object.keys(pageMeta);
}

/**
 * Where the prerender writes a path inside dist, relative to it.
 *
 * Flat `donate.html`, not `donate/index.html`. With a directory, Netlify
 * answers `/donate` with a 301 to `/donate/` — which broke the canonical the
 * first time this shipped, because the page at `/donate/` declares its
 * canonical as `/donate`, a URL that then redirects away. Every link the
 * organization has ever shared, and every og:url here, uses the slashless
 * form. A flat file is served at `/donate` with a 200 and no hop.
 */
export function outputFile(path: string): string {
  return path === '/' ? 'index.html' : `${path.replace(/^\//, '')}.html`;
}

export interface HeadTag {
  /** 'meta' tags keyed by `property` are og:*; by `name` are everything else. */
  key: 'name' | 'property';
  attr: string;
  content: string;
}

/**
 * The exact tag set for a path, as plain data.
 *
 * Both emitters build from this one list — useSeo() hands it to @unhead for
 * the live document, prerender-meta.ts renders it to HTML for the crawlers.
 * Keeping the list here rather than writing it out twice is the whole point:
 * two hand-maintained copies would drift, and the half that drifts is the half
 * nobody can see without a crawler.
 */
export function headTags(m: ResolvedMeta): HeadTag[] {
  const tags: HeadTag[] = [
    { key: 'name', attr: 'description', content: m.description },
    { key: 'property', attr: 'og:type', content: m.type },
    { key: 'property', attr: 'og:site_name', content: SITE_NAME },
    { key: 'property', attr: 'og:title', content: m.title },
    { key: 'property', attr: 'og:description', content: m.description },
    { key: 'property', attr: 'og:url', content: m.canonical },
    { key: 'property', attr: 'og:image', content: m.image },
    { key: 'property', attr: 'og:locale', content: 'en_US' },
    { key: 'name', attr: 'twitter:card', content: 'summary_large_image' },
    { key: 'name', attr: 'twitter:title', content: m.title },
    { key: 'name', attr: 'twitter:description', content: m.description },
    { key: 'name', attr: 'twitter:image', content: m.image },
  ];
  tags.push(
    { key: 'property', attr: 'og:image:width', content: String(m.imageWidth) },
    { key: 'property', attr: 'og:image:height', content: String(m.imageHeight) },
    { key: 'property', attr: 'og:image:alt', content: m.imageAlt },
    { key: 'name', attr: 'twitter:image:alt', content: m.imageAlt }
  );
  if (m.type === 'article' && m.publishedAt) {
    tags.push({
      key: 'property',
      attr: 'article:published_time',
      content: m.publishedAt,
    });
  }
  if (m.noindex) {
    tags.push({ key: 'name', attr: 'robots', content: 'noindex, follow' });
  }
  return tags;
}
