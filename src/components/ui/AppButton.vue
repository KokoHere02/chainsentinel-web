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
    'inline-flex items-center justify-center rounded-xl border border-transparent font-medium tracking-[0.01em] transition-[background-color,border-color,color,box-shadow,transform] duration-200 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-[1px]'
  const size = props.size === 'sm' ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
  const width = props.block ? 'w-full' : ''

  const variants = {
    primary:
      'border-primary/40 bg-primary text-primary-foreground shadow-[0_12px_24px_hsl(var(--primary)/0.22)] hover:bg-primary/92 hover:shadow-[0_16px_32px_hsl(var(--primary)/0.28)]',
    secondary:
      'border-border bg-surface/88 text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:border-border-strong hover:bg-surface-muted/88',
    accent:
      'border-accent/38 bg-accent text-accent-foreground shadow-[0_12px_24px_hsl(var(--accent)/0.2)] hover:bg-accent/90 hover:shadow-[0_16px_32px_hsl(var(--accent)/0.26)]',
    ghost:
      'border-transparent bg-transparent text-text hover:border-border/70 hover:bg-surface-muted/72',
    danger:
      'border-danger/35 bg-danger text-white shadow-[0_12px_24px_hsl(var(--danger)/0.18)] hover:bg-danger/92',
  }

  return [base, size, width, variants[props.variant]].join(' ').trim()
})
</script>

<template>
  <button :type="type" :disabled="disabled" :class="classes">
    <slot />
  </button>
</template>
