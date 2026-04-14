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
    class="min-w-0 rounded-[1rem] border border-border/80 bg-surface-muted/72 px-4 py-3 text-sm text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[border-color,background-color,box-shadow] placeholder:text-muted focus:border-primary/35 focus:bg-surface focus:shadow-[0_0_0_4px_hsl(var(--primary)/0.10)] focus-visible:outline-none"
    @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>
