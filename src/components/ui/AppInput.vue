<script setup lang="ts">
defineProps<{
  modelValue?: string | number
  type?: 'text' | 'number' | 'password' | 'email' | 'datetime-local'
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
    class="min-w-0 rounded-xl border border-border/40 bg-surface/30 px-4 py-2.5 text-sm text-text shadow-soft backdrop-blur-md transition-all placeholder:text-muted/50 focus:border-primary/60 focus:bg-surface/50 focus:ring-2 focus:ring-primary/20 focus-visible:outline-none"
    @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>
