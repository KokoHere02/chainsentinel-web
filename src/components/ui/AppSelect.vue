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
    class="rounded-[1rem] border border-border/80 bg-surface-muted/72 px-4 py-3 text-sm text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[border-color,background-color,box-shadow] focus:border-primary/35 focus:bg-surface focus:shadow-[0_0_0_4px_hsl(var(--primary)/0.10)] focus-visible:outline-none"
    @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
  >
    <option v-for="item in options" :key="item.label" :value="item.value">
      {{ item.label }}
    </option>
  </select>
</template>
