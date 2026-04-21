<script setup lang="ts">
defineProps<{
  label?: string
}>()
</script>

<template>
  <div class="ui-state-shell text-sm text-muted">
    <div class="mx-auto h-10 w-10 animate-pulse rounded-2xl border border-primary/25 bg-primary/10"></div>
    <p class="mt-4 text-sm font-medium text-text">{{ label || 'Loading...' }}</p>
  </div>
</template>
