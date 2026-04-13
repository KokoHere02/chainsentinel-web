import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { getHealthStatus, runScanner } from '../api'

import type { HealthStatus, RunScannerResult } from '../types'

type ScannerMode = 'incremental' | 'full'

export function useHealthScannerPage() {
  const { t } = useI18n()

  const loadingHealth = ref(false)
  const runningScanner = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')

  const health = ref<HealthStatus | null>(null)
  const latestScanResult = ref<RunScannerResult | null>(null)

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
      errorMessage.value = error instanceof Error ? error.message : t('healthScanner.healthLoadFailed')
    } finally {
      loadingHealth.value = false
    }
  }

  async function triggerScanner() {
    runningScanner.value = true
    errorMessage.value = ''
    successMessage.value = ''

    try {
      const result = await runScanner({
        times: parsedTimes.value,
        full: scannerMode.value === 'full',
      })

      latestScanResult.value = result
      successMessage.value = t('healthScanner.runSuccess')
      await fetchHealthStatus()
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : t('healthScanner.runFailed')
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

  onMounted(() => {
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
    scannerMode,
    scannerTimesInput,
    scannerModeOptions,
    parsedTimes,
    fetchHealthStatus,
    triggerScanner,
    getHealthStatusClass,
    formatFallbackValue,
    formatDateTime,
    onScannerModeModelChange,
  }
}
