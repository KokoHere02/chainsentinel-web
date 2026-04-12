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
    class="rounded-[1.6rem] border border-border/80 shadow-soft backdrop-blur-sm"
    :class="[
      muted
        ? 'bg-surface-muted/78 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
        : 'bg-surface/82 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
      padded ? 'p-5 sm:p-6' : 'p-0',
    ]"
  >
    <slot />
  </section>
</template>
