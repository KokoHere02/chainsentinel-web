<script setup lang="ts">
defineProps<{
  label: string
  value: string | number
  hint?: string
  hintClass?: string
}>()
</script>

<template>
  <article class="rounded-2xl border border-border bg-surface p-5 shadow-soft">
    <p class="text-sm text-muted">{{ label }}</p>
    <p class="mt-3 text-3xl font-semibold tracking-tight text-text">{{ value }}</p>
    <p v-if="hint" class="mt-2 text-sm" :class="hintClass || 'text-muted'">{{ hint }}</p>
  </article>
</template>
