import { useHead } from '@unhead/vue';
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { headTags, resolveMeta, schemaJsonLd } from '@/lib/seoMeta';

/**
 * Keeps the live document head in step with the route.
 *
 * The copy itself lives in @/lib/seoMeta, which scripts/prerender-meta.ts also
 * reads to bake these same tags into the shipped HTML. This runs in the
 * browser, so on its own it is invisible to every crawler that builds a link
 * preview — it exists for the SPA navigations that follow the first paint, not
 * for Facebook.
 *
 * Called once, from SiteLayout.
 */
export function useSeo() {
  const route = useRoute();
  const meta = computed(() => resolveMeta(route.path));

  useHead({
    title: computed(() => meta.value.title),
    link: [{ rel: 'canonical', href: computed(() => meta.value.canonical) }],
    // unhead dedupes meta by name/property, so these replace the static tags
    // the prerender baked in rather than stacking a second copy beside them.
    meta: computed(() =>
      headTags(meta.value).map((t) => ({ [t.key]: t.attr, content: t.content }))
    ),
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify(schemaJsonLd),
      },
    ],
  });
}
