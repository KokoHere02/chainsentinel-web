<script setup lang="ts">
defineProps<{
  columnsClass: string
  headers: string[]
}>()
</script>

<template>
  <section class="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
    <div
      class="gap-4 border-b border-border bg-surface-muted px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted"
      :class="columnsClass"
    >
      <span v-for="header in headers" :key="header">{{ header }}</span>
    </div>

    <slot />
  </section>
</template>
