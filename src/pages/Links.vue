<script setup lang="ts">
/**
 * josephcentergj.com/links — the one destination the Instagram bio points at.
 *
 * Instagram does not make a URL in a caption clickable and allows only a
 * handful on the profile, so a campaign link used to mean editing the bio. That
 * is how a `f.mtr.cool` link outlived its campaign. The bio now points here,
 * permanently, and this page carries the destinations.
 *
 * The list is NOT kept here. It is `APPROVED_LINKS` in the dashboard's
 * src/lib/socialStandards.ts — the same data the caption linter checks posts
 * against — published by the dashboard's `public-links` function. Keeping a
 * second copy in this repository is the exact failure the standards module was
 * built to prevent: brand guide v1.0 went stale in eleven months because
 * nothing ever made the copy and the source disagree out loud.
 *
 * So there is no fallback list. If the fetch fails this page says so and
 * offers the homepage, rather than showing a list that may be months behind
 * and looks authoritative. A wrong link here is worse than a missing one —
 * this is the page a stranger reaches from a post.
 */
import { onMounted, ref } from 'vue';

interface PublishedLink {
  id: string;
  label: string;
  blurb?: string;
  url: string;
}
interface LinkGroup {
  group: string;
  label: string;
  links: PublishedLink[];
}

/**
 * The dashboard's public endpoint. Hard-coded rather than an env var: it is
 * the production dashboard in every environment, including deploy previews,
 * because the link list is not environment-specific and a preview that fetches
 * nothing cannot be reviewed.
 */
const SOURCE = 'https://dashboard.josephcentergj.com/.netlify/functions/public-links';

const groups = ref<LinkGroup[]>([]);
const state = ref<'loading' | 'ready' | 'failed'>('loading');

onMounted(async () => {
  try {
    const res = await fetch(SOURCE);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.json();
    const received: LinkGroup[] = Array.isArray(body?.groups) ? body.groups : [];
    // An empty-but-valid response is a failure from a visitor's point of view:
    // a page of headings with nothing under them reads as broken.
    if (received.length === 0) throw new Error('no groups in payload');
    groups.value = received;
    state.value = 'ready';
  } catch {
    state.value = 'failed';
  }
});
</script>

<template>
  <main class="page page--links">
    <div class="form-banner">
      <h1 class="form-banner__title">The Joseph Center</h1>
    </div>

    <div class="links-page__body">
      <p class="links-page__intro">
        Everything we point to from social media, in one place.
      </p>

      <p v-if="state === 'loading'" class="links-page__status">Loading…</p>

      <div v-else-if="state === 'failed'" class="links-page__status">
        <p>We could not load the list just now.</p>
        <a class="links-page__link links-page__link--solo" href="/">
          <span class="links-page__label">Go to our homepage</span>
        </a>
      </div>

      <template v-else>
        <section v-for="g in groups" :key="g.group" class="links-page__group">
          <h2 class="links-page__heading">{{ g.label }}</h2>
          <ul class="links-page__list">
            <li v-for="l in g.links" :key="l.id">
              <a class="links-page__link" :href="l.url">
                <span class="links-page__label">{{ l.label }}</span>
                <span v-if="l.blurb" class="links-page__blurb">{{ l.blurb }}</span>
              </a>
            </li>
          </ul>
        </section>
      </template>
    </div>
  </main>
</template>

<style scoped>
.form-banner {
  background: var(--jc-deep-green);
  padding: 1.25rem 2rem;
  text-align: center;
}
.form-banner__title {
  color: white;
  font-family: var(--font-heading);
  font-weight: 700;
  font-size: var(--text-xl);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin: 0;
}

.links-page__body {
  max-width: 560px;
  margin: 0 auto;
  padding: 2.5rem 1.5rem 4rem;
}

.links-page__intro {
  font-size: var(--text-base);
  color: var(--color-text-muted);
  line-height: 1.7;
  text-align: center;
  margin: 0 0 2.25rem;
}

.links-page__status {
  text-align: center;
  color: var(--color-text-muted);
  font-size: var(--text-base);
  line-height: 1.7;
}

.links-page__group {
  margin-bottom: 2.25rem;
}
.links-page__group:last-child {
  margin-bottom: 0;
}

.links-page__heading {
  font-family: var(--font-heading);
  font-size: var(--text-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin: 0 0 0.75rem;
}

.links-page__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

/* A full-width tap target: this page is reached almost entirely from a phone,
   from an Instagram profile, so a text link in a paragraph is the wrong shape. */
.links-page__link {
  display: block;
  padding: 0.95rem 1.15rem;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-bg-card, #fff);
  text-decoration: none;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.links-page__link:hover,
.links-page__link:focus-visible {
  border-color: var(--jc-deep-green);
  transform: translateY(-1px);
}
.links-page__link--solo {
  margin-top: 1.25rem;
}

.links-page__label {
  display: block;
  font-family: var(--font-heading);
  font-weight: 600;
  font-size: var(--text-base);
  color: var(--jc-deep-green);
}
.links-page__blurb {
  display: block;
  margin-top: 0.2rem;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  line-height: 1.5;
}

@media (prefers-reduced-motion: reduce) {
  .links-page__link {
    transition: none;
  }
  .links-page__link:hover,
  .links-page__link:focus-visible {
    transform: none;
  }
}
</style>
