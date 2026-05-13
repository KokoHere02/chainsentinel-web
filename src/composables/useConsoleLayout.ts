import { computed, watchEffect } from 'vue'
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
  const { t, locale } = useI18n()

  const routeToGroupKey: Record<string, string> = {
    dashboard: 'overview',
    alerts: 'monitoring',
    events: 'monitoring',
    'monitor-config': 'web3',
    'monitor-rules': 'monitoring',
    'health-scanner': 'monitoring',
    'trade-accounts': 'trading',
    'trade-orders': 'trading',
    'trade-assets': 'trading',
    'trade-audit': 'trading',
    'auth-users': 'personal',
    'auth-audit': 'personal',
    'auth-sessions': 'personal',
  }

  const groupOrder = ['overview', 'monitoring', 'web3', 'trading', 'personal'] as const
  const groupLabels = computed<Record<string, string>>(() => {
    if (locale.value === 'zh-CN') {
      return {
        overview: '看板',
        monitoring: '监控',
        web3: '链上',
        trading: '交易',
        personal: '账户',
      }
    }

    return {
      overview: 'Desk',
      monitoring: 'Monitor',
      web3: 'On-chain',
      trading: 'Trading',
      personal: 'Account',
    }
  })

  const groupedNavigationMap = computed(() => {
    const groups = new Map<string, Array<{ to: string; label: string; match: string }>>()

    consoleRoutes
      .filter((item) => {
        const meta = item.meta as { navLabelKey?: string; requiredPermissions?: string[] } | undefined
        if (!meta?.navLabelKey || !item.name) {
          return false
        }

        return authStore.hasAnyPermission(meta.requiredPermissions || [])
      })
      .forEach((item) => {
        const meta = item.meta as { navLabelKey?: string } | undefined
        const groupKey = routeToGroupKey[String(item.name)] || 'overview'
        const currentItems = groups.get(groupKey) || []

        currentItems.push({
          to: item.path ? `/${item.path}` : '/',
          label: t(meta?.navLabelKey || ''),
          match: String(item.name),
        })

        groups.set(groupKey, currentItems)
      })

    return groups
  })

  const navigationGroups = computed(() =>
    groupOrder
      .map((groupKey) => ({
        key: groupKey,
        label: groupLabels.value[groupKey],
        items: groupedNavigationMap.value.get(groupKey) || [],
      }))
      .filter((group) => group.items.length > 0),
  )

  const primaryNavigationGroups = computed(() =>
    navigationGroups.value.map((group) => ({
      label: group.label,
      value: group.key,
      items: group.items.map((item) => ({
        label: item.label,
        value: item.match,
        to: item.to,
        groupLabel: group.label,
      })),
    })),
  )

  const primaryNavigationOptions = computed(() =>
    primaryNavigationGroups.value.flatMap((group) => group.items),
  )

  const currentPrimaryNavigation = computed(() => {
    const routeName = String(route.name || '')
    return primaryNavigationOptions.value.find((item) => item.value === routeName)?.value || ''
  })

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

  watchEffect(() => {
    if (typeof document === 'undefined') {
      return
    }

    document.title = `${pageTitle.value} | ChainSentinel`
  })

  return {
    appStore,
    authStore,
    primaryNavigationGroups,
    primaryNavigationOptions,
    currentPrimaryNavigation,
    pageTitle,
    headerSectionOptions: computed(() => appStore.headerSectionOptions),
    headerSectionValue: computed(() => appStore.headerSectionValue),
    themeLabel,
    languageOptions,
    t,
  }
}
