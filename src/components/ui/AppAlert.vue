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
  error:
    'border-danger/25 bg-[linear-gradient(135deg,hsl(var(--danger)/0.14),transparent)] text-danger shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]',
  info:
    'border-primary/20 bg-[linear-gradient(135deg,hsl(var(--primary)/0.14),transparent)] text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]',
}
</script>

<template>
  <div class="rounded-[1.35rem] border px-4 py-3.5 text-sm leading-6 backdrop-blur-sm" :class="variantClasses[variant]">
    <div class="flex items-start gap-3">
      <span
        class="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
        :class="variant === 'error' ? 'bg-danger' : 'bg-primary'"
      />
      <div class="min-w-0">
        <slot />
      </div>
    </div>
  </div>
</template>
