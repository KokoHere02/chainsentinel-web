import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { executeApi, getAlerts, retryAlert } from '../api'
import { useAppStore } from '../stores/app'
import { useAuthStore } from '../stores/auth'
import { useEnumLabels } from './useEnumLabels'

import type { AlertItem, AlertSeverity, AlertListParams, TablePageResult } from '../types'

export function useAlertsPage() {
  const { t } = useI18n()
  const appStore = useAppStore()
  const authStore = useAuthStore()
  const toastSourceLabel = t('toastSources.alerts')
  const { alertSeverityLabels } = useEnumLabels()

  const loading = ref(false)
  const retryingAlertId = ref<number | null>(null)
  const errorMessage = ref('')
  const alertPage = ref<TablePageResult<AlertItem>>({
    list: [],
    page: 0,
    size: 20,
    total: 0,
    totalPages: 0,
  })

  const filters = ref<AlertListParams>({
    page: 0,
    size: 10,
  })

  const severityOptions = computed<Array<{ label: string; value: AlertSeverity | '' }>>(() => [
    { label: t('alerts.allSeverity'), value: '' },
    { label: alertSeverityLabels.value.LOW, value: 'LOW' },
    { label: alertSeverityLabels.value.MEDIUM, value: 'MEDIUM' },
    { label: alertSeverityLabels.value.HIGH, value: 'HIGH' },
    { label: alertSeverityLabels.value.CRITICAL, value: 'CRITICAL' },
  ])

  const rows = computed(() => alertPage.value.list)
  const currentPage = computed(() => alertPage.value.page + 1)
  const totalPages = computed(() => Math.max(alertPage.value.totalPages, 1))
  const canGoPrevious = computed(() => !loading.value && alertPage.value.page > 0)
  const canGoNext = computed(() => !loading.value && currentPage.value < totalPages.value)
  const canRetryAlerts = computed(() => authStore.hasAnyPermission(['alert:retry']))

  async function fetchAlerts() {
    loading.value = true
    errorMessage.value = ''
    await executeApi({
      request: () => getAlerts(filters.value),
      fallbackMessage: t('alerts.loadFailed'),
      onSuccess: (data) => {
        alertPage.value = data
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

  async function onRetry(item: AlertItem) {
    if (!canRetryAlerts.value) {
      appStore.pushToast(t('alerts.retryForbidden'), 'error', 3200, toastSourceLabel)
      return
    }

    retryingAlertId.value = item.id
    errorMessage.value = ''
    await executeApi({
      request: () => retryAlert(item.id),
      fallbackMessage: t('alerts.retryFailed'),
      onSuccess: () => {
        appStore.pushToast(t('alerts.retrySuccess'), 'success', 3200, toastSourceLabel)
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        retryingAlertId.value = null
      },
    })
  }

  function onSeverityModelChange(value: string) {
    filters.value.severity = (value as AlertSeverity) || undefined
  }

  function previousPage() {
    if (!canGoPrevious.value) {
      return
    }

    filters.value.page = Math.max((filters.value.page ?? 0) - 1, 0)
    void fetchAlerts()
  }

  function nextPage() {
    if (!canGoNext.value) {
      return
    }

    filters.value.page = (filters.value.page ?? 0) + 1
    void fetchAlerts()
  }

  function getSeverityText(item: AlertItem) {
    const severity = item.severity
    return severity ? alertSeverityLabels.value[severity] : '--'
  }

  function getSeverityClass(item: AlertItem) {
    switch (item.severity) {
      case 'CRITICAL':
        return 'text-rose-600'
      case 'HIGH':
        return 'text-orange-600'
      case 'MEDIUM':
        return 'text-amber-600'
      case 'LOW':
        return 'text-emerald-600'
      default:
        return 'text-slate-500'
    }
  }

  function formatFallbackValue(value: unknown) {
    if (value === null || value === undefined || value === '') {
      return '--'
    }

    if (typeof value === 'object') {
      return JSON.stringify(value)
    }

    return String(value)
  }

  onMounted(() => {
    void fetchAlerts()
  })

  return {
    t,
    loading,
    retryingAlertId,
    errorMessage,
    alertPage,
    filters,
    severityOptions,
    rows,
    currentPage,
    totalPages,
    canGoPrevious,
    canGoNext,
    canRetryAlerts,
    fetchAlerts,
    onRetry,
    onSeverityModelChange,
    previousPage,
    nextPage,
    getSeverityText,
    getSeverityClass,
    formatFallbackValue,
  }
}
