<script setup lang="ts">
defineProps<{
  label?: string
}>()
</script>

<template>
  <div
    class="rounded-[1.45rem] border border-dashed border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface-muted)/0.82),transparent)] px-5 py-14 text-center text-sm text-muted backdrop-blur-sm"
  >
    <div class="mx-auto h-10 w-10 animate-pulse rounded-2xl border border-primary/25 bg-primary/10"></div>
    <p class="mt-4 text-sm font-medium text-text">{{ label || 'Loading...' }}</p>
  </div>
</template>
