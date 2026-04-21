<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="ui-state-shell">
    <div class="ui-state-icon h-12 w-12 text-primary">
      <span class="block h-2.5 w-2.5 rounded-full bg-current"></span>
    </div>
    <p class="mt-4 text-base font-semibold tracking-[-0.01em] text-text">{{ title }}</p>
    <p v-if="description" class="mt-2 text-sm leading-6 text-muted">{{ description }}</p>
  </div>
</template>
