<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

const props = defineProps<{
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
const isDesktop = ref(window.innerWidth >= 1024)

const effectiveCollapsed = computed(() => props.collapsed && isDesktop.value)
const sidebarWidthClass = computed(() =>
  effectiveCollapsed.value
    ? 'w-20 px-3'
    : 'w-[min(18rem,calc(100vw-1.5rem))] px-4 sm:w-72',
)

function syncScreenMode() {
  if (typeof window === 'undefined') {
    return
  }

  isDesktop.value = window.innerWidth >= 1024
}

onMounted(() => {
  syncScreenMode()
  window.addEventListener('resize', syncScreenMode)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncScreenMode)
})

function isRouteActive(match: string) {
  return route.matched.some((record) => record.name === match)
}
</script>

<template>
  <aside
    class="fixed inset-y-3 left-3 z-30 overflow-y-auto rounded-[2rem] border border-border/40 bg-surface/40 py-6 shadow-panel backdrop-blur-2xl transition-all duration-300 lg:static lg:inset-y-0 lg:left-0 lg:m-3 lg:h-[calc(100vh-1.5rem)] lg:translate-x-0"
    :class="[open ? 'translate-x-0' : '-translate-x-[120%]', sidebarWidthClass]"
  >
    <div class="mb-10 flex items-center gap-4 px-3">
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20"
      >
        CS
      </div>
      <div
        class="min-w-0 overflow-hidden transition-all duration-300"
        :class="effectiveCollapsed ? 'max-w-0 opacity-0' : 'max-w-[12rem] opacity-100'"
      >
        <p class="text-base font-bold tracking-tight text-text">ChainSentinel</p>
        <p class="text-[10px] uppercase tracking-[0.2em] text-muted/80">{{ subtitle }}</p>
      </div>
    </div>

    <nav class="space-y-1.5 px-2">
      <RouterLink
        v-for="item in navigationItems"
        :key="item.to"
        :to="item.to"
        class="group flex items-center overflow-hidden rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200"
        :class="
          [
            effectiveCollapsed ? 'justify-center' : '',
            isRouteActive(item.match)
              ? 'bg-primary/10 text-primary shadow-sm'
              : 'text-muted hover:bg-surface/50 hover:text-text',
          ]
        "
      >
        <span
          class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 font-bold transition-all duration-200"
          :class="
            isRouteActive(item.match)
              ? 'border-primary/20 bg-primary/20 text-primary'
              : 'border-transparent bg-surface/30 group-hover:border-border/60'
          "
        >
          {{ item.label.slice(0, 1) }}
        </span>
        <span
          class="truncate transition-all duration-300"
          :class="
            effectiveCollapsed
              ? 'ml-0 max-w-0 opacity-0'
              : 'ml-3 max-w-[11rem] opacity-100'
          "
        >
          {{ item.label }}
        </span>
      </RouterLink>
    </nav>
  </aside>
</template>
