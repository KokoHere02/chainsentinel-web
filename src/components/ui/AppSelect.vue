<script setup lang="ts">
defineProps<{
  modelValue?: string | number
  options: Array<{
    label: string
    value: string | number
  }>
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <select
    :value="modelValue ?? ''"
    class="rounded-xl border border-border bg-surface-muted px-4 py-3 text-sm text-text outline-none transition-colors focus:border-primary/40"
    @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
  >
    <option v-for="item in options" :key="item.label" :value="item.value">
      {{ item.label }}
    </option>
  </select>
</template>
