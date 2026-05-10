import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  evaluatePriceRules,
  executeApi,
  getHealthLiveness,
  getHealthReadiness,
  getHealthStatus,
  getPricePullTargets,
  getPriceProviderConfigs,
  getPriceTickAggregate,
  getPriceTicks,
  getPriceWsStatus,
  getRuleHitStats,
  refreshPriceRuntimeConfig,
  refreshPriceWsRuntimeConfig,
  retryInternalAlert,
  retryFailedAlerts,
  runScanner,
} from '../api'
import { useAppStore } from '../stores/app'

import type {
  BatchRetryAlertsResult,
  HealthStatus,
  PriceTick,
  PriceTickAggregateItem,
  PriceStreamProviderStatus,
  RefreshRuntimeConfigResult,
  RuleHitStatItem,
  RunScannerResult,
} from '../types'
import { formatDateTime as formatDateTimeByLocale, formatNumber, formatPercent } from '../utils/formatters'

type ScannerMode = 'incremental' | 'full'
type ScannerHistoryItem = {
  id: string
  mode: ScannerMode
  times: number
  executedAt: string
  success: boolean
  insertedCount?: number
  createdCount?: number
  message?: string
}

const HISTORY_STORAGE_KEY = 'chainsentinel:scanner-history'
const HISTORY_MAX_ITEMS = 20

export function useHealthScannerPage() {
  const { t, locale } = useI18n()
  const appStore = useAppStore()
  const toastSourceLabel = t('toastSources.healthScanner')

  const loadingHealth = ref(false)
  const runningScanner = ref(false)
  const refreshingPriceConfig = ref(false)
  const refreshingPriceWsConfig = ref(false)
  const retryingFailedAlerts = ref(false)
  const retryingSingleInternalAlert = ref(false)
  const evaluatingPriceRules = ref(false)
  const loadingRuleHitStats = ref(false)
  const loadingPriceTicks = ref(false)
  const loadingPriceTickAggregate = ref(false)
  const loadingPriceWsStatus = ref(false)

  const errorMessage = ref('')
  const successMessage = ref('')
  const internalErrorMessage = ref('')
  const internalSuccessMessage = ref('')

  const health = ref<HealthStatus | null>(null)
  const readiness = ref<HealthStatus | null>(null)
  const liveness = ref<HealthStatus | null>(null)
  const latestScanResult = ref<RunScannerResult | null>(null)
  const scanHistory = ref<ScannerHistoryItem[]>([])
  const batchRetryResult = ref<BatchRetryAlertsResult | null>(null)
  const priceRuntimeRefreshResult = ref<RefreshRuntimeConfigResult | null>(null)
  const priceWsRuntimeRefreshResult = ref<RefreshRuntimeConfigResult | null>(null)
  const priceRuleEvaluateResult = ref<RunScannerResult | null>(null)
  const ruleHitStats = ref<RuleHitStatItem[]>([])
  const priceTicks = ref<PriceTick[]>([])
  const priceTickAggregate = ref<PriceTickAggregateItem[]>([])
  const priceWsStatus = ref<PriceStreamProviderStatus[]>([])
  const retryInternalAlertResult = ref<unknown>(null)
  const configuredInstIds = ref<string[]>([])
  const configuredProviders = ref<string[]>([])

  const scannerMode = ref<ScannerMode>('incremental')
  const scannerTimesInput = ref('1')
  const retryFailedLimitInput = ref('100')
  const retryInternalAlertIdInput = ref('')
  const priceQueryForm = ref({
    provider: '',
    instId: '',
    from: '',
    to: '',
    limit: '20',
    bucketMs: '60000',
  })

  const scannerModeOptions = computed(() => [
    { label: t('healthScanner.incrementalMode'), value: 'incremental' },
    { label: t('healthScanner.fullMode'), value: 'full' },
  ])
  const priceInstIdOptions = computed(() => {
    const values = new Set<string>()
    for (const instId of configuredInstIds.value) {
      const next = instId.trim()
      if (next) values.add(next)
    }
    for (const row of priceTicks.value) {
      const next = String(row.instId || '').trim()
      if (next) values.add(next)
    }

    const options = Array.from(values)
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ label: value, value }))

    return [{ label: t('healthScanner.internalPriceInstAll'), value: '' }, ...options]
  })
  const priceProviderOptions = computed(() => {
    const values = new Set<string>()
    for (const provider of configuredProviders.value) {
      const next = provider.trim()
      if (next) values.add(next)
    }
    for (const row of priceTicks.value) {
      const next = String(row.providerName || '').trim()
      if (next) values.add(next)
    }
    for (const row of priceWsStatus.value) {
      const next = String(row.provider || '').trim()
      if (next) values.add(next)
    }

    const options = Array.from(values)
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ label: value, value }))

    return [{ label: t('healthScanner.internalPriceProviderAll'), value: '' }, ...options]
  })

  const parsedTimes = computed(() => {
    const parsed = Number.parseInt(scannerTimesInput.value, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 1
    }
    return parsed
  })
  const parsedRetryFailedLimit = computed(() => {
    const parsed = Number.parseInt(retryFailedLimitInput.value, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 100
    }
    return parsed
  })
  const parsedRetryInternalAlertId = computed(() => {
    const parsed = Number.parseInt(retryInternalAlertIdInput.value, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return null
    }
    return parsed
  })

  function formatLocalizedNumber(value: unknown, options: Intl.NumberFormatOptions = {}) {
    return formatNumber(value, { locale: locale.value, ...options })
  }

  async function fetchHealthStatus() {
    loadingHealth.value = true
    errorMessage.value = ''
    await executeApi({
      request: () =>
        Promise.all([
          getHealthStatus(),
          getHealthReadiness(),
          getHealthLiveness(),
        ]),
      fallbackMessage: t('healthScanner.healthLoadFailed'),
      onSuccess: ([healthData, readinessData, livenessData]) => {
        health.value = healthData
        readiness.value = readinessData
        liveness.value = livenessData
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        loadingHealth.value = false
      },
    })
  }

  async function triggerScanner() {
    runningScanner.value = true
    errorMessage.value = ''
    successMessage.value = ''
    const requestStartedAt = new Date().toISOString()

    await executeApi({
      request: () =>
        runScanner({
          times: parsedTimes.value,
          full: scannerMode.value === 'full',
        }),
      fallbackMessage: t('healthScanner.runFailed'),
      onSuccess: async (result) => {
        latestScanResult.value = result
        appendHistory({
          id: `${Date.now()}-ok`,
          mode: scannerMode.value,
          times: parsedTimes.value,
          executedAt: result.executedAt || requestStartedAt,
          success: true,
          insertedCount: result.insertedCount,
          createdCount: result.createdCount,
        })
        successMessage.value = t('healthScanner.runSuccess')
        appStore.pushToast(successMessage.value, 'success', 3200, toastSourceLabel)
        await fetchHealthStatus()
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
        appendHistory({
          id: `${Date.now()}-failed`,
          mode: scannerMode.value,
          times: parsedTimes.value,
          executedAt: requestStartedAt,
          success: false,
          message,
        })
      },
      onFinally: () => {
        runningScanner.value = false
      },
    })
  }

  async function runRefreshPriceConfig() {
    refreshingPriceConfig.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''
    await executeApi({
      request: () => refreshPriceRuntimeConfig(),
      fallbackMessage: t('healthScanner.internalRefreshPriceConfigFailed'),
      onSuccess: (data) => {
        priceRuntimeRefreshResult.value = data
        internalSuccessMessage.value = t('healthScanner.internalRefreshPriceConfigSuccess')
        appStore.pushToast(internalSuccessMessage.value, 'success', 3200, toastSourceLabel)
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        refreshingPriceConfig.value = false
      },
    })
  }

  async function runRefreshPriceWsConfig() {
    refreshingPriceWsConfig.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''
    await executeApi({
      request: () => refreshPriceWsRuntimeConfig(),
      fallbackMessage: t('healthScanner.internalRefreshPriceWsConfigFailed'),
      onSuccess: (data) => {
        priceWsRuntimeRefreshResult.value = data
        internalSuccessMessage.value = t('healthScanner.internalRefreshPriceWsConfigSuccess')
        appStore.pushToast(internalSuccessMessage.value, 'success', 3200, toastSourceLabel)
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        refreshingPriceWsConfig.value = false
      },
    })
  }

  async function runRetryFailedAlerts() {
    retryingFailedAlerts.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''
    await executeApi({
      request: () => retryFailedAlerts(parsedRetryFailedLimit.value),
      fallbackMessage: t('healthScanner.internalRetryFailedFailed'),
      onSuccess: async (data) => {
        batchRetryResult.value = data
        internalSuccessMessage.value = t('healthScanner.internalRetryFailedSuccess')
        appStore.pushToast(internalSuccessMessage.value, 'success', 3200, toastSourceLabel)
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        retryingFailedAlerts.value = false
      },
    })
  }

  async function runEvaluatePriceRules() {
    evaluatingPriceRules.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''
    await executeApi({
      request: () => evaluatePriceRules(),
      fallbackMessage: t('healthScanner.internalEvaluatePriceRulesFailed'),
      onSuccess: (data) => {
        priceRuleEvaluateResult.value = data
        internalSuccessMessage.value = t('healthScanner.internalEvaluatePriceRulesSuccess')
        appStore.pushToast(internalSuccessMessage.value, 'success', 3200, toastSourceLabel)
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        evaluatingPriceRules.value = false
      },
    })
  }

  async function fetchRuleHitStatsData() {
    loadingRuleHitStats.value = true
    internalErrorMessage.value = ''
    await executeApi({
      request: () => getRuleHitStats(true),
      fallbackMessage: t('healthScanner.internalRuleHitStatsLoadFailed'),
      onSuccess: (data) => {
        ruleHitStats.value = data
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        loadingRuleHitStats.value = false
      },
    })
  }

  async function runRetryInternalAlert() {
    if (parsedRetryInternalAlertId.value === null) {
      internalErrorMessage.value = t('healthScanner.internalRetrySingleValidation')
      internalSuccessMessage.value = ''
      appStore.pushToast(internalErrorMessage.value, 'error', 3200, toastSourceLabel)
      return
    }

    retryingSingleInternalAlert.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''
    await executeApi({
      request: () => retryInternalAlert(parsedRetryInternalAlertId.value as number),
      fallbackMessage: t('healthScanner.internalRetrySingleFailed'),
      onSuccess: async (data) => {
        retryInternalAlertResult.value = data
        internalSuccessMessage.value = t('healthScanner.internalRetrySingleSuccess')
        appStore.pushToast(internalSuccessMessage.value, 'success', 3200, toastSourceLabel)
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        retryingSingleInternalAlert.value = false
      },
    })
  }

  async function fetchPriceTicksData() {
    loadingPriceTicks.value = true
    internalErrorMessage.value = ''
    await executeApi({
      request: () =>
        getPriceTicks({
          provider: priceQueryForm.value.provider.trim() || undefined,
          instId: priceQueryForm.value.instId.trim() || undefined,
          from: Number.parseInt(priceQueryForm.value.from, 10) || undefined,
          to: Number.parseInt(priceQueryForm.value.to, 10) || undefined,
          limit: Number.parseInt(priceQueryForm.value.limit, 10) || undefined,
        }),
      fallbackMessage: t('healthScanner.internalPriceTicksLoadFailed'),
      onSuccess: (data) => {
        priceTicks.value = data
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        loadingPriceTicks.value = false
      },
    })
  }

  async function fetchPriceInstOptions() {
    await executeApi({
      request: () => getPricePullTargets({ enabled: true, limit: 500 }),
      fallbackMessage: '',
      onSuccess: (rows) => {
        configuredInstIds.value = rows
          .map((item) => item.instId.trim())
          .filter((item) => item.length > 0)
      },
    })
  }

  async function fetchPriceProviderOptions() {
    await executeApi({
      request: () => getPriceProviderConfigs({ enabled: true, limit: 500 }),
      fallbackMessage: '',
      onSuccess: (rows) => {
        configuredProviders.value = rows
          .map((item) => item.providerName.trim())
          .filter((item) => item.length > 0)
      },
    })
  }

  async function fetchPriceTickAggregateData() {
    const instId = priceQueryForm.value.instId.trim()
    if (!instId) {
      internalErrorMessage.value = t('healthScanner.internalPriceAggregateValidation')
      appStore.pushToast(internalErrorMessage.value, 'error', 3200, toastSourceLabel)
      return
    }

    loadingPriceTickAggregate.value = true
    internalErrorMessage.value = ''
    await executeApi({
      request: () =>
        getPriceTickAggregate({
          provider: priceQueryForm.value.provider.trim() || undefined,
          instId,
          from: Number.parseInt(priceQueryForm.value.from, 10) || undefined,
          to: Number.parseInt(priceQueryForm.value.to, 10) || undefined,
          bucketMs: Number.parseInt(priceQueryForm.value.bucketMs, 10) || undefined,
          limit: Number.parseInt(priceQueryForm.value.limit, 10) || undefined,
        }),
      fallbackMessage: t('healthScanner.internalPriceAggregateLoadFailed'),
      onSuccess: (data) => {
        priceTickAggregate.value = data
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        loadingPriceTickAggregate.value = false
      },
    })
  }

  async function fetchPriceWsStatusData() {
    loadingPriceWsStatus.value = true
    internalErrorMessage.value = ''
    await executeApi({
      request: () => getPriceWsStatus(),
      fallbackMessage: t('healthScanner.internalPriceWsStatusLoadFailed'),
      onSuccess: (data) => {
        priceWsStatus.value = data
      },
      onError: (message) => {
        internalErrorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        loadingPriceWsStatus.value = false
      },
    })
  }

  function getHealthStatusClass(status: string) {
    const normalized = status.trim().toUpperCase()
    if (normalized === 'UP' || normalized === 'HEALTHY' || normalized === 'OK') return 'text-emerald-600'
    if (normalized === 'DEGRADED' || normalized === 'WARN' || normalized === 'WARNING') return 'text-amber-600'
    if (normalized === 'DOWN' || normalized === 'FAIL' || normalized === 'ERROR' || normalized === 'OUT_OF_SERVICE') return 'text-rose-600'
    return 'text-slate-500'
  }

  function getHealthStatusText(status: unknown) {
    const normalized = String(status || '').trim().toUpperCase()
    if (!normalized) return '--'

    const labelMap: Record<string, string> = {
      UP: 'healthScanner.statusUp',
      HEALTHY: 'healthScanner.statusHealthy',
      OK: 'healthScanner.statusOk',
      DEGRADED: 'healthScanner.statusDegraded',
      WARN: 'healthScanner.statusWarn',
      WARNING: 'healthScanner.statusWarning',
      DOWN: 'healthScanner.statusDown',
      FAIL: 'healthScanner.statusFail',
      ERROR: 'healthScanner.statusError',
      OUT_OF_SERVICE: 'healthScanner.statusOutOfService',
    }

    const key = labelMap[normalized]
    return key ? t(key) : normalized
  }

  function formatFallbackValue(value: unknown) {
    if (value === null || value === undefined || value === '') return '--'
    return String(value)
  }

  function formatDateTime(value: unknown) {
    return formatDateTimeByLocale(value, { locale: locale.value })
  }

  function formatRatePercent(value: unknown) {
    return formatPercent(value, { locale: locale.value, isRatio: false, maximumFractionDigits: 1 })
  }

  function onScannerModeModelChange(value: string) {
    scannerMode.value = value === 'full' ? 'full' : 'incremental'
  }

  function onPriceInstIdModelChange(value: string) {
    priceQueryForm.value.instId = value
  }

  function onPriceProviderModelChange(value: string) {
    priceQueryForm.value.provider = value
  }

  function getHistoryStatusText(item: ScannerHistoryItem) {
    return item.success ? t('healthScanner.historySuccess') : t('healthScanner.historyFailed')
  }

  function getHistoryStatusClass(item: ScannerHistoryItem) {
    return item.success ? 'text-emerald-600' : 'text-rose-600'
  }

  function getHistoryModeText(mode: ScannerMode) {
    return mode === 'full' ? t('healthScanner.fullMode') : t('healthScanner.incrementalMode')
  }

  function getHistoryDetailText(item: ScannerHistoryItem) {
    if (!item.success) return item.message || t('healthScanner.runFailed')
    return t('healthScanner.historyDetailSuccess', {
      inserted: item.insertedCount ?? '--',
      created: item.createdCount ?? '--',
    })
  }

  function appendHistory(item: ScannerHistoryItem) {
    scanHistory.value = [item, ...scanHistory.value].slice(0, HISTORY_MAX_ITEMS)
    persistHistory()
  }

  function persistHistory() {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(scanHistory.value))
  }

  function restoreHistory() {
    if (typeof window === 'undefined') return
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw) as ScannerHistoryItem[]
      if (Array.isArray(parsed)) scanHistory.value = parsed.slice(0, HISTORY_MAX_ITEMS)
    } catch {
      scanHistory.value = []
    }
  }

  onMounted(() => {
    restoreHistory()
    void fetchPriceInstOptions()
    void fetchPriceProviderOptions()
    void fetchHealthStatus()
    void fetchRuleHitStatsData()
    void fetchPriceTicksData()
    void fetchPriceWsStatusData()
  })

  return {
    t,
    loadingHealth,
    runningScanner,
    refreshingPriceConfig,
    refreshingPriceWsConfig,
    retryingFailedAlerts,
    retryingSingleInternalAlert,
    evaluatingPriceRules,
    loadingRuleHitStats,
    loadingPriceTicks,
    loadingPriceTickAggregate,
    loadingPriceWsStatus,
    errorMessage,
    successMessage,
    internalErrorMessage,
    internalSuccessMessage,
    health,
    readiness,
    liveness,
    latestScanResult,
    scanHistory,
    batchRetryResult,
    priceRuntimeRefreshResult,
    priceWsRuntimeRefreshResult,
    priceRuleEvaluateResult,
    ruleHitStats,
    priceTicks,
    priceTickAggregate,
    priceWsStatus,
    retryInternalAlertResult,
    scannerMode,
    scannerTimesInput,
    retryFailedLimitInput,
    retryInternalAlertIdInput,
    priceQueryForm,
    scannerModeOptions,
    priceInstIdOptions,
    priceProviderOptions,
    parsedTimes,
    parsedRetryFailedLimit,
    parsedRetryInternalAlertId,
    fetchHealthStatus,
    triggerScanner,
    runRefreshPriceConfig,
    runRefreshPriceWsConfig,
    runRetryFailedAlerts,
    runEvaluatePriceRules,
    fetchRuleHitStatsData,
    runRetryInternalAlert,
    fetchPriceTicksData,
    fetchPriceTickAggregateData,
    fetchPriceWsStatusData,
    getHealthStatusClass,
    getHealthStatusText,
    getHistoryStatusText,
    getHistoryStatusClass,
    getHistoryModeText,
    getHistoryDetailText,
    formatFallbackValue,
    formatDateTime,
    formatLocalizedNumber,
    formatRatePercent,
    onScannerModeModelChange,
    onPriceInstIdModelChange,
    onPriceProviderModelChange,
  }
}
