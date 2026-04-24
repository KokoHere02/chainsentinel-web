<script setup lang="ts">
withDefaults(
  defineProps<{
    columnsClass: string
    headers: string[]
    headerAlignClasses?: string[]
    headerGapClass?: string
    sharedScroll?: boolean
    stickyHeader?: boolean
    scrollClass?: string
  }>(),
  {
    headerGapClass: 'gap-4',
    sharedScroll: false,
    stickyHeader: false,
    scrollClass: '',
  },
)
</script>

<template>
  <section class="ui-panel-strong relative overflow-hidden">
    <div v-if="sharedScroll" class="overflow-auto" :class="scrollClass">
      <div
        class="border-b border-border/80 bg-surface-muted/86 px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted"
        :class="[headerGapClass, columnsClass, stickyHeader ? 'sticky top-0 z-10' : '']"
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
    </div>

    <template v-else>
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
    </template>
  </section>
</template>
