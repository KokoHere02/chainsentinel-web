<script setup lang="ts">
import { useSlots } from 'vue'

const slots = useSlots()
</script>

<template>
  <div class="rounded-[1.6rem] border border-border/80 bg-surface/84 p-4 shadow-soft backdrop-blur-sm sm:p-5">
    <div
      v-if="slots.filters || slots.actions"
      class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
    >
      <div class="min-w-0 flex-1">
        <slot name="filters" />
      </div>
      <div class="flex flex-wrap gap-3">
        <slot name="actions" />
      </div>
    </div>
    <div v-else class="flex flex-col gap-3 lg:flex-row lg:items-center">
      <slot />
    </div>
  </div>
</template>
