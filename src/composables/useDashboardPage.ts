import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  dashboardChannelStatuses,
  dashboardRecentEvents,
  dashboardRuleCoverage,
} from '../mocks/dashboard'
export function useDashboardPage() {
  const { t } = useI18n()

  const stats = computed(() => [
    {
      label: t('dashboard.alertsToday'),
      value: '1,284',
      hint: t('dashboard.alertsTodayHint'),
      tone: 'text-emerald-600',
    },
    {
      label: t('dashboard.criticalAlerts'),
      value: '32',
      hint: t('dashboard.criticalAlertsHint'),
      tone: 'text-rose-600',
    },
    {
      label: t('dashboard.activeRules'),
      value: '126',
      hint: t('dashboard.activeRulesHint'),
      tone: 'text-muted',
    },
    {
      label: t('dashboard.onlineChannels'),
      value: '8',
      hint: t('dashboard.onlineChannelsHint'),
      tone: 'text-sky-600',
    },
  ])

  const severities = computed(() => [
    { label: t('dashboard.critical'), value: '12%', dot: 'bg-rose-500' },
    { label: t('dashboard.high'), value: '21%', dot: 'bg-orange-500' },
    { label: t('dashboard.medium'), value: '38%', dot: 'bg-amber-500' },
    { label: t('dashboard.low'), value: '29%', dot: 'bg-teal-500' },
  ])

  const channelStatuses = computed(() =>
    dashboardChannelStatuses.map((item) => ({
      ...item,
      label: t(item.label),
      value: t(item.value),
      hint: t(item.hint),
    })),
  )

  const recentEvents = computed(() =>
    dashboardRecentEvents.map((item) => ({
      ...item,
      title: t(item.title),
      detail: t(item.detail),
      toneLabel: t(item.toneLabel),
    })),
  )

  const ruleCoverage = computed(() =>
    dashboardRuleCoverage.map((item) => ({
      ...item,
      label: t(item.label),
    })),
  )

  const totalCoverage = computed(() => ruleCoverage.value.reduce((sum, item) => sum + item.value, 0))

  return {
    t,
    stats,
    severities,
    channelStatuses,
    recentEvents,
    ruleCoverage,
    totalCoverage,
  }
}
