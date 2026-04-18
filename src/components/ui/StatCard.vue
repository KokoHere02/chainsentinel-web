<script setup lang="ts">
defineProps<{
  label: string
  value: string | number
  hint?: string
  hintClass?: string
}>()
</script>

<template>
  <article class="group rounded-[1.4rem] border border-border/40 bg-surface/30 p-6 shadow-soft backdrop-blur-xl transition-all duration-300 hover:bg-surface/50 hover:border-primary/30">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/70">{{ label }}</p>
        <p class="mt-4 text-3xl font-extrabold tracking-tight text-text group-hover:text-primary transition-colors">{{ value }}</p>
      </div>
      <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
        <span class="h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_12px_hsl(var(--primary)/0.6)]"></span>
      </div>
    </div>
    <p v-if="hint" class="mt-4 text-xs font-medium leading-relaxed" :class="hintClass || 'text-muted/80'">{{ hint }}</p>
  </article>
</template>
