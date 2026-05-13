<script setup lang="ts">
defineProps<{
  label: string
  value: string | number
  hint?: string
  hintClass?: string
}>()
</script>

<template>
  <article class="group border border-border/80 bg-surface/58 px-4 py-3 backdrop-blur-xl transition-colors duration-200 hover:border-primary/40">
    <div class="flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="truncate text-[11px] font-semibold uppercase text-muted">{{ label }}</p>
        <p class="mt-2 font-mono text-2xl font-semibold tracking-normal text-text transition-colors group-hover:text-primary">{{ value }}</p>
      </div>
      <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-primary shadow-[0_0_10px_hsl(var(--primary)/0.7)]"></span>
    </div>
  </article>
</template>
