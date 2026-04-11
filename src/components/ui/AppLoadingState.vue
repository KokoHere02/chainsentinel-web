<script setup lang="ts">
defineProps<{
  label?: string
}>()
</script>

<template>
  <div
    class="rounded-2xl border border-dashed border-border bg-surface-muted px-4 py-12 text-center text-sm text-muted"
  >
    {{ label || 'Loading...' }}
  </div>
</template>
