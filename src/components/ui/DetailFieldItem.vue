<script setup lang="ts">
defineProps<{
  label: string
  value: string
  breakMode?: 'words' | 'all'
}>()
</script>

<template>
  <div class="rounded-xl border border-border bg-surface-muted p-4">
    <p class="text-xs font-medium uppercase tracking-[0.12em] text-muted">{{ label }}</p>
    <p
      class="mt-2 text-sm font-medium text-text"
      :class="breakMode === 'all' ? 'break-all' : 'break-words'"
    >
      {{ value }}
    </p>
  </div>
</template>
