<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

defineProps<{
  navigationItems: Array<{
    to: string
    label: string
    match: string
  }>
  open: boolean
  collapsed: boolean
  subtitle: string
}>()

const route = useRoute()

function isRouteActive(match: string) {
  return route.matched.some((record) => record.name === match)
}
</script>

<template>
  <aside
    class="fixed inset-y-0 left-0 z-20 overflow-y-auto border-r border-border bg-surface/95 py-5 shadow-sm backdrop-blur transition-[width,transform,padding] duration-300 ease-out lg:static lg:h-screen lg:translate-x-0"
    :class="[open ? 'translate-x-0' : '-translate-x-full', collapsed ? 'w-20 px-3' : 'w-60 px-4']"
  >
    <div class="mb-8 flex items-center gap-3 px-2">
      <div
        class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-sm font-semibold text-primary-foreground"
      >
        CS
      </div>
      <div
        class="min-w-0 overflow-hidden transition-[max-width,opacity,transform] duration-200 ease-out"
        :class="collapsed ? 'max-w-0 -translate-x-1 opacity-0' : 'max-w-[10rem] translate-x-0 opacity-100'"
      >
        <p class="truncate text-sm font-semibold text-text">ChainSentinel</p>
        <p class="truncate text-xs text-muted">{{ subtitle }}</p>
      </div>
    </div>

    <nav class="space-y-2">
      <RouterLink
        v-for="item in navigationItems"
        :key="item.to"
        :to="item.to"
        class="flex items-center overflow-hidden rounded-2xl px-3 py-3 text-sm font-medium transition-colors duration-200"
        :class="
          [
            isRouteActive(item.match)
              ? collapsed
                ? 'text-primary'
                : 'bg-primary/12 text-primary'
              : 'text-muted hover:bg-surface-muted hover:text-text',
          ]
        "
      >
        <span
          class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border font-semibold leading-none transition-colors duration-200"
          :class="
            collapsed
              ? [
                  'text-[10px]',
                  isRouteActive(item.match)
                    ? 'border-primary/25 bg-primary/14 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                    : 'border-border/60 bg-surface',
                ]
              : [
                  'text-[10px]',
                  isRouteActive(item.match)
                    ? 'border-primary/30 bg-primary/10'
                    : 'border-border/60 bg-surface',
                ]
          "
        >
          {{ item.label.slice(0, 1) }}
        </span>
        <span
          class="truncate whitespace-nowrap transition-[max-width,margin,opacity,transform] duration-200 ease-out"
          :class="
            collapsed
              ? 'ml-0 max-w-0 translate-x-1 opacity-0'
              : 'ml-3 max-w-[9rem] translate-x-0 opacity-100'
          "
        >
          {{ item.label }}
        </span>
      </RouterLink>
    </nav>
  </aside>
</template>
