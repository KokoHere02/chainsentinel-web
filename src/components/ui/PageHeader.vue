<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  title: string
  description?: string
}>()

const { t } = useI18n()
</script>

<template>
  <div class="flex items-start justify-between gap-4">
    <div class="min-w-0">
      <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('pageHeader.eyebrow') }}</p>
      <h2 class="mt-2 text-xl font-semibold tracking-[-0.02em] text-text sm:text-[1.4rem]">{{ title }}</h2>
      <p v-if="description" class="mt-2 max-w-2xl text-sm leading-6 text-muted">{{ description }}</p>
    </div>

    <div v-if="$slots.actions" class="shrink-0 pt-1">
      <slot name="actions" />
    </div>
  </div>
</template>
