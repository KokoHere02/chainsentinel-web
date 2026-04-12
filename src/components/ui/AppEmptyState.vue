<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div
    class="rounded-[1.45rem] border border-dashed border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface-muted)/0.78),transparent)] px-5 py-14 text-center backdrop-blur-sm"
  >
    <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border/80 bg-surface/72 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]">
      <span class="block h-2.5 w-2.5 rounded-full bg-current"></span>
    </div>
    <p class="mt-4 text-base font-semibold tracking-[-0.01em] text-text">{{ title }}</p>
    <p v-if="description" class="mt-2 text-sm leading-6 text-muted">{{ description }}</p>
  </div>
</template>
