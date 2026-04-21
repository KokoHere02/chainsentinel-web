<script setup lang="ts">
defineProps<{
  columnsClass: string
  headers: string[]
}>()
</script>

<template>
  <section class="ui-panel-strong relative overflow-hidden">
    <div
      class="gap-4 border-b border-border/80 bg-surface-muted/86 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted"
      :class="columnsClass"
    >
      <span v-for="header in headers" :key="header">{{ header }}</span>
    </div>

    <slot />
  </section>
</template>
