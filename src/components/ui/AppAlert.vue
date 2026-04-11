<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'error' | 'info'
  }>(),
  {
    variant: 'error',
  },
)

const variantClasses = {
  error: 'border-danger/20 bg-danger/10 text-danger',
  info: 'border-primary/20 bg-primary/10 text-primary',
}
</script>

<template>
  <div class="rounded-2xl border px-4 py-3 text-sm" :class="variantClasses[variant]">
    <slot />
  </div>
</template>
