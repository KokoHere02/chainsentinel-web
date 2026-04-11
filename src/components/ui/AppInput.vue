<script setup lang="ts">
defineProps<{
  modelValue?: string | number
  type?: 'text' | 'number' | 'password' | 'email'
  placeholder?: string
  min?: string | number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <input
    :value="modelValue"
    :type="type || 'text'"
    :placeholder="placeholder"
    :min="min"
    class="min-w-0 rounded-xl border border-border bg-surface-muted px-4 py-3 text-sm text-text outline-none transition-colors placeholder:text-muted focus:border-primary/40"
    @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>
