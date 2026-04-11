<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div
    class="rounded-2xl border border-dashed border-border bg-surface-muted px-4 py-12 text-center"
  >
    <p class="text-sm font-medium text-text">{{ title }}</p>
    <p v-if="description" class="mt-2 text-sm text-muted">{{ description }}</p>
  </div>
</template>
