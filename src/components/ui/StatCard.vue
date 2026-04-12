<script setup lang="ts">
defineProps<{
  label: string
  value: string | number
  hint?: string
  hintClass?: string
}>()
</script>

<template>
  <article class="rounded-[1.5rem] border border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.9),hsl(var(--surface-muted)/0.68))] p-5 shadow-soft backdrop-blur-sm">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ label }}</p>
        <p class="mt-4 text-3xl font-semibold tracking-[-0.04em] text-text">{{ value }}</p>
      </div>
      <span class="mt-1 h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_16px_hsl(var(--primary)/0.55)]"></span>
    </div>
    <p v-if="hint" class="mt-3 text-sm leading-6" :class="hintClass || 'text-muted'">{{ hint }}</p>
  </article>
</template>
