import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { executeApi, getEventTransfers } from '../api'
import { useAppStore } from '../stores/app'
import { useEnumLabels } from './useEnumLabels'
import { formatDateTime, formatNumber } from '../utils/formatters'

import type { EventItem, EventListParams, EventStatus, TablePageResult } from '../types'

export function useEventsPage() {
  const { t, locale } = useI18n()
  const appStore = useAppStore()
  const toastSourceLabel = t('toastSources.events')
  const { eventStatusLabels, tokenTypeLabels } = useEnumLabels()

  const loading = ref(false)
  const errorMessage = ref('')
  const eventPage = ref<TablePageResult<EventItem>>({
    list: [],
    page: 0,
    size: 20,
    total: 0,
    totalPages: 0,
  })

  const filters = ref<EventListParams>({
    page: 0,
    size: 10,
  })

  const statusOptions = computed<Array<{ label: string; value: EventStatus | '' }>>(() => [
    { label: t('events.allStatus'), value: '' },
    { label: eventStatusLabels.value.PENDING, value: 'PENDING' },
    { label: eventStatusLabels.value.CONFIRMED, value: 'CONFIRMED' },
    { label: eventStatusLabels.value.REORGED, value: 'REORGED' },
  ])

  const rows = computed(() => eventPage.value.list)
  const currentPage = computed(() => eventPage.value.page + 1)
  const totalPages = computed(() => Math.max(eventPage.value.totalPages, 1))
  const canGoPrevious = computed(() => !loading.value && eventPage.value.page > 0)
  const canGoNext = computed(() => !loading.value && currentPage.value < totalPages.value)
  const eventCache = new Map<string, TablePageResult<EventItem>>()
  const inFlightRequests = new Map<string, Promise<TablePageResult<EventItem>>>()
  const activeRequestController = ref<AbortController | null>(null)
  const browserTimeZone = computed(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    } catch {
      return 'UTC'
    }
  })
  const selectedQuickRange = ref<'1h' | '24h' | '7d' | ''>('')

  function toDateTimeLocalValue(date: Date) {
    const offsetMs = date.getTimezoneOffset() * 60_000
    const local = new Date(date.getTime() - offsetMs)
    return local.toISOString().slice(0, 16)
  }

  function applyPresetRange(hours: number) {
    const end = new Date()
    const start = new Date(end.getTime() - hours * 60 * 60_000)
    filters.value.startTime = toDateTimeLocalValue(start)
    filters.value.endTime = toDateTimeLocalValue(end)
  }

  function applyLast1Hour() {
    selectedQuickRange.value = '1h'
    applyPresetRange(1)
  }

  function applyLast24Hours() {
    selectedQuickRange.value = '24h'
    applyPresetRange(24)
  }

  function applyLast7Days() {
    selectedQuickRange.value = '7d'
    applyPresetRange(24 * 7)
  }

  function normalizeDateTimeInput(value: string | undefined) {
    if (!value) {
      return undefined
    }

    const next = value.trim()
    if (!next) {
      return undefined
    }

    const date = new Date(next)
    if (Number.isNaN(date.getTime())) {
      return undefined
    }

    return date.toISOString()
  }

  function normalizedParams(): EventListParams {
    const next: EventListParams = {
      ...filters.value,
      page: filters.value.page ?? 0,
      size: filters.value.size ?? 10,
    }

    if (typeof next.chain === 'string') {
      const value = next.chain.trim()
      next.chain = value || undefined
    }

    if (typeof next.address === 'string') {
      const value = next.address.trim()
      next.address = value || undefined
    }

    if (typeof next.startTime === 'string') {
      next.startTime = normalizeDateTimeInput(next.startTime)
    }

    if (typeof next.endTime === 'string') {
      next.endTime = normalizeDateTimeInput(next.endTime)
    }

    return next
  }

  function toQueryKey(params: EventListParams) {
    return JSON.stringify(params)
  }

  async function fetchEvents() {
    const params = normalizedParams()
    if (params.startTime && params.endTime) {
      const start = new Date(params.startTime).getTime()
      const end = new Date(params.endTime).getTime()
      if (start > end) {
        errorMessage.value = t('events.invalidTimeRange')
        appStore.pushToast(errorMessage.value, 'error', 3200, toastSourceLabel)
        return
      }
    }

    const queryKey = toQueryKey(params)
    const cached = eventCache.get(queryKey)
    if (cached) {
      eventPage.value = cached
      errorMessage.value = ''
      return
    }

    loading.value = true
    errorMessage.value = ''
    activeRequestController.value?.abort()
    const controller = new AbortController()
    activeRequestController.value = controller

    await executeApi({
      request: async () => {
        const existing = inFlightRequests.get(queryKey)
        if (existing) {
          return existing
        }
        const requestPromise = getEventTransfers(params, { signal: controller.signal }).finally(() => {
          inFlightRequests.delete(queryKey)
        })
        inFlightRequests.set(queryKey, requestPromise)
        return requestPromise
      },
      fallbackMessage: t('events.loadFailed'),
      onSuccess: (data) => {
        eventCache.set(queryKey, data)
        if (eventCache.size > 40) {
          const firstKey = eventCache.keys().next().value
          if (firstKey) {
            eventCache.delete(firstKey)
          }
        }
        eventPage.value = data
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, toastSourceLabel)
      },
      onFinally: () => {
        if (activeRequestController.value === controller) {
          activeRequestController.value = null
          loading.value = false
        }
      },
    })
  }

  function searchEvents() {
    filters.value.page = 0
    void fetchEvents()
  }

  function onStatusModelChange(value: string) {
    filters.value.status = (value as EventStatus) || undefined
  }

  function resetFilters() {
    selectedQuickRange.value = ''
    filters.value = {
      page: 0,
      size: filters.value.size ?? 10,
    }
    void fetchEvents()
  }

  function previousPage() {
    if (!canGoPrevious.value) {
      return
    }

    filters.value.page = Math.max((filters.value.page ?? 0) - 1, 0)
    void fetchEvents()
  }

  function nextPage() {
    if (!canGoNext.value) {
      return
    }

    filters.value.page = (filters.value.page ?? 0) + 1
    void fetchEvents()
  }

  function formatAddress(value: string) {
    if (!value) {
      return '--'
    }

    if (value.length <= 18) {
      return value
    }

    return `${value.slice(0, 8)}...${value.slice(-6)}`
  }

  function formatHash(value: string) {
    if (!value) {
      return '--'
    }

    if (value.length <= 20) {
      return value
    }

    return `${value.slice(0, 10)}...${value.slice(-8)}`
  }

  function formatEventAmount(value: unknown) {
    return formatNumber(value, {
      locale: locale.value,
      maximumFractionDigits: 6,
    })
  }

  function formatEventConfirmations(value: unknown) {
    return formatNumber(value, {
      locale: locale.value,
      maximumFractionDigits: 0,
    })
  }

  function formatEventDateTime(value: unknown) {
    return formatDateTime(value, { locale: locale.value })
  }

  function getStatusText(item: EventItem) {
    return eventStatusLabels.value[item.status]
  }

  function getStatusClass(item: EventItem) {
    switch (item.status) {
      case 'CONFIRMED':
        return 'text-emerald-600'
      case 'PENDING':
        return 'text-amber-600'
      case 'REORGED':
        return 'text-rose-600'
      default:
        return 'text-slate-500'
    }
  }

  function getTokenTypeText(item: EventItem) {
    return tokenTypeLabels.value[item.tokenType]
  }

  onMounted(() => {
    void fetchEvents()
  })

  onBeforeUnmount(() => {
    activeRequestController.value?.abort()
    inFlightRequests.clear()
  })

  return {
    t,
    loading,
    errorMessage,
    eventPage,
    filters,
    statusOptions,
    rows,
    currentPage,
    totalPages,
    canGoPrevious,
    canGoNext,
    selectedQuickRange,
    browserTimeZone,
    searchEvents,
    fetchEvents,
    onStatusModelChange,
    resetFilters,
    previousPage,
    nextPage,
    applyLast1Hour,
    applyLast24Hours,
    applyLast7Days,
    formatAddress,
    formatHash,
    formatEventAmount,
    formatEventConfirmations,
    formatEventDateTime,
    getStatusText,
    getStatusClass,
    getTokenTypeText,
  }
}
