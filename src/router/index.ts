import { createRouter, createWebHistory, type RouteLocationGeneric } from 'vue-router';

const Home = () => import('@/pages/Home.vue');
// About.vue retained as a file in case anything imports it directly, but the
// /about route now redirects to /our-story — there's no standalone About page.
// See 16-contact-transparency-about.md.
const Contact = () => import('@/pages/Contact.vue');
const PrivacyPolicy = () => import('@/components/layout/LegalPage.vue');
const TermsAndConditions = () => import('@/components/layout/LegalPage.vue');
const Accessibility = () => import('@/components/layout/LegalPage.vue');
const CookiePolicy = () => import('@/components/layout/LegalPage.vue');
const Donate = () => import('@/pages/Donate.vue');
const Resources = () => import('@/pages/Resources.vue');
const Blog = () => import('@/pages/Blog.vue');
const BlogPost = () => import('@/pages/BlogPost.vue');
const Board = () => import('@/pages/Board.vue');
const Staff = () => import('@/pages/Staff.vue');
const Testimonies = () => import('@/pages/Testimonies.vue');
const Events = () => import('@/pages/Events.vue');
const FormsVolunteer = () => import('@/pages/FormsVolunteer.vue');
const FormsReferral = () => import('@/pages/FormsReferral.vue');
const FormsDynamic = () => import('@/pages/FormsDynamic.vue');
const FormsPersonalLetter = () => import('@/pages/FormsPersonalLetter.vue');
const FormsStayConnected = () => import('@/pages/FormsStayConnected.vue');
const FormsCoffeeChatGuest = () => import('@/pages/FormsCoffeeChatGuest.vue');
const FormsPartnerSubmit = () => import('@/pages/FormsPartnerSubmit.vue');
const Transparency = () => import('@/pages/Transparency.vue');
const Media = () => import('@/pages/Media.vue');
const Programs = () => import('@/pages/Programs.vue');
const EventsSlug = () => import('@/pages/Events:slug.vue');
const EventDonations = () => import('@/pages/EventDonationsPage.vue');
const ProgramPage = () => import('@/pages/ProgramPage.vue');
const ProgramsSlugResources = () => import('@/pages/Programs:slugResources.vue');
const OurStory = () => import('@/pages/OurStory.vue');
const ProjectDetail = () => import('@/pages/ProjectDetail.vue');
const TeamProjectDetail = () => import('@/pages/TeamProjectDetail.vue');
const Links = () => import('@/pages/Links.vue');
const NotFound = () => import('@/pages/NotFound.vue');

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home,
  },
  {
    path: '/about',
    redirect: '/our-story',
  },
  {
    path: '/contact',
    name: 'Contact',
    component: Contact,
  },
  {
    path: '/privacy-policy',
    name: 'Privacy Policy',
    component: PrivacyPolicy,
  },
  {
    path: '/terms-and-conditions',
    name: 'Terms & Conditions',
    component: TermsAndConditions,
  },
  {
    path: '/accessibility',
    name: 'Accessibility Statement',
    component: Accessibility,
  },
  {
    path: '/cookie-policy',
    name: 'Cookie Policy',
    component: CookiePolicy,
  },
  {
    path: '/donate',
    name: 'Donate',
    component: Donate,
  },
  {
    path: '/resources',
    name: 'Resources',
    component: Resources,
  },
  {
    path: '/blog',
    name: 'Blog',
    component: Blog,
  },
  {
    path: '/blog/:slug',
    name: 'BlogPost',
    component: BlogPost,
  },
  {
    path: '/board',
    name: 'Our Board',
    component: Board,
  },
  {
    path: '/staff',
    name: 'Our Staff',
    component: Staff,
  },
  {
    path: '/testimonies',
    name: 'Testimonies',
    component: Testimonies,
  },
  {
    path: '/events',
    name: 'Events',
    component: Events,
  },
  {
    path: '/forms/volunteer',
    name: 'Volunteer Form',
    component: FormsVolunteer,
  },
  // Short address for the same form. /forms/volunteer stays the canonical one
  // — it is what the brand reference, the newsletter and the footer all point
  // at — so this redirects rather than rendering a second copy at a second URL.
  { path: '/volunteer', redirect: '/forms/volunteer' },
  {
    path: '/forms/referral',
    name: 'Referral Form',
    component: FormsReferral,
  },
  {
    path: '/forms/easter-basket',
    name: 'Easter Basket Order',
    component: FormsDynamic,
    props: { formSlug: 'easter-basket-order' },
  },
  {
    path: '/forms/angel-tree',
    name: 'Christmas Angel Tree',
    component: FormsDynamic,
    props: { formSlug: 'angel-tree' },
  },
  {
    path: '/forms/personal-letter',
    name: 'Personal Letter from Mona',
    component: FormsPersonalLetter,
  },
  {
    path: '/forms/stay-connected',
    name: 'Stay Connected',
    component: FormsStayConnected,
  },
  {
    path: '/transparency',
    name: 'Transparency',
    component: Transparency,
  },
  {
    path: '/media/apply',
    name: 'Coffee Chat Guest Application',
    component: FormsCoffeeChatGuest,
  },
  // Direct-link only — not in nav or footer. JC shares this URL with
  // prospective partners out-of-band.
  {
    path: '/forms/partner-submit',
    name: 'Partner Logo Submission',
    component: FormsPartnerSubmit,
  },
  {
    path: '/media',
    name: 'Media',
    component: Media,
  },
  // The destination the Instagram bio points at, permanently, so a campaign
  // link never means editing the bio again. Not in nav or footer — a visitor
  // already on the site has the real navigation.
  {
    path: '/links',
    name: 'Links',
    component: Links,
  },
  {
    path: '/programs',
    name: 'Programs',
    component: Programs,
  },
  {
    path: '/events/donations',
    name: 'Event Donations',
    component: EventDonations,
  },
  {
    path: '/events/:slug',
    name: 'Event Detail',
    component: EventsSlug,
  },
  {
    path: '/programs/:slug',
    name: 'Program Page',
    component: ProgramPage,
    meta: { title: 'Program' },
  },
  {
    path: '/programs/:slug/resources',
    name: 'Program Resources',
    component: ProgramsSlugResources,
  },
  // Legacy alias — preserves any external links to the old /donations URL.
  // Per the 06/16/26 review, program-specific donations were dropped; all
  // giving routes through /donate. The slug surface was repurposed as the
  // program-scoped community resources page.
  {
    path: '/programs/:slug/donations',
    redirect: (to: RouteLocationGeneric) => ({
      path: `/programs/${to.params.slug as string}/resources`,
    }),
  },
  {
    path: '/our-story',
    name: 'Our Story',
    component: OurStory,
  },
  {
    path: '/portfolio/:slug',
    name: 'ProjectDetail',
    component: ProjectDetail,
  },
  {
    path: '/team-projects/:slug',
    name: 'TeamProjectDetail',
    component: TeamProjectDetail,
  },
  // Short-URL redirects — for print materials, business cards, social bios,
  // etc. that point at the old/short paths.
  { path: '/referral', redirect: '/forms/referral' },
  { path: '/text', redirect: '/forms/stay-connected' },
  { path: '/newsletter', redirect: '/forms/stay-connected' },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: NotFound,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition || { top: 0 };
  },
});

// A deploy replaces every hashed page chunk, and Netlify answers a request for
// a chunk that no longer exists with index.html. A tab opened before the
// deploy then cannot load the next page and the click silently does nothing.
// Load the destination fresh instead — once, so a genuinely broken chunk
// cannot loop.
const CHUNK_FAILURE = /dynamically imported module|Importing a module script failed|module script|Unable to preload CSS/i;
router.onError((err, to) => {
  if (!CHUNK_FAILURE.test(String((err as Error)?.message ?? err))) return;
  const key = `jc-chunk-reload:${to.fullPath}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch { /* storage blocked — reloading once is still the right call */ }
  window.location.assign(to.fullPath);
});

// Metricool counts one visit per page load, and this is a single-page app: a
// visitor who reads five pages would count as one view of the first. The
// snippet in index.html counts the first page; this counts each page after it.
// Skipped on the first navigation (already counted) and when only the query
// or hash changed (the same page). Same hash as index.html.
const METRICOOL_HASH = 'd98f70fa8f3df849fe85ed35aa279e18';
type BeTracker = { t: (a: Record<string, string>) => void };
router.afterEach((to, from, failure) => {
  if (failure || from.matched.length === 0 || to.path === from.path) return;
  (window as unknown as { beTracker?: BeTracker }).beTracker?.t({ hash: METRICOOL_HASH });
});

export default router;
