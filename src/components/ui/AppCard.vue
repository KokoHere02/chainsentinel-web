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
    class="ui-panel border-border/80 backdrop-blur-xl"
    :class="[
      muted
        ? 'bg-surface-muted/62'
        : 'bg-surface/74',
      padded ? 'p-3 sm:p-4' : 'p-0',
    ]"
  >
    <slot />
  </section>
</template>
