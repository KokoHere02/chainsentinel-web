<script setup lang="ts">
withDefaults(
  defineProps<{
    columnsClass: string
    headers: string[]
    headerAlignClasses?: string[]
    headerGapClass?: string
  }>(),
  {
    headerGapClass: 'gap-4',
  },
)
</script>

<template>
  <section class="ui-panel-strong relative overflow-hidden">
    <div
      class="border-b border-border/80 bg-surface-muted/86 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted"
      :class="[headerGapClass, columnsClass]"
    >
      <span
        v-for="(header, index) in headers"
        :key="`${index}-${header}`"
        class="min-w-0 whitespace-nowrap"
        :class="headerAlignClasses?.[index] ?? ''"
      >
        {{ header }}
      </span>
    </div>

    <slot />
  </section>
</template>
