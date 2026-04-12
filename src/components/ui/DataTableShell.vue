<script setup lang="ts">
defineProps<{
  columnsClass: string
  headers: string[]
}>()
</script>

<template>
  <section class="relative overflow-hidden rounded-[1.6rem] border border-border/80 bg-surface/86 shadow-soft backdrop-blur-sm">
    <div
      class="gap-4 border-b border-border/80 bg-surface-muted/86 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted"
      :class="columnsClass"
    >
      <span v-for="header in headers" :key="header">{{ header }}</span>
    </div>

    <slot />
  </section>
</template>
