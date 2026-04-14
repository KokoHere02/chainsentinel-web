import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { getApiErrorMessage, getHealthStatus, runScanner } from '../api'

import type { HealthStatus, RunScannerResult } from '../types'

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
  const { t } = useI18n()

  const loadingHealth = ref(false)
  const runningScanner = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')

  const health = ref<HealthStatus | null>(null)
  const latestScanResult = ref<RunScannerResult | null>(null)
  const scanHistory = ref<ScannerHistoryItem[]>([])

  const scannerMode = ref<ScannerMode>('incremental')
  const scannerTimesInput = ref('1')

  const scannerModeOptions = computed(() => [
    { label: t('healthScanner.incrementalMode'), value: 'incremental' },
    { label: t('healthScanner.fullMode'), value: 'full' },
  ])

  const parsedTimes = computed(() => {
    const parsed = Number.parseInt(scannerTimesInput.value, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 1
    }

    return parsed
  })

  async function fetchHealthStatus() {
    loadingHealth.value = true
    errorMessage.value = ''

    try {
      health.value = await getHealthStatus()
    } catch (error) {
      errorMessage.value = getApiErrorMessage(error, t('healthScanner.healthLoadFailed'))
    } finally {
      loadingHealth.value = false
    }
  }

  async function triggerScanner() {
    runningScanner.value = true
    errorMessage.value = ''
    successMessage.value = ''
    const requestStartedAt = new Date().toISOString()

    try {
      const result = await runScanner({
        times: parsedTimes.value,
        full: scannerMode.value === 'full',
      })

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
      await fetchHealthStatus()
    } catch (error) {
      const message = getApiErrorMessage(error, t('healthScanner.runFailed'))
      errorMessage.value = message
      appendHistory({
        id: `${Date.now()}-failed`,
        mode: scannerMode.value,
        times: parsedTimes.value,
        executedAt: requestStartedAt,
        success: false,
        message,
      })
    } finally {
      runningScanner.value = false
    }
  }

  function getHealthStatusClass(status: string) {
    const normalized = status.trim().toUpperCase()

    if (normalized === 'UP' || normalized === 'HEALTHY' || normalized === 'OK') {
      return 'text-emerald-600'
    }

    if (normalized === 'DEGRADED' || normalized === 'WARN' || normalized === 'WARNING') {
      return 'text-amber-600'
    }

    if (normalized === 'DOWN' || normalized === 'FAIL' || normalized === 'ERROR') {
      return 'text-rose-600'
    }

    return 'text-slate-500'
  }

  function formatFallbackValue(value: unknown) {
    if (value === null || value === undefined || value === '') {
      return '--'
    }

    return String(value)
  }

  function formatDateTime(value: unknown) {
    if (value === null || value === undefined || value === '') {
      return '--'
    }

    const text = String(value)
    const date = new Date(text)

    if (Number.isNaN(date.getTime())) {
      return text
    }

    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date)
  }

  function onScannerModeModelChange(value: string) {
    scannerMode.value = value === 'full' ? 'full' : 'incremental'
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
    if (!item.success) {
      return item.message || t('healthScanner.runFailed')
    }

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
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(scanHistory.value))
  }

  function restoreHistory() {
    if (typeof window === 'undefined') {
      return
    }

    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) {
      return
    }

    try {
      const parsed = JSON.parse(raw) as ScannerHistoryItem[]
      if (Array.isArray(parsed)) {
        scanHistory.value = parsed.slice(0, HISTORY_MAX_ITEMS)
      }
    } catch {
      scanHistory.value = []
    }
  }

  onMounted(() => {
    restoreHistory()
    void fetchHealthStatus()
  })

  return {
    t,
    loadingHealth,
    runningScanner,
    errorMessage,
    successMessage,
    health,
    latestScanResult,
    scanHistory,
    scannerMode,
    scannerTimesInput,
    scannerModeOptions,
    parsedTimes,
    fetchHealthStatus,
    triggerScanner,
    getHealthStatusClass,
    getHistoryStatusText,
    getHistoryStatusClass,
    getHistoryModeText,
    getHistoryDetailText,
    formatFallbackValue,
    formatDateTime,
    onScannerModeModelChange,
  }
}
