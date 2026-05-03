import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  executeApi,
  getDashboardAlertsRecent,
  getDashboardAlertsSummary,
  getDashboardBackfillSummary,
  getDashboardBackfillTasks,
  getDashboardHealth,
  getDashboardOverview,
  getDashboardPriceSummary,
} from '../api'
import { useAppStore } from '../stores/app'

import type {
  DashboardAlertsRecentItem,
  DashboardAlertsSummary,
  DashboardBackfillSummaryResponse,
  DashboardBackfillTaskItem,
  DashboardBackfillTasksResponse,
  DashboardHealthSummary,
  DashboardOverview,
  DashboardPriceSummaryItem,
} from '../types'

const DEFAULT_PRICE_WINDOW = '24h'
const DEFAULT_PRICE_LIMIT = 8
const DEFAULT_RECENT_ALERT_LIMIT = 8
const DEFAULT_TOP_RULES = 6
const DEFAULT_BACKFILL_TASK_LIMIT = 8

type DashboardStatItem = {
  label: string
  value: number
  hint: string
  tone: string
}

type DashboardSeverityItem = {
  label: string
  value: number
  dot: string
}

type DashboardRecentEventItem = {
  id: number
  time: string
  title: string
  detail: string
  toneLabel: string
}

type DashboardRuleCoverageItem = {
  label: string
  value: number
  tone: string
}

type DashboardPriceItem = {
  instId: string
  latestPrice: number | null
  baselinePrice: number | null
  changePct: number | null
  latestQuoteTs: number | null
}

type DashboardBackfillSummaryItem = {
  key: string
  label: string
  value: number
}

type DashboardBackfillTaskRow = {
  taskId: string
  status: string
  instId: string
  bar: string
  fromTs: number | null
  toTs: number | null
  submittedAt: string
  finishedAt: string
  error: string
}

type DashboardTickIngestSummary = {
  queueFillRatio: number | null
  queueSize: number | null
  queueCapacity: number | null
  highWatermark: number | null
  flushing: boolean
  status: string
  reasons: string[]
}

function toNumber(value: unknown) {
  const num = typeof value === 'number' ? value : Number.parseFloat(String(value))
  return Number.isFinite(num) ? num : null
}

function toTs(value: unknown) {
  const num = typeof value === 'number' ? value : Number.parseInt(String(value), 10)
  return Number.isFinite(num) ? num : null
}

function toText(value: unknown) {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return ''
}

function readList<T>(value: T[] | { content?: T[]; items?: T[]; list?: T[]; records?: T[] }) {
  if (Array.isArray(value)) return value
  return value.content || value.items || value.list || value.records || []
}

function severityTone(severity: string) {
  const normalized = severity.trim().toUpperCase()
  if (normalized === 'CRITICAL') return 'bg-rose-500'
  if (normalized === 'HIGH') return 'bg-orange-500'
  if (normalized === 'MEDIUM') return 'bg-amber-500'
  return 'bg-teal-500'
}

function coverageTone(index: number) {
  const tones = ['bg-sky-500', 'bg-teal-500', 'bg-amber-500', 'bg-rose-500', 'bg-indigo-500', 'bg-cyan-500']
  return tones[index % tones.length]
}

export function useDashboardPage() {
  const { t } = useI18n()
  const appStore = useAppStore()
  const toastSourceLabel = t('toastSources.dashboard')

  const loading = ref(false)
  const errorMessage = ref('')

  const overview = ref<DashboardOverview | null>(null)
  const health = ref<DashboardHealthSummary | null>(null)
  const alertsSummary = ref<DashboardAlertsSummary | null>(null)
  const recentAlerts = ref<DashboardAlertsRecentItem[]>([])
  const priceSummary = ref<DashboardPriceSummaryItem[]>([])
  const backfillSummary = ref<DashboardBackfillSummaryResponse | null>(null)
  const backfillTasks = ref<DashboardBackfillTaskItem[]>([])

  const stats = computed<DashboardStatItem[]>(() => {
    const overviewValue = overview.value
    const healthValue = health.value
    return [
      {
        label: t('dashboard.alertsToday'),
        value: overviewValue?.todayAlertCount ?? 0,
        hint: t('dashboard.alertsTodayHint'),
        tone: 'text-emerald-600',
      },
      {
        label: t('dashboard.criticalAlerts'),
        value: overviewValue?.todayHighSeverityAlertCount ?? 0,
        hint: t('dashboard.criticalAlertsHint'),
        tone: 'text-rose-600',
      },
      {
        label: t('dashboard.activeRules'),
        value: overviewValue?.enabledRuleCount ?? 0,
        hint: t('dashboard.activeRulesHint'),
        tone: 'text-muted',
      },
      {
        label: t('dashboard.onlineChannels'),
        value: healthValue?.connectedProviders ?? 0,
        hint: t('dashboard.onlineChannelsHint', {
          connected: healthValue?.connectedProviders ?? 0,
          total: healthValue?.totalProviders ?? 0,
        }),
        tone: 'text-sky-600',
      },
    ]
  })

  const severities = computed<DashboardSeverityItem[]>(() => {
    const list = alertsSummary.value?.severities || []
    if (list.length === 0) {
      return [
        { label: t('dashboard.critical'), value: 0, dot: 'bg-rose-500' },
        { label: t('dashboard.high'), value: 0, dot: 'bg-orange-500' },
        { label: t('dashboard.medium'), value: 0, dot: 'bg-amber-500' },
        { label: t('dashboard.low'), value: 0, dot: 'bg-teal-500' },
      ]
    }

    return list
      .slice()
      .sort((a, b) => b.total - a.total)
      .map((item) => ({
        label: t(`dashboard.${item.severity.toLowerCase()}`),
        value: item.total,
        dot: severityTone(item.severity),
      }))
  })

  const recentEvents = computed<DashboardRecentEventItem[]>(() =>
    recentAlerts.value.map((item) => {
      const severity = (item.severity || 'LOW').toUpperCase()
      const time = item.createdAt || item.sentAt || ''
      return {
        id: item.id,
        time,
        title: t('dashboard.alertItemTitle', {
          id: item.id,
          ruleId: item.ruleId ?? '--',
        }),
        detail: item.lastError || t('dashboard.alertItemDetail', { status: item.sendStatus || '--' }),
        toneLabel: t(`dashboard.${severity.toLowerCase()}`),
      }
    }),
  )

  const ruleCoverage = computed<DashboardRuleCoverageItem[]>(() => {
    const rows = alertsSummary.value?.topByRule || []
    return rows.map((item, index) => ({
      label: item.ruleName || `Rule#${item.ruleId}`,
      value: item.total,
      tone: coverageTone(index),
    }))
  })

  const totalCoverage = computed(() => ruleCoverage.value.reduce((sum, item) => sum + item.value, 0))

  const priceSummaryRows = computed<DashboardPriceItem[]>(() =>
    priceSummary.value.map((item) => ({
      instId: item.instId,
      latestPrice: toNumber(item.latestPrice),
      baselinePrice: toNumber(item.baselinePrice),
      changePct: toNumber(item.changePct),
      latestQuoteTs: toTs(item.latestQuoteTs),
    })),
  )

  const backfillSummaryItems = computed<DashboardBackfillSummaryItem[]>(() => {
    const source = backfillSummary.value
    const aggregate = new Map<string, number>()

    if (!source) return []

    if (Array.isArray(source)) {
      for (const item of source) {
        const key = toText(item.status || item.key || 'unknown').toLowerCase()
        const value = toNumber(item.total ?? item.count ?? item.value)
        if (!key || value === null) continue
        aggregate.set(key, (aggregate.get(key) || 0) + value)
      }
    } else {
      for (const [key, rawValue] of Object.entries(source)) {
        const value = toNumber(rawValue)
        if (value === null) continue
        aggregate.set(key.toLowerCase(), value)
      }
    }

    const order = ['running', 'queued', 'succeeded', 'failed', 'total']
    return Array.from(aggregate.entries())
      .sort((a, b) => {
        const ai = order.indexOf(a[0])
        const bi = order.indexOf(b[0])
        if (ai === -1 && bi === -1) return a[0].localeCompare(b[0])
        if (ai === -1) return 1
        if (bi === -1) return -1
        return ai - bi
      })
      .map(([key, value]) => {
        const labelKey = `dashboard.backfillStatus.${key}`
        const fallback = key.toUpperCase()
        const translated = t(labelKey)
        return {
          key,
          label: translated === labelKey ? fallback : translated,
          value,
        }
      })
  })

  const backfillTaskRows = computed<DashboardBackfillTaskRow[]>(() =>
    backfillTasks.value.map((item, index) => ({
      taskId: item.taskId || `task-${index + 1}`,
      status: toText(item.status || '--'),
      instId: toText(item.instId || '--'),
      bar: toText(item.bar || '--'),
      fromTs: toTs(item.fromTs),
      toTs: toTs(item.toTs),
      submittedAt: toText(item.submittedAt || '--'),
      finishedAt: toText(item.finishedAt || '--'),
      error: toText(item.error || ''),
    })),
  )

  const tickIngestSummary = computed<DashboardTickIngestSummary>(() => {
    const tickIngest = health.value?.tickIngest
    const tickIngestHealth = health.value?.tickIngestHealth

    return {
      queueFillRatio: toNumber(tickIngest?.queueFillRatio),
      queueSize: toNumber(tickIngest?.queueSize),
      queueCapacity: toNumber(tickIngest?.queueCapacity),
      highWatermark: toNumber(tickIngest?.highWatermark),
      flushing: Boolean(tickIngest?.flushing),
      status: toText(tickIngestHealth?.status || 'UNKNOWN'),
      reasons: Array.isArray(tickIngestHealth?.reasons)
        ? tickIngestHealth!.reasons.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        : [],
    }
  })

  async function fetchDashboard() {
    loading.value = true
    errorMessage.value = ''

    await executeApi({
      request: () =>
        Promise.all([
          getDashboardOverview(),
          getDashboardHealth(),
          getDashboardAlertsSummary({ topRules: DEFAULT_TOP_RULES }),
          getDashboardAlertsRecent({ limit: DEFAULT_RECENT_ALERT_LIMIT }),
          getDashboardPriceSummary({ window: DEFAULT_PRICE_WINDOW, limit: DEFAULT_PRICE_LIMIT }),
          getDashboardBackfillSummary(),
          getDashboardBackfillTasks({ page: 0, size: DEFAULT_BACKFILL_TASK_LIMIT }),
        ]),
      fallbackMessage: t('dashboard.loadFailed'),
      onSuccess: ([
        overviewData,
        healthData,
        alertsSummaryData,
        recentAlertsData,
        priceSummaryData,
        backfillSummaryData,
        backfillTasksData,
      ]) => {
        overview.value = overviewData
        health.value = healthData
        alertsSummary.value = alertsSummaryData
        recentAlerts.value = recentAlertsData
        priceSummary.value = priceSummaryData
        backfillSummary.value = backfillSummaryData
        backfillTasks.value = readList(backfillTasksData as DashboardBackfillTasksResponse)
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        loading.value = false
      },
    })
  }

  onMounted(() => {
    void fetchDashboard()
  })

  return {
    t,
    loading,
    errorMessage,
    stats,
    severities,
    recentEvents,
    ruleCoverage,
    totalCoverage,
    priceSummaryRows,
    backfillSummaryItems,
    backfillTaskRows,
    tickIngestSummary,
    fetchDashboard,
  }
}
