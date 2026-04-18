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
    class="rounded-[1.4rem] border border-border/60 shadow-soft backdrop-blur-md transition-all duration-300"
    :class="[
      muted
        ? 'bg-surface-muted/50'
        : 'bg-surface/70 hover:bg-surface/80 hover:border-border-strong/50',
      padded ? 'p-5 sm:p-6' : 'p-0',
    ]"
  >
    <slot />
  </section>
</template>
