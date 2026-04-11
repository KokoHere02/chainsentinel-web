<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'

import { useAppStore } from '../stores/app'

const route = useRoute()
const appStore = useAppStore()

const navigationItems = [
  { to: '/', label: 'Dashboard', match: 'dashboard' },
  { to: '/alerts', label: 'Alerts Center', match: 'alerts' },
  { to: '/monitor-rules', label: 'Monitor Rules', match: 'monitor-rules' },
]

const pageTitle = computed(() => {
  const title = route.meta.title
  return typeof title === 'string' ? title : 'ChainSentinel'
})

function syncSidebarState() {
  if (window.innerWidth < 1024) {
    appStore.closeSidebar()
    return
  }

  appStore.openSidebar()
}

onMounted(() => {
  syncSidebarState()
  window.addEventListener('resize', syncSidebarState)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncSidebarState)
})
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <div class="flex min-h-screen">
      <aside
        class="fixed inset-y-0 left-0 z-20 w-72 border-r border-slate-200 bg-white/95 px-4 py-5 shadow-sm backdrop-blur transition-transform duration-200 lg:static lg:translate-x-0"
        :class="appStore.sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <div class="mb-8 flex items-center gap-3 px-2">
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-sm font-semibold text-white">
            CS
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-900">ChainSentinel</p>
            <p class="text-xs text-slate-500">On-chain Monitoring</p>
          </div>
        </div>

        <nav class="space-y-2">
          <RouterLink
            v-for="item in navigationItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center rounded-2xl px-4 py-3 text-sm font-medium transition-colors"
            :class="
              route.name === item.match
                ? 'bg-brand-50 text-brand-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            "
          >
            {{ item.label }}
          </RouterLink>
        </nav>
      </aside>

      <div class="flex min-h-screen flex-1 flex-col lg:pl-0" :class="appStore.sidebarOpen ? 'lg:ml-0' : ''">
        <header class="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
          <div class="flex h-16 items-center justify-between px-4 sm:px-6">
            <div class="flex items-center gap-3">
              <button
                type="button"
                class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden"
                @click="appStore.toggleSidebar"
              >
                ≡
              </button>

              <div>
                <p class="text-xs uppercase tracking-[0.18em] text-slate-400">Console</p>
                <h1 class="text-lg font-semibold text-slate-900">{{ pageTitle }}</h1>
              </div>
            </div>

            <div class="hidden items-center gap-3 md:flex">
              <div class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">
                Search alerts, address, tx...
              </div>
              <div class="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-medium text-white">
                Ethereum
              </div>
            </div>
          </div>
        </header>

        <main class="flex-1 px-4 py-6 sm:px-6">
          <RouterView />
        </main>
      </div>
    </div>
  </div>
</template>
