import { useHead } from '@unhead/vue';
import { computed, type Ref } from 'vue';
import { useRoute } from 'vue-router';
import { headTags, resolveMeta, schemaJsonLd, type PageMeta } from '@/lib/seoMeta';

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

/**
 * Head tags for a page whose copy arrives from Sanity after mount.
 *
 * Six pages used to call useHead() from inside a watch or watchEffect, which
 * is not what useHead is for: each run registers another head entry, so a page
 * that refetched accumulated them. Registering once with a reactive input does
 * the same job and leaves one entry.
 *
 * The argument is a computed that yields null until the document loads. While
 * it is null this registers an empty object and contributes nothing, so the
 * tags from useSeo() stand — on a fresh load those are the prerendered ones,
 * which are already correct. Once the document arrives the entry fills in and
 * wins the dedupe, because SiteLayout's useSeo() registered first.
 *
 * Returning {} rather than a head with undefined fields is deliberate: an
 * absent key defers, while `title: undefined` is a value that could blank the
 * title.
 */
export function useDynamicSeo(meta: Ref<PageMeta | null | undefined>) {
  const route = useRoute();

  useHead(
    computed(() => {
      if (!meta.value) return {};
      const m = resolveMeta(route.path, meta.value);
      return {
        title: m.title,
        link: [{ rel: 'canonical', href: m.canonical }],
        meta: headTags(m).map((t) => ({ [t.key]: t.attr, content: t.content })),
      };
    })
  );
}
