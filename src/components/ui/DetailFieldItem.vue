<script setup lang="ts">
defineProps<{
  label: string
  value: string
  breakMode?: 'words' | 'all'
}>()
</script>

<template>
  <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ label }}</p>
    <p
      class="mt-3 text-sm font-medium leading-6 text-text"
      :class="breakMode === 'all' ? 'break-all' : 'break-words'"
    >
      {{ value }}
    </p>
  </div>
</template>
