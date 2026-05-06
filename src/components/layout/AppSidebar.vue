<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

const props = defineProps<{
  navigationGroups: Array<{
    key: string
    label: string
    items: Array<{
      to: string
      label: string
      match: string
    }>
  }>
  open: boolean
  collapsed: boolean
}>()

const route = useRoute()
const isDesktop = ref(window.innerWidth >= 1024)
const openGroupKeys = ref<string[]>([])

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

function isGroupActive(
  items: Array<{
    to: string
    label: string
    match: string
  }>,
) {
  return items.some((item) => isRouteActive(item.match))
}

function toggleGroup(key: string) {
  if (effectiveCollapsed.value) {
    return
  }

  openGroupKeys.value = openGroupKeys.value.includes(key)
    ? openGroupKeys.value.filter((item) => item !== key)
    : [...openGroupKeys.value, key]
}

function getGroupIconLabel(key: string) {
  if (key === 'overview') return 'O'
  if (key === 'markets') return 'M'
  if (key === 'monitoring') return 'N'
  if (key === 'trading') return 'T'
  if (key === 'auth') return 'A'
  return '?'
}

function onExpandEnter(element: Element) {
  const el = element as HTMLElement
  el.style.height = '0px'
  el.style.opacity = '0'
  el.style.transform = 'translateY(-8px)'
}

function onExpandAfterEnter(element: Element) {
  const el = element as HTMLElement
  el.style.height = 'auto'
  el.style.opacity = ''
  el.style.transform = ''
}

function onExpandBeforeLeave(element: Element) {
  const el = element as HTMLElement
  el.style.height = `${el.scrollHeight}px`
  el.style.opacity = '1'
  el.style.transform = 'translateY(0)'
}

function onExpandEnterActive(element: Element) {
  const el = element as HTMLElement
  void el.offsetHeight
  el.style.height = `${el.scrollHeight}px`
  el.style.opacity = '1'
  el.style.transform = 'translateY(0)'
}

function onExpandLeaveActive(element: Element) {
  const el = element as HTMLElement
  void el.offsetHeight
  el.style.height = '0px'
  el.style.opacity = '0'
  el.style.transform = 'translateY(-8px)'
}

function getItemDelay(index: number) {
  return `${Math.min(index * 55, 220)}ms`
}

watch(
  () => props.navigationGroups,
  (groups) => {
    const nextKeys = groups.map((group) => group.key)
    const activeKeys = groups.filter((group) => isGroupActive(group.items)).map((group) => group.key)
    openGroupKeys.value = Array.from(new Set([...openGroupKeys.value.filter((key) => nextKeys.includes(key)), ...activeKeys]))
    if (openGroupKeys.value.length === 0) {
      openGroupKeys.value = nextKeys
    }
  },
  { immediate: true, deep: true },
)
</script>

<template>
  <aside
    class="fixed inset-y-3 left-3 z-30 overflow-y-auto rounded-[2rem] border border-border/40 bg-surface/40 py-6 shadow-panel backdrop-blur-2xl transition-all duration-300 lg:static lg:inset-y-0 lg:left-0 lg:m-3 lg:h-[calc(100vh-1.5rem)] lg:translate-x-0"
    :class="[open ? 'translate-x-0' : '-translate-x-[120%]', sidebarWidthClass]"
  >
    <nav class="space-y-3 px-2">
      <template v-for="group in navigationGroups" :key="group.key">
        <div v-if="!effectiveCollapsed" class="space-y-1.5">
          <button
            type="button"
            class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-muted transition-colors duration-200 hover:bg-surface/35 hover:text-text"
            @click="toggleGroup(group.key)"
          >
            <span class="flex items-center gap-2">
              <span class="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border/60 bg-surface/45 text-[10px] font-bold text-text/80">
                {{ getGroupIconLabel(group.key) }}
              </span>
              <span>{{ group.label }}</span>
            </span>
            <span
              class="inline-flex text-xs transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              :class="
                openGroupKeys.includes(group.key)
                  ? 'translate-x-0.5 rotate-90 text-text'
                  : 'translate-x-0 rotate-0 text-muted/80'
              "
            >
              >
            </span>
          </button>

          <Transition
            enter-active-class="overflow-hidden transition-[height,opacity,transform] duration-520 ease-[cubic-bezier(0.22,1,0.36,1)]"
            leave-active-class="overflow-hidden transition-[height,opacity,transform] duration-320 ease-[cubic-bezier(0.4,0,1,1)]"
            @before-enter="onExpandEnter"
            @enter="onExpandEnterActive"
            @after-enter="onExpandAfterEnter"
            @before-leave="onExpandBeforeLeave"
            @leave="onExpandLeaveActive"
          >
            <div v-if="openGroupKeys.includes(group.key)" class="space-y-1.5 overflow-hidden">
              <TransitionGroup
                tag="div"
                class="space-y-1.5"
                enter-active-class="transition-all duration-420 ease-[cubic-bezier(0.22,1,0.36,1)]"
                leave-active-class="transition-all duration-220 ease-in"
                enter-from-class="translate-y-[-10px] opacity-0"
                enter-to-class="translate-y-0 opacity-100"
                leave-from-class="translate-y-0 opacity-100"
                leave-to-class="translate-y-[-6px] opacity-0"
              >
                <RouterLink
                  v-for="(item, index) in group.items"
                  :key="item.to"
                  :to="item.to"
                  class="group flex items-center overflow-hidden rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300"
                  :class="
                    isRouteActive(item.match)
                      ? 'bg-primary/10 text-primary shadow-sm'
                      : 'text-muted hover:bg-surface/50 hover:text-text'
                  "
                  :style="{ transitionDelay: getItemDelay(index) }"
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
                  <span class="ml-3 max-w-[11rem] truncate opacity-100 transition-all duration-300">
                    {{ item.label }}
                  </span>
                </RouterLink>
              </TransitionGroup>
            </div>
          </Transition>
        </div>

        <div v-else class="space-y-1.5">
          <div class="flex justify-center pb-1">
            <span class="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border/60 bg-surface/45 text-[10px] font-bold text-text/80">
              {{ getGroupIconLabel(group.key) }}
            </span>
          </div>
          <RouterLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="group flex items-center justify-center overflow-hidden rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200"
            :class="
              isRouteActive(item.match)
                ? 'bg-primary/10 text-primary shadow-sm'
                : 'text-muted hover:bg-surface/50 hover:text-text'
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
          </RouterLink>
        </div>
      </template>
    </nav>
  </aside>
</template>
