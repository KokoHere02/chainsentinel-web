import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { i18n } from '../i18n'

const desktopBreakpoint = 1024
const themeStorageKey = 'chainsentinel-theme'
const localeStorageKey = 'chainsentinel-locale'
const sidebarCollapsedStorageKey = 'chainsentinel-sidebar-collapsed'

export type AppTheme = 'light' | 'dark'
export type AppLocale = 'zh-CN' | 'en-US'

export const useAppStore = defineStore('app', () => {
  const sidebarOpen = ref(true)
  const sidebarCollapsed = ref(false)
  const theme = ref<AppTheme>('light')
  const locale = ref<AppLocale>('zh-CN')

  const isDesktop = computed(() => {
    if (typeof window === 'undefined') {
      return true
    }

    return window.innerWidth >= desktopBreakpoint
  })

  function applyTheme(nextTheme: AppTheme) {
    if (typeof document === 'undefined') {
      return
    }

    document.documentElement.classList.toggle('dark', nextTheme === 'dark')
    document.documentElement.dataset.theme = nextTheme
  }

  function applyLocale(nextLocale: AppLocale) {
    i18n.global.locale.value = nextLocale

    if (typeof document !== 'undefined') {
      document.documentElement.lang = nextLocale
    }
  }

  function setTheme(nextTheme: AppTheme) {
    theme.value = nextTheme
    applyTheme(nextTheme)

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(themeStorageKey, nextTheme)
    }
  }

  function toggleTheme() {
    setTheme(theme.value === 'light' ? 'dark' : 'light')
  }

  function setLocale(nextLocale: AppLocale) {
    locale.value = nextLocale
    applyLocale(nextLocale)

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(localeStorageKey, nextLocale)
    }
  }

  function initializePreferences() {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem(themeStorageKey) as AppTheme | null
      const savedLocale = localStorage.getItem(localeStorageKey) as AppLocale | null
      const savedSidebarCollapsed = localStorage.getItem(sidebarCollapsedStorageKey)

      if (savedTheme === 'light' || savedTheme === 'dark') {
        theme.value = savedTheme
      } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        theme.value = 'dark'
      }

      if (savedLocale === 'zh-CN' || savedLocale === 'en-US') {
        locale.value = savedLocale
      }

      if (savedSidebarCollapsed === 'true' || savedSidebarCollapsed === 'false') {
        sidebarCollapsed.value = savedSidebarCollapsed === 'true'
      }
    }

    applyTheme(theme.value)
    applyLocale(locale.value)
  }

  function toggleSidebar() {
    sidebarOpen.value = !sidebarOpen.value
  }

  function openSidebar() {
    sidebarOpen.value = true
  }

  function closeSidebar() {
    sidebarOpen.value = false
  }

  function toggleSidebarCollapsed() {
    sidebarCollapsed.value = !sidebarCollapsed.value

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(sidebarCollapsedStorageKey, String(sidebarCollapsed.value))
    }
  }

  return {
    sidebarOpen,
    sidebarCollapsed,
    isDesktop,
    theme,
    locale,
    initializePreferences,
    setTheme,
    toggleTheme,
    setLocale,
    toggleSidebar,
    toggleSidebarCollapsed,
    openSidebar,
    closeSidebar,
  }
})
