<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="flex items-start justify-between gap-4">
    <div class="min-w-0">
      <h2 class="text-sm font-semibold uppercase text-text">{{ title }}</h2>
      <p v-if="description" class="mt-1 max-w-2xl text-xs leading-5 text-muted">{{ description }}</p>
    </div>

    <div v-if="$slots.actions" class="shrink-0 pt-1">
      <slot name="actions" />
    </div>
  </div>
</template>
