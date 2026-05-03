<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'

import { consoleRoutes } from '../../router/routes'
import { useAuthStore } from '../../stores/auth'

const props = defineProps<{
  title: string
  consoleLabel: string
  searchPlaceholder: string
  themeLabel: string
  sidebarCollapsed: boolean
  username: string
  loggingOut: boolean
  currentLocale: string
  languageOptions: Array<{
    label: string
    value: string
  }>
}>()

const emit = defineEmits<{
  toggleSidebar: []
  toggleSidebarCollapsed: []
  toggleTheme: []
  changeLocale: [value: string]
  logout: []
}>()

const { t, locale } = useI18n()
const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const searchKeyword = ref('')
const searchFocused = ref(false)
const activeSuggestionIndex = ref(-1)
const userMenuOpen = ref(false)
const userMenuRef = ref<HTMLElement | null>(null)
const localizedRecentSearches = computed(() =>
  locale.value === 'zh-CN'
    ? ['高严重级告警', 'Sepolia 金额规则', '0x91a...e12']
    : ['High severity alerts', 'rule_eth_sepolia', '0x91a...e12'],
)
const recentSearches = ref(localizedRecentSearches.value)
const hasSearchKeyword = computed(() => searchKeyword.value.trim().length > 0)
const displayRecentSearches = computed(() => !hasSearchKeyword.value && recentSearches.value.length > 0)
const showEmptySearchState = computed(
  () => hasSearchKeyword.value && searchSuggestions.value.length === 0,
)

const showSearchPanel = computed(
  () =>
    searchFocused.value &&
    (searchSuggestions.value.length > 0 || displayRecentSearches.value || showEmptySearchState.value),
)

const quickSearchItems = computed(() =>
  consoleRoutes
    .filter((item) => {
      const meta = item.meta as { navLabelKey?: string; requiredPermissions?: string[] } | undefined
      if (!meta?.navLabelKey || !item.name) {
        return false
      }

      return authStore.hasAnyPermission(meta.requiredPermissions || [])
    })
    .map((item) => {
      const meta = item.meta as { navLabelKey?: string } | undefined

      return {
        id: String(item.name),
        label: t(meta?.navLabelKey || ''),
        routeName: String(item.name),
      }
    }),
)

const semanticSuggestionItems = computed(() => [
  { id: 'severity-critical', label: t('enums.alertSeverity.critical'), routeName: 'alerts', kind: 'semantic' as const },
  { id: 'status-pending', label: t('enums.eventStatus.pending'), routeName: 'events', kind: 'semantic' as const },
  { id: 'send-failed', label: locale.value === 'zh-CN' ? '失败' : 'failed', routeName: 'alerts', kind: 'semantic' as const },
])

const searchSuggestions = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  const routeSuggestions = quickSearchItems.value
    .map((item) => ({ ...item, kind: 'nav' as const }))
    .filter((item) => !keyword || item.label.toLowerCase().includes(keyword) || item.id.includes(keyword))
  const semanticSuggestions = semanticSuggestionItems.value.filter(
    (item) => !keyword || item.label.toLowerCase().includes(keyword) || item.id.includes(keyword),
  )
  return [...semanticSuggestions, ...routeSuggestions]
})

function getSuggestionParts(label: string) {
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    return [{ text: label, matched: false }]
  }

  const loweredLabel = label.toLowerCase()
  const loweredKeyword = keyword.toLowerCase()
  const startIndex = loweredLabel.indexOf(loweredKeyword)

  if (startIndex < 0) {
    return [{ text: label, matched: false }]
  }

  const endIndex = startIndex + keyword.length
  const parts: Array<{ text: string; matched: boolean }> = []

  if (startIndex > 0) {
    parts.push({ text: label.slice(0, startIndex), matched: false })
  }

  parts.push({ text: label.slice(startIndex, endIndex), matched: true })

  if (endIndex < label.length) {
    parts.push({ text: label.slice(endIndex), matched: false })
  }

  return parts
}

const userInitials = computed(() => {
  const value = props.username.trim()
  if (!value) return '?'
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
})

watch(
  localizedRecentSearches,
  (value) => {
    recentSearches.value = value
  },
)

watch(searchSuggestions, () => {
  activeSuggestionIndex.value = searchSuggestions.value.length > 0 ? 0 : -1
})

async function navigateByKeyword(rawKeyword: string) {
  const keyword = rawKeyword.trim()
  if (!keyword) return

  const lowered = keyword.toLowerCase()
  const isAddress = /^0x[a-f0-9]{6,}$/i.test(keyword)
  const isRuleId = /^rule[#:_-]?\d+$/i.test(keyword)
  const isInstId = /^[A-Z0-9]+-[A-Z0-9]+$/i.test(keyword)
  const alertSeverityMap: Record<string, 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'> = {
    low: 'LOW',
    medium: 'MEDIUM',
    high: 'HIGH',
    critical: 'CRITICAL',
    严重: 'CRITICAL',
    高: 'HIGH',
    中: 'MEDIUM',
    低: 'LOW',
  }
  const eventStatusMap: Record<string, 'PENDING' | 'CONFIRMED' | 'REORGED'> = {
    pending: 'PENDING',
    confirmed: 'CONFIRMED',
    reorged: 'REORGED',
    待确认: 'PENDING',
    已确认: 'CONFIRMED',
    已重组: 'REORGED',
  }
  const sendStatusMap: Record<string, string> = {
    failed: 'FAILED',
    success: 'SUCCESS',
    sent: 'SENT',
    pending: 'PENDING',
    失败: 'FAILED',
    成功: 'SUCCESS',
    已发送: 'SENT',
    待发送: 'PENDING',
  }

  let targetRoute: RouteLocationRaw | null = null

  if (isAddress) {
    targetRoute = { name: 'events', query: { address: keyword } }
  } else if (isInstId) {
    targetRoute = { name: 'market-analysis', query: { instId: keyword.toUpperCase() } }
  } else if (isRuleId) {
    const ruleId = keyword.replace(/[^0-9]/g, '')
    targetRoute = { name: 'alerts', query: { ruleId } }
  } else if (alertSeverityMap[lowered]) {
    targetRoute = { name: 'alerts', query: { severity: alertSeverityMap[lowered] } }
  } else if (eventStatusMap[lowered]) {
    targetRoute = { name: 'events', query: { status: eventStatusMap[lowered] } }
  } else if (sendStatusMap[lowered]) {
    targetRoute = { name: 'alerts', query: { sendStatus: sendStatusMap[lowered] } }
  } else {
    const navMatch = quickSearchItems.value.find(
      (item) =>
        item.label.toLowerCase() === lowered ||
        item.id === lowered ||
        item.label.toLowerCase().includes(lowered),
    )

    if (navMatch) {
      targetRoute = { name: navMatch.routeName }
    } else {
      targetRoute = { name: 'monitor-rules-index', query: { keyword } }
    }
  }

  await router.push(targetRoute)
  searchFocused.value = false
}

async function submitSearch() {
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    return
  }

  recentSearches.value = [
    keyword,
    ...recentSearches.value.filter((item) => item !== keyword),
  ].slice(0, 5)

  const targetSuggestion =
    (activeSuggestionIndex.value >= 0 && searchSuggestions.value[activeSuggestionIndex.value]) ||
    searchSuggestions.value[0]

  if (targetSuggestion) {
    await applySuggestion(targetSuggestion.routeName, targetSuggestion.label)
    return
  }

  await navigateByKeyword(keyword)
}

async function applyRecentSearch(keyword: string) {
  searchKeyword.value = keyword
  await navigateByKeyword(keyword)
  searchFocused.value = false
}

async function applySuggestion(routeName: string, label?: string) {
  if (label) {
    searchKeyword.value = label
  }
  if (route.name === routeName) {
    searchFocused.value = false
    return
  }

  await router.push({ name: routeName })
  searchFocused.value = false
}

async function goToProfile() {
  userMenuOpen.value = false
  if (route.name === 'profile') return
  await router.push({ name: 'profile' })
}

function onSearchKeydown(event: KeyboardEvent) {
  if (!showSearchPanel.value || searchSuggestions.value.length === 0) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    activeSuggestionIndex.value =
      activeSuggestionIndex.value >= searchSuggestions.value.length - 1 ? 0 : activeSuggestionIndex.value + 1
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    activeSuggestionIndex.value =
      activeSuggestionIndex.value <= 0 ? searchSuggestions.value.length - 1 : activeSuggestionIndex.value - 1
  }
}

function clearSearch() {
  searchKeyword.value = ''
  activeSuggestionIndex.value = searchSuggestions.value.length > 0 ? 0 : -1
}

function handleBlur() {
  window.setTimeout(() => {
    searchFocused.value = false
  }, 120)
}

function toggleUserMenu() {
  if (props.loggingOut) return
  userMenuOpen.value = !userMenuOpen.value
}

function handleDocumentClick(event: MouseEvent) {
  if (!userMenuRef.value) return
  if (userMenuRef.value.contains(event.target as Node)) return
  userMenuOpen.value = false
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
})
</script>

<template>
  <header class="sticky top-4 z-10 mb-6 px-4 sm:px-6">
    <div
      class="flex min-h-[4.5rem] items-center justify-between gap-3 rounded-[1.7rem] border border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.86),hsl(var(--surface-muted)/0.68))] px-4 py-3 shadow-soft backdrop-blur-xl sm:px-5"
    >
      <div class="flex min-w-0 items-center gap-3">
        <button
          type="button"
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface/82 text-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-colors hover:bg-surface-muted lg:hidden"
          @click="emit('toggleSidebar')"
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round" />
          </svg>
        </button>

        <div class="min-w-0">
          <p class="text-[11px] uppercase tracking-[0.22em] text-primary/80">{{ consoleLabel }}</p>
          <h1 class="truncate text-lg font-semibold tracking-[-0.02em] text-text">{{ title }}</h1>
        </div>
      </div>

      <div class="hidden items-center gap-3 md:flex">
        <div class="relative">
          <div
            class="flex items-center rounded-[1rem] border border-border bg-surface/78 transition-[width,border-color,box-shadow] duration-200"
            :class="searchFocused ? 'w-80 border-primary/25 shadow-soft' : 'w-64'"
          >
            <span class="pl-3 text-muted" aria-hidden="true">
              <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4 4" stroke-linecap="round" />
              </svg>
            </span>
            <input
              v-model="searchKeyword"
              type="text"
              :placeholder="searchPlaceholder"
              class="w-full bg-transparent px-3 py-2 text-sm text-text placeholder:text-muted focus-visible:outline-none"
              @focus="searchFocused = true; activeSuggestionIndex = searchSuggestions.length > 0 ? 0 : -1"
              @blur="handleBlur"
              @keydown="onSearchKeydown"
              @keydown.enter.prevent="submitSearch"
            />

            <button
              v-if="searchKeyword"
              type="button"
              class="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-text"
              @click="clearSearch"
            >
              <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M7 7l10 10M17 7L7 17" stroke-linecap="round" />
              </svg>
            </button>
          </div>

          <div
            v-if="showSearchPanel"
            class="absolute left-0 right-0 top-[calc(100%+10px)] rounded-[1.25rem] border border-border/80 bg-surface/95 p-3 shadow-soft backdrop-blur-xl"
          >
            <div class="mb-2 flex items-center justify-between px-1" v-if="searchSuggestions.length > 0">
              <p class="text-xs font-medium uppercase tracking-[0.12em] text-muted">
                {{ t('common.search') }}
              </p>
            </div>

            <div class="mb-3 space-y-1" v-if="searchSuggestions.length > 0">
              <button
                v-for="item in searchSuggestions"
                :key="item.id"
                type="button"
                class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface-muted"
                :class="searchSuggestions[activeSuggestionIndex]?.id === item.id ? 'bg-surface-muted' : ''"
                @mousedown.prevent="applySuggestion(item.routeName, item.label)"
              >
                <span class="truncate">
                  <template v-for="(part, index) in getSuggestionParts(item.label)" :key="`${item.id}-${index}`">
                    <mark v-if="part.matched" class="rounded bg-primary/14 px-0.5 text-primary">{{ part.text }}</mark>
                    <span v-else>{{ part.text }}</span>
                  </template>
                </span>
                <span class="text-[10px] uppercase tracking-wide text-muted">
                  {{ item.kind === 'semantic' ? 'smart' : 'nav' }}
                </span>
              </button>
            </div>

            <div class="mb-2 flex items-center justify-between px-1" v-if="displayRecentSearches">
              <p class="text-xs font-medium uppercase tracking-[0.12em] text-muted">
                {{ t('common.recentSearches') }}
              </p>
              <button
                type="button"
                class="text-xs text-muted transition-colors hover:text-text"
                @click="recentSearches = []"
              >
                {{ t('common.clear') }}
              </button>
            </div>

            <div class="space-y-1" v-if="displayRecentSearches">
              <button
                v-for="item in recentSearches"
                :key="item"
                type="button"
                class="flex w-full items-center rounded-xl px-3 py-2 text-left text-sm text-text transition-colors hover:bg-surface-muted"
                @mousedown.prevent="applyRecentSearch(item)"
              >
                <span class="truncate">{{ item }}</span>
              </button>
            </div>

            <div v-if="showEmptySearchState" class="rounded-xl border border-dashed border-border/70 bg-surface/60 px-3 py-3">
              <p class="text-sm font-medium text-text">{{ t('layout.searchNoResults') }}</p>
              <p class="mt-1 text-xs leading-5 text-muted">
                {{ t('layout.searchNoResultsHint', { value: searchKeyword.trim() }) }}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="rounded-xl border border-border bg-surface/82 px-3 py-2 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
          @click="emit('toggleSidebarCollapsed')"
        >
          {{ sidebarCollapsed ? t('common.expand') : t('common.collapse') }}
        </button>
        <button
          type="button"
          class="rounded-xl border border-border bg-surface/82 px-3 py-2 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
          @click="emit('toggleTheme')"
        >
          {{ themeLabel }}
        </button>
        <div class="flex overflow-hidden rounded-xl border border-border bg-surface/82 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
          <button
            v-for="item in languageOptions"
            :key="item.value"
            type="button"
            class="px-3 py-2 text-sm transition-colors"
            :class="
              currentLocale === item.value
                ? 'bg-primary text-primary-foreground shadow-[0_8px_18px_hsl(var(--primary)/0.18)]'
                : 'text-muted hover:bg-surface-muted hover:text-text'
            "
            @click="emit('changeLocale', item.value)"
          >
            {{ item.label }}
          </button>
        </div>
        <div ref="userMenuRef" class="relative">
          <button
            type="button"
            class="flex items-center gap-3 rounded-xl border border-border bg-surface/82 px-3 py-2 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="loggingOut"
            @click="toggleUserMenu"
          >
            <span
              class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/18 bg-[linear-gradient(135deg,hsl(var(--primary)/0.18),hsl(var(--accent)/0.2))] text-xs font-semibold tracking-[0.08em] text-primary"
            >
              {{ userInitials }}
            </span>
            <p class="max-w-28 truncate text-sm font-medium text-text">{{ username }}</p>
            <span class="text-xs text-muted transition-transform" :class="userMenuOpen ? 'rotate-180' : ''" aria-hidden="true">
              <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M7 10l5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </button>

          <Transition name="user-menu">
            <div
              v-if="userMenuOpen"
              class="absolute right-0 top-[calc(100%+0.5rem)] min-w-[12rem] rounded-xl border border-border bg-surface/95 p-2 shadow-soft backdrop-blur-xl"
            >
              <button
                type="button"
                class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-text transition-colors hover:bg-surface-muted"
                @click="goToProfile"
              >
                <span>{{ t('auth.profileCenter') }}</span>
                <span class="text-xs text-muted" aria-hidden="true">
                  <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
              </button>
              <button
                type="button"
                class="mt-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-text transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="loggingOut"
                @click="emit('logout'); userMenuOpen = false"
              >
                <span>{{ t('auth.logout') }}</span>
                <span v-if="loggingOut" class="text-xs text-muted">{{ t('auth.loggingOut') }}</span>
              </button>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.user-menu-enter-active,
.user-menu-leave-active {
  transition:
    opacity 180ms ease-out,
    transform 180ms ease-out;
}

.user-menu-enter-from,
.user-menu-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .user-menu-enter-active,
  .user-menu-leave-active {
    transition: none;
  }

  .user-menu-enter-from,
  .user-menu-leave-to {
    transform: none;
  }
}
</style>
