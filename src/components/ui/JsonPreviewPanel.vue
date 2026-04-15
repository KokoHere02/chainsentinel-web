<script setup lang="ts">
defineProps<{
  title: string
  value: unknown
}>()
</script>

<template>
  <div class="rounded-[1rem] border border-border/80 bg-surface/82 p-4">
    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ title }}</p>
    <pre class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100">{{
      value ? JSON.stringify(value, null, 2) : '--'
    }}</pre>
  </div>
</template>
