import { computed, onBeforeUnmount, onMounted, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import { consoleRoutes } from '../router/routes'
import { useAppStore } from '../stores/app'

export function useConsoleLayout() {
  const route = useRoute()
  const appStore = useAppStore()
  const { t } = useI18n()

  const navigationItems = computed(() =>
    consoleRoutes
      .filter((item) => item.meta.navLabelKey)
      .map((item) => ({
        to: item.path ? `/${item.path}` : '/',
        label: t(item.meta.navLabelKey!),
        match: String(item.name),
      })),
  )

  const pageTitle = computed(() => {
    const titleKey = route.meta.titleKey
    return typeof titleKey === 'string' ? t(titleKey) : 'ChainSentinel'
  })

  const themeLabel = computed(() =>
    appStore.theme === 'light' ? t('common.lightMode') : t('common.darkMode'),
  )

  const languageOptions = [
    { label: '中文', value: 'zh-CN' },
    { label: 'EN', value: 'en-US' },
  ] as const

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
    navigationItems,
    pageTitle,
    themeLabel,
    languageOptions,
    t,
  }
}
