<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'

defineProps<{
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
const router = useRouter()
const route = useRoute()
const searchKeyword = ref('')
const searchFocused = ref(false)
const activeSuggestionIndex = ref(-1)
const localizedRecentSearches = computed(() =>
  locale.value === 'zh-CN'
    ? ['高严重级告警', 'sepolia 金额规则', '0x91a...e12']
    : ['High severity alerts', 'rule_eth_sepolia', '0x91a...e12'],
)
const recentSearches = ref(localizedRecentSearches.value)

const showSearchPanel = computed(
  () => searchFocused.value && (recentSearches.value.length > 0 || searchSuggestions.value.length > 0),
)

const quickSearchItems = computed(() => [
  { id: 'dashboard', label: t('nav.dashboard'), routeName: 'dashboard' },
  { id: 'alerts', label: t('nav.alerts'), routeName: 'alerts' },
  { id: 'market', label: t('nav.marketAnalysis'), routeName: 'market-analysis' },
  { id: 'events', label: t('nav.events'), routeName: 'events' },
  { id: 'monitor-config', label: t('nav.monitorConfig'), routeName: 'monitor-config' },
  { id: 'health-scanner', label: t('nav.healthScanner'), routeName: 'health-scanner' },
  { id: 'monitor-rules', label: t('nav.monitorRules'), routeName: 'monitor-rules-index' },
])

const semanticSuggestionItems = [
  { id: 'severity-critical', label: 'critical', routeName: 'alerts', kind: 'semantic' as const },
  { id: 'status-pending', label: 'pending', routeName: 'events', kind: 'semantic' as const },
  { id: 'send-failed', label: 'failed', routeName: 'alerts', kind: 'semantic' as const },
]

const searchSuggestions = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  const routeSuggestions = quickSearchItems.value
    .map((item) => ({ ...item, kind: 'nav' as const }))
    .filter((item) => !keyword || item.label.toLowerCase().includes(keyword) || item.id.includes(keyword))
  const semanticSuggestions = semanticSuggestionItems.filter(
    (item) => !keyword || item.label.toLowerCase().includes(keyword) || item.id.includes(keyword),
  )
  return [...semanticSuggestions, ...routeSuggestions]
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
}

function handleBlur() {
  window.setTimeout(() => {
    searchFocused.value = false
  }, 120)
}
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
          <span class="text-lg leading-none">≡</span>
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
            <span class="pl-3 text-muted">⌕</span>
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
              ×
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
                <span class="truncate">{{ item.label }}</span>
                <span class="text-[10px] uppercase tracking-wide text-muted">
                  {{ item.kind === 'semantic' ? 'smart' : 'nav' }}
                </span>
              </button>
            </div>

            <div class="mb-2 flex items-center justify-between px-1" v-if="recentSearches.length > 0">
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

            <div class="space-y-1" v-if="recentSearches.length > 0">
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

            <p v-if="searchSuggestions.length === 0 && recentSearches.length === 0" class="px-2 py-2 text-xs text-muted">
              {{ t('common.empty') }}
            </p>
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
        <div class="flex items-center gap-2 rounded-xl border border-border bg-surface/82 px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
          <div class="min-w-0 text-right">
            <p class="truncate text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('auth.currentUser') }}</p>
            <p class="max-w-28 truncate text-sm font-medium text-text">{{ username }}</p>
          </div>
          <button
            type="button"
            class="rounded-lg border border-border/70 px-3 py-1.5 text-xs font-medium text-text transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="loggingOut"
            @click="emit('logout')"
          >
            {{ loggingOut ? t('auth.loggingOut') : t('auth.logout') }}
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
