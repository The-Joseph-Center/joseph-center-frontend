<script setup lang="ts">
import { useSanity } from '@/composables/useSanity';
import { sectionMap, pageQuery } from '@/composables/useSections';
import { useRevealObserver } from '@/composables/useRevealObserver';

const { data: page } = useSanity<{
  sections?: { _type: string; _key: string }[];
}>(pageQuery('/events/donations'));
useRevealObserver(page);

</script>

<template>
  <main class="page page--event-donations">
    <template v-for="section in (page?.sections || [])" :key="section._key">
      <component
        :is="sectionMap[section._type]"
        v-if="sectionMap[section._type]"
        :section="section"
      />
    </template>
  </main>
</template>
