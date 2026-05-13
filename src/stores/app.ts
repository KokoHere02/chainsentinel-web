import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { i18n } from '../i18n'

const desktopBreakpoint = 1024
const themeStorageKey = 'chainsentinel-theme'
const localeStorageKey = 'chainsentinel-locale'
const sidebarCollapsedStorageKey = 'chainsentinel-sidebar-collapsed'
const MAX_VISIBLE_TOASTS = 3

export type AppTheme = 'light' | 'dark'
export type AppLocale = 'zh-CN' | 'en-US'
export type AppToastTone = 'info' | 'success' | 'error'

export type AppHeaderSectionOption = {
  label: string
  value: string
}

export type AppToastItem = {
  id: number
  message: string
  tone: AppToastTone
  durationMs: number
  createdAt: number
  sourceLabel?: string
}

type ToastTimeoutHandle = ReturnType<typeof window.setTimeout>

const TOAST_DEDUPE_WINDOW_MS = 1800

export const useAppStore = defineStore('app', () => {
  const sidebarOpen = ref(true)
  const sidebarCollapsed = ref(false)
  const theme = ref<AppTheme>('dark')
  const locale = ref<AppLocale>('zh-CN')
  const toasts = ref<AppToastItem[]>([])
  const headerSectionOptions = ref<AppHeaderSectionOption[]>([])
  const headerSectionValue = ref('')
  let toastIdSeed = 0
  const toastTimeouts = new Map<number, ToastTimeoutHandle>()
  const latestToastByKey = new Map<string, { id: number; createdAt: number }>()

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

  function removeToast(id: number) {
    const timeoutHandle = toastTimeouts.get(id)
    if (timeoutHandle) {
      window.clearTimeout(timeoutHandle)
      toastTimeouts.delete(id)
    }

    toasts.value = toasts.value.filter((item) => item.id !== id)
  }

  function buildToastKey(message: string, tone: AppToastTone) {
    return `${tone}::${message.trim()}`
  }

  function pushToast(
    message: string,
    tone: AppToastTone = 'info',
    durationMs = 3200,
    sourceLabel?: string,
  ) {
    const normalizedMessage = message.trim()
    if (!normalizedMessage) {
      return 0
    }

    const now = Date.now()
    const toastKey = buildToastKey(normalizedMessage, tone)
    const currentVisibleToast = toasts.value.find(
      (item) => item.message === normalizedMessage && item.tone === tone,
    )

    if (currentVisibleToast) {
      const refreshedToast = {
        ...currentVisibleToast,
        durationMs,
        createdAt: now,
        sourceLabel: sourceLabel || currentVisibleToast.sourceLabel,
      }
      toasts.value = toasts.value.map((item) => (item.id === currentVisibleToast.id ? refreshedToast : item))
      latestToastByKey.set(toastKey, { id: currentVisibleToast.id, createdAt: now })

      const existingTimeout = toastTimeouts.get(currentVisibleToast.id)
      if (existingTimeout) {
        window.clearTimeout(existingTimeout)
      }

      if (typeof window !== 'undefined' && durationMs > 0) {
        const timeoutHandle = window.setTimeout(() => {
          removeToast(currentVisibleToast.id)
        }, durationMs)
        toastTimeouts.set(currentVisibleToast.id, timeoutHandle)
      }

      return currentVisibleToast.id
    }

    const previousToast = latestToastByKey.get(toastKey)
    if (previousToast && now - previousToast.createdAt < TOAST_DEDUPE_WINDOW_MS) {
      return previousToast.id
    }

    const id = ++toastIdSeed
    toasts.value = [
      ...toasts.value,
      { id, message: normalizedMessage, tone, durationMs, createdAt: now, sourceLabel },
    ]
    latestToastByKey.set(toastKey, { id, createdAt: now })

    if (toasts.value.length > MAX_VISIBLE_TOASTS) {
      const overflowToasts = toasts.value.slice(0, toasts.value.length - MAX_VISIBLE_TOASTS)
      for (const toast of overflowToasts) {
        removeToast(toast.id)
      }
    }

    if (typeof window !== 'undefined' && durationMs > 0) {
      const timeoutHandle = window.setTimeout(() => {
        removeToast(id)
      }, durationMs)
      toastTimeouts.set(id, timeoutHandle)
    }

    return id
  }

  function setHeaderSections(options: AppHeaderSectionOption[], value = '') {
    headerSectionOptions.value = options
    headerSectionValue.value = value || options[0]?.value || ''
  }

  function setHeaderSectionValue(value: string) {
    headerSectionValue.value = value
  }

  function clearHeaderSections() {
    headerSectionOptions.value = []
    headerSectionValue.value = ''
  }

  return {
    sidebarOpen,
    sidebarCollapsed,
    isDesktop,
    theme,
    locale,
    toasts,
    headerSectionOptions,
    headerSectionValue,
    initializePreferences,
    setTheme,
    toggleTheme,
    setLocale,
    toggleSidebar,
    toggleSidebarCollapsed,
    openSidebar,
    closeSidebar,
    pushToast,
    removeToast,
    setHeaderSections,
    setHeaderSectionValue,
    clearHeaderSections,
  }
})
