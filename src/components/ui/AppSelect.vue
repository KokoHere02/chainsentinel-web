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
  <div class="relative">
    <select
      :value="modelValue ?? ''"
      class="w-full appearance-none rounded-[1rem] border border-border/80 bg-surface-muted/72 px-4 py-3 pr-10 text-sm text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[border-color,background-color,box-shadow] focus:border-primary/35 focus:bg-surface focus:shadow-[0_0_0_4px_hsl(var(--primary)/0.10)] focus-visible:outline-none"
      @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
    >
      <option v-for="item in options" :key="item.label" :value="item.value">
        {{ item.label }}
      </option>
    </select>
    <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">
      <svg viewBox="0 0 20 20" class="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M5.47 7.47a.75.75 0 0 1 1.06 0L10 10.94l3.47-3.47a.75.75 0 0 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 0 1 0-1.06Z" />
      </svg>
    </span>
  </div>
</template>
