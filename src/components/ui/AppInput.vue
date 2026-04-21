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
    class="ui-field min-w-0 py-2.5 placeholder:text-muted/50 focus:border-primary/60 focus:bg-surface/50 focus:ring-primary/20"
    @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>
