import { computed, onBeforeUnmount, onMounted, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import { consoleRoutes } from '../router/routes'
import { useAppStore } from '../stores/app'
import { useAuthStore } from '../stores/auth'

import type { AppLocale } from '../stores/app'

export function useConsoleLayout() {
  const route = useRoute()
  const appStore = useAppStore()
  const authStore = useAuthStore()
  const { t } = useI18n()

  const navigationItems = computed(() =>
    consoleRoutes
      .filter((item) => {
        const meta = item.meta as { navLabelKey?: string; requiredPermissions?: string[] } | undefined
        if (!meta?.navLabelKey) {
          return false
        }

        return authStore.hasAnyPermission(meta.requiredPermissions || [])
      })
      .map((item) => {
        const meta = item.meta as { navLabelKey?: string } | undefined

        return {
          to: item.path ? `/${item.path}` : '/',
          label: t(meta?.navLabelKey || ''),
          match: String(item.name),
        }
      }),
  )

  const pageTitle = computed(() => {
    const meta = route.meta as { titleKey?: string }
    return typeof meta.titleKey === 'string' ? t(meta.titleKey) : 'ChainSentinel'
  })

  const themeLabel = computed(() =>
    appStore.theme === 'light' ? t('common.lightMode') : t('common.darkMode'),
  )

  const languageOptions: Array<{ label: string; value: AppLocale }> = [
    { label: '中文', value: 'zh-CN' },
    { label: 'EN', value: 'en-US' },
  ]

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

  watchEffect(() => {
    if (typeof document === 'undefined') {
      return
    }

    document.title = `${pageTitle.value} | ChainSentinel`
  })

  return {
    appStore,
    authStore,
    navigationItems,
    pageTitle,
    themeLabel,
    languageOptions,
    t,
  }
}
