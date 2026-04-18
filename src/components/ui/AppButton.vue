<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger'
    size?: 'sm' | 'md'
    block?: boolean
    disabled?: boolean
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    variant: 'primary',
    size: 'md',
    block: false,
    disabled: false,
    type: 'button',
  },
)

const classes = computed(() => {
  const base =
    'inline-flex items-center justify-center rounded-xl border border-transparent font-semibold tracking-wide transition-all duration-250 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.97]'
  const size = props.size === 'sm' ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-sm'
  const width = props.block ? 'w-full' : ''

  const variants = {
    primary:
      'bg-primary text-primary-foreground shadow-[0_8px_20px_hsl(var(--primary)/0.25)] hover:bg-primary/90 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_hsl(var(--primary)/0.35)]',
    secondary:
      'border-border/60 bg-surface/40 text-text backdrop-blur-md hover:border-primary/40 hover:bg-surface/60 hover:text-primary',
    accent:
      'bg-accent text-accent-foreground shadow-[0_8px_20px_hsl(var(--accent)/0.2)] hover:bg-accent/90 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_hsl(var(--accent)/0.3)]',
    ghost:
      'text-muted hover:bg-primary/10 hover:text-primary',
    danger:
      'bg-danger text-white shadow-[0_8px_20px_hsl(var(--danger)/0.2)] hover:bg-danger/90 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_hsl(var(--danger)/0.3)]',
  }

  return [base, size, width, variants[props.variant]].join(' ').trim()
})
</script>

<template>
  <button :type="type" :disabled="disabled" :class="classes">
    <slot />
  </button>
</template>
