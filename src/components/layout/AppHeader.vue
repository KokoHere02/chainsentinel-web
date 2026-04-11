<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

defineProps<{
  title: string
  consoleLabel: string
  searchPlaceholder: string
  themeLabel: string
  sidebarCollapsed: boolean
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
}>()

const { t } = useI18n()
const searchKeyword = ref('')
const searchFocused = ref(false)
const recentSearches = ref([
  'High severity alerts',
  'rule_eth_sepolia',
  '0x91a...e12',
])

const showSearchPanel = computed(
  () => searchFocused.value && recentSearches.value.length > 0,
)

function submitSearch() {
  const keyword = searchKeyword.value.trim()

  if (!keyword) {
    return
  }

  recentSearches.value = [
    keyword,
    ...recentSearches.value.filter((item) => item !== keyword),
  ].slice(0, 5)
}

function applyRecentSearch(keyword: string) {
  searchKeyword.value = keyword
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
      class="flex h-16 items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/72 px-4 shadow-soft backdrop-blur-md sm:px-5"
    >
      <div class="flex min-w-0 items-center gap-3">
        <button
          type="button"
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted lg:hidden"
          @click="emit('toggleSidebar')"
        >
          <span class="text-lg leading-none">&#8801;</span>
        </button>

        <div class="min-w-0">
          <p class="text-xs uppercase tracking-[0.18em] text-muted">{{ consoleLabel }}</p>
          <h1 class="truncate text-lg font-semibold text-text">{{ title }}</h1>
        </div>
      </div>

      <div class="hidden items-center gap-3 md:flex">
        <div class="relative">
          <div
            class="flex items-center rounded-xl border border-border bg-surface/80 transition-all duration-200"
            :class="searchFocused ? 'w-80 shadow-soft' : 'w-64'"
          >
            <input
              v-model="searchKeyword"
              type="text"
              :placeholder="searchPlaceholder"
              class="w-full bg-transparent px-3 py-2 text-sm text-text outline-none placeholder:text-muted"
              @focus="searchFocused = true"
              @blur="handleBlur"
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
            class="absolute left-0 right-0 top-[calc(100%+10px)] rounded-2xl border border-border bg-surface/95 p-3 shadow-soft backdrop-blur"
          >
            <div class="mb-2 flex items-center justify-between px-1">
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

            <div class="space-y-1">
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
          </div>
        </div>

        <button
          type="button"
          class="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
          @click="emit('toggleSidebarCollapsed')"
        >
          {{ sidebarCollapsed ? 'Expand' : 'Collapse' }}
        </button>
        <button
          type="button"
          class="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
          @click="emit('toggleTheme')"
        >
          {{ themeLabel }}
        </button>
        <div class="flex overflow-hidden rounded-xl border border-border bg-surface">
          <button
            v-for="item in languageOptions"
            :key="item.value"
            type="button"
            class="px-3 py-2 text-sm transition-colors"
            :class="
              currentLocale === item.value
                ? 'bg-primary text-primary-foreground'
                : 'text-muted hover:bg-surface-muted hover:text-text'
            "
            @click="emit('changeLocale', item.value)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
