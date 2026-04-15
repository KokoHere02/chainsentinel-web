<script setup lang="ts">
import { AppAlert, AppCard } from '../ui'

defineProps<{
  title: string
  description: string
  errorMessage?: string
  successMessage?: string
}>()
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ title }}</p>
        <p class="mt-2 text-sm text-muted">{{ description }}</p>
      </div>

      <AppAlert v-if="errorMessage">{{ errorMessage }}</AppAlert>
      <AppAlert v-if="successMessage" variant="info">{{ successMessage }}</AppAlert>

      <slot />
    </div>
  </AppCard>
</template>
