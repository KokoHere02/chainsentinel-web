<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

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
const { t } = useI18n()
const isDesktop = ref(typeof window === 'undefined' ? true : window.innerWidth >= 1024)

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
    class="fixed inset-y-3 left-3 z-30 overflow-y-auto rounded-[1.9rem] border border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.92),hsl(var(--surface-muted)/0.7))] py-5 shadow-[var(--shadow-panel)] backdrop-blur-xl transition-[width,transform,padding] duration-300 ease-out lg:static lg:inset-y-0 lg:left-0 lg:m-3 lg:h-[calc(100vh-1.5rem)] lg:translate-x-0"
    :class="[open ? 'translate-x-0' : '-translate-x-[115%]', sidebarWidthClass]"
  >
    <div class="mb-8 flex items-center gap-3 px-2">
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/35 bg-[linear-gradient(180deg,hsl(var(--primary)),hsl(var(--accent)))] text-sm font-semibold text-primary-foreground shadow-[0_16px_32px_hsl(var(--primary)/0.24)]"
      >
        CS
      </div>
      <div
        class="min-w-0 overflow-hidden transition-[max-width,opacity,transform] duration-200 ease-out"
        :class="effectiveCollapsed ? 'max-w-0 -translate-x-1 opacity-0' : 'max-w-[12rem] translate-x-0 opacity-100'"
      >
        <p class="truncate text-sm font-semibold tracking-[0.04em] text-text">ChainSentinel</p>
        <p class="truncate text-xs uppercase tracking-[0.14em] text-muted">{{ subtitle }}</p>
      </div>
    </div>

    <div
      class="mb-5 rounded-[1.35rem] border border-border/70 bg-surface/62 px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
      :class="effectiveCollapsed ? 'hidden lg:block' : ''"
    >
      <p
        class="overflow-hidden text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/85 transition-[max-width,opacity] duration-200"
        :class="effectiveCollapsed ? 'max-w-0 opacity-0' : 'max-w-[12rem] opacity-100'"
      >
        {{ t('layout.monitoringCore') }}
      </p>
      <div class="mt-3 flex items-center gap-2">
        <span class="h-2.5 w-2.5 rounded-full bg-success shadow-[0_0_12px_hsl(var(--success)/0.7)]"></span>
        <span
          class="overflow-hidden text-xs text-muted transition-[max-width,opacity] duration-200"
          :class="effectiveCollapsed ? 'max-w-0 opacity-0' : 'max-w-[11rem] opacity-100'"
        >
          {{ t('layout.liveConsoleOnline') }}
        </span>
      </div>
    </div>

    <nav class="space-y-2">
      <RouterLink
        v-for="item in navigationItems"
        :key="item.to"
        :to="item.to"
        class="group flex items-center overflow-hidden rounded-[1.2rem] border px-3 py-3 text-sm font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-200"
        :class="
          [
            effectiveCollapsed ? 'justify-center' : '',
            isRouteActive(item.match)
              ? effectiveCollapsed
                ? 'border-primary/25 bg-primary/10 text-primary shadow-[0_10px_24px_hsl(var(--primary)/0.12)]'
                : 'border-primary/25 bg-[linear-gradient(135deg,hsl(var(--primary)/0.14),transparent)] text-text shadow-[0_12px_28px_hsl(var(--primary)/0.12)]'
              : 'border-transparent text-muted hover:-translate-y-0.5 hover:border-border/80 hover:bg-surface/68 hover:text-text',
          ]
        "
      >
        <span
          class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-semibold leading-none transition-[background-color,border-color,color,box-shadow] duration-200"
          :class="
            effectiveCollapsed
              ? [
                  'text-[10px]',
                  isRouteActive(item.match)
                    ? 'border-primary/30 bg-primary/16 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]'
                    : 'border-border/60 bg-surface/80 group-hover:border-border-strong',
                ]
              : [
                  'text-[10px]',
                  isRouteActive(item.match)
                    ? 'border-primary/30 bg-primary/14 text-primary'
                    : 'border-border/60 bg-surface/80 group-hover:border-border-strong',
                ]
          "
        >
          {{ item.label.slice(0, 1) }}
        </span>
        <span
          class="truncate whitespace-nowrap transition-[max-width,margin,opacity,transform] duration-200 ease-out"
          :class="
            effectiveCollapsed
              ? 'ml-0 max-w-0 translate-x-1 opacity-0'
              : 'ml-3 max-w-[11rem] translate-x-0 opacity-100'
          "
        >
          {{ item.label }}
        </span>
      </RouterLink>
    </nav>
  </aside>
</template>
