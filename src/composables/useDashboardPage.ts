import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  dashboardChannelStatuses,
  dashboardRecentEvents,
  dashboardRuleCoverage,
  dashboardTrendPoints,
} from '../mocks/dashboard'

export function useDashboardPage() {
  const { t } = useI18n()

  const trendPoints = computed(() => dashboardTrendPoints)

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
    })),
  )

  const ruleCoverage = computed(() =>
    dashboardRuleCoverage.map((item) => ({
      ...item,
      label: t(item.label),
    })),
  )

  const maxAlerts = computed(() =>
    Math.max(...trendPoints.value.map((item) => item.alerts), 1),
  )

  const trendPolyline = computed(() =>
    trendPoints.value
      .map((item, index) => {
        const x = (index / Math.max(trendPoints.value.length - 1, 1)) * 100
        const y = 100 - (item.alerts / maxAlerts.value) * 100
        return `${x},${y}`
      })
      .join(' '),
  )

  const criticalPolyline = computed(() =>
    trendPoints.value
      .map((item, index) => {
        const x = (index / Math.max(trendPoints.value.length - 1, 1)) * 100
        const y = 100 - (item.critical / 10) * 100
        return `${x},${y}`
      })
      .join(' '),
  )

  const areaPolyline = computed(() => `0,100 ${trendPolyline.value} 100,100`)

  const totalCoverage = computed(() =>
    ruleCoverage.value.reduce((sum, item) => sum + item.value, 0),
  )

  return {
    t,
    stats,
    severities,
    trendPoints,
    trendPolyline,
    criticalPolyline,
    areaPolyline,
    channelStatuses,
    recentEvents,
    ruleCoverage,
    totalCoverage,
  }
}
