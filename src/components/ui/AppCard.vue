<script setup lang="ts">
withDefaults(
  defineProps<{
    padded?: boolean
    muted?: boolean
  }>(),
  {
    padded: true,
    muted: false,
  },
)
</script>

<template>
  <section
    class="rounded-2xl border border-border shadow-soft"
    :class="[muted ? 'bg-surface-muted' : 'bg-surface', padded ? 'p-5 sm:p-6' : 'p-0']"
  >
    <slot />
  </section>
</template>
