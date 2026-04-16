import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { createPriceWebSocketClient, getApiErrorMessage, getPriceTicks } from '../api'
import {
  dashboardChannelStatuses,
  dashboardRecentEvents,
  dashboardRuleCoverage,
} from '../mocks/dashboard'
import type { PriceWsMessage } from '../api'
import type { KlineCandle } from '../components/dashboard/PriceKlineChart.vue'

type PriceSocketState = 'connecting' | 'open' | 'closed' | 'error'
type PriceTick = { price: number; ts: number }

const MAX_LIVE_TICKS_PER_INST = 3000

const KLINE_INTERVAL_MAP = {
  '1m': 60_000,
  '5m': 5 * 60_000,
  '15m': 15 * 60_000,
  '1h': 60 * 60_000,
  '4h': 4 * 60 * 60_000,
  '1d': 24 * 60 * 60_000,
  '1M': 30 * 24 * 60 * 60_000,
} as const

type KlineIntervalKey = keyof typeof KLINE_INTERVAL_MAP

function normalizeTimestampMs(rawTs: number) {
  // tolerate seconds-level timestamps from backend
  return rawTs < 1_000_000_000_000 ? rawTs * 1000 : rawTs
}

function intervalLookbackMs(key: KlineIntervalKey) {
  switch (key) {
    case '1m':
      return 24 * 60 * 60_000
    case '5m':
      return 3 * 24 * 60 * 60_000
    case '15m':
      return 7 * 24 * 60 * 60_000
    case '1h':
      return 30 * 24 * 60 * 60_000
    case '4h':
      return 120 * 24 * 60 * 60_000
    case '1d':
      return 2 * 365 * 24 * 60 * 60_000
    case '1M':
      return 5 * 365 * 24 * 60 * 60_000
    default:
      return 24 * 60 * 60_000
  }
}

function getMonthBucketStartTs(ts: number) {
  const date = new Date(ts)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0, 0)
}

function getDayBucketStartTs(ts: number) {
  const date = new Date(ts)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0)
}

function getBucketStartTs(ts: number, intervalKey: KlineIntervalKey, intervalMs: number) {
  if (intervalKey === '1M') {
    return getMonthBucketStartTs(ts)
  }

  if (intervalKey === '1d') {
    return getDayBucketStartTs(ts)
  }

  return Math.floor(ts / intervalMs) * intervalMs
}

export function useDashboardPage() {
  const { t } = useI18n()
  const priceSocketState = ref<PriceSocketState>('connecting')
  const selectedInstId = ref('')
  const selectedKlineInterval = ref<KlineIntervalKey>('1m')
  const klineLoading = ref(false)
  const klineErrorMessage = ref('')

  const latestPriceByInstId = ref<Record<string, PriceWsMessage>>({})
  const liveTicksByInstId = ref<Record<string, PriceTick[]>>({})
  const historyTicksByInstId = ref<Record<string, PriceTick[]>>({})

  const priceSocket = createPriceWebSocketClient()

  const removeOpenHandler = priceSocket.on('open', () => {
    priceSocketState.value = 'open'
  })
  const removeCloseHandler = priceSocket.on('close', () => {
    priceSocketState.value = 'closed'
  })
  const removeErrorHandler = priceSocket.on('error', () => {
    priceSocketState.value = 'error'
  })
  const removeMessageHandler = priceSocket.on('message', (payload) => {
    if (!payload || typeof payload !== 'object') {
      return
    }

    const data = payload as Partial<PriceWsMessage>
    if (
      typeof data.provider !== 'string' ||
      typeof data.instId !== 'string' ||
      typeof data.base !== 'string' ||
      typeof data.quote !== 'string' ||
      typeof data.ts !== 'number'
    ) {
      return
    }

    const normalizedPrice =
      typeof data.price === 'number'
        ? data.price
        : typeof data.price === 'string'
          ? Number.parseFloat(data.price)
          : Number.NaN

    if (!Number.isFinite(normalizedPrice)) {
      return
    }

    const normalizedTs = normalizeTimestampMs(data.ts)
    const normalizedMessage: PriceWsMessage = {
      ...(data as PriceWsMessage),
      price: normalizedPrice,
      ts: normalizedTs,
    }

    latestPriceByInstId.value = {
      ...latestPriceByInstId.value,
      [data.instId]: normalizedMessage,
    }

    const currentTicks = liveTicksByInstId.value[data.instId] || []
    liveTicksByInstId.value = {
      ...liveTicksByInstId.value,
      [data.instId]: [...currentTicks, { price: normalizedPrice, ts: normalizedTs }].slice(-MAX_LIVE_TICKS_PER_INST),
    }

    if (!selectedInstId.value) {
      selectedInstId.value = data.instId
    }
  })

  const instOptions = computed(() =>
    Object.keys(latestPriceByInstId.value)
      .sort((a, b) => a.localeCompare(b))
      .map((instId) => ({ label: instId, value: instId })),
  )

  const selectedLatestPrice = computed(() => {
    const instId = selectedInstId.value
    return instId ? latestPriceByInstId.value[instId] || null : null
  })

  const livePriceValue = computed(() => {
    if (!selectedLatestPrice.value) {
      return '--'
    }

    const formatted = new Intl.NumberFormat(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    }).format(Number(selectedLatestPrice.value.price))

    return `${selectedLatestPrice.value.instId} ${formatted}`
  })

  const livePriceHint = computed(() => {
    const stateLabelMap: Record<PriceSocketState, string> = {
      connecting: t('dashboard.wsConnecting'),
      open: t('dashboard.wsConnected'),
      closed: t('dashboard.wsClosed'),
      error: t('dashboard.wsError'),
    }
    const stateLabel = stateLabelMap[priceSocketState.value]

    if (!selectedLatestPrice.value) {
      return `${stateLabel} · ${t('dashboard.priceWaiting')}`
    }

    const formattedTime = new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(selectedLatestPrice.value.ts))

    return `${stateLabel} · ${t('dashboard.priceUpdatedAt', { time: formattedTime })}`
  })

  const klineIntervalOptions = computed(() => [
    { label: t('dashboard.klineInterval1m'), value: '1m' },
    { label: t('dashboard.klineInterval5m'), value: '5m' },
    { label: t('dashboard.klineInterval15m'), value: '15m' },
    { label: t('dashboard.klineInterval1h'), value: '1h' },
    { label: t('dashboard.klineInterval4h'), value: '4h' },
    { label: t('dashboard.klineInterval1d'), value: '1d' },
    { label: t('dashboard.klineInterval1M'), value: '1M' },
  ])

  const klineIntervalMs = computed(() => KLINE_INTERVAL_MAP[selectedKlineInterval.value])
  const klineIntervalLabel = computed(() => {
    const found = klineIntervalOptions.value.find((item) => item.value === selectedKlineInterval.value)
    return found?.label || t('dashboard.klineInterval1m')
  })

  const mergedTicks = computed<PriceTick[]>(() => {
    const instId = selectedInstId.value
    if (!instId) {
      return []
    }

    const history = historyTicksByInstId.value[instId] || []
    const live = liveTicksByInstId.value[instId] || []
    if (history.length === 0 && live.length === 0) {
      return []
    }

    const dedup = new Map<number, number>()
    for (const item of history) dedup.set(item.ts, item.price)
    for (const item of live) dedup.set(item.ts, item.price)

    return Array.from(dedup.entries())
      .map(([ts, price]) => ({ ts, price }))
      .sort((a, b) => a.ts - b.ts)
  })

  const klineCandles = computed<KlineCandle[]>(() => {
    if (mergedTicks.value.length === 0) {
      return []
    }

    const map = new Map<number, KlineCandle>()
    for (const item of mergedTicks.value) {
      const bucketTs = getBucketStartTs(item.ts, selectedKlineInterval.value, klineIntervalMs.value)
      const existing = map.get(bucketTs)
      if (!existing) {
        map.set(bucketTs, {
          ts: bucketTs,
          open: item.price,
          high: item.price,
          low: item.price,
          close: item.price,
        })
        continue
      }

      existing.high = Math.max(existing.high, item.price)
      existing.low = Math.min(existing.low, item.price)
      existing.close = item.price
    }

    return Array.from(map.values())
      .sort((a, b) => a.ts - b.ts)
      .slice(-160)
  })

  const latestCandle = computed(() => klineCandles.value[klineCandles.value.length - 1] || null)
  const previousCandle = computed(() => klineCandles.value[klineCandles.value.length - 2] || null)

  const klineChangePercent = computed(() => {
    if (!latestCandle.value || !previousCandle.value || previousCandle.value.close === 0) {
      return null
    }
    return ((latestCandle.value.close - previousCandle.value.close) / previousCandle.value.close) * 100
  })

  function formatPrice(value: number | null | undefined) {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return '--'
    }
    return new Intl.NumberFormat(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    }).format(value)
  }

  async function fetchHistoryTicks(instId: string) {
    if (!instId) {
      return
    }

    klineLoading.value = true
    klineErrorMessage.value = ''
    try {
      const now = Date.now()
      const from = now - intervalLookbackMs(selectedKlineInterval.value)
      const rows = await getPriceTicks({
        instId,
        from,
        to: now,
        limit: 5000,
      })

      const normalized = rows
        .map((row) => {
          const priceNum = Number.parseFloat(String(row.price))
          const ts = normalizeTimestampMs(row.quoteTs)
          if (!Number.isFinite(priceNum) || !Number.isFinite(ts)) {
            return null
          }
          return { price: priceNum, ts }
        })
        .filter((item): item is PriceTick => item !== null)
        .sort((a, b) => a.ts - b.ts)

      historyTicksByInstId.value = {
        ...historyTicksByInstId.value,
        [instId]: normalized,
      }
    } catch (error) {
      klineErrorMessage.value = getApiErrorMessage(error, t('dashboard.klineLoadFailed'))
    } finally {
      klineLoading.value = false
    }
  }

  function reconnectPriceSocket() {
    priceSocketState.value = 'connecting'
    priceSocket.disconnect(1000, 'dashboard-manual-reconnect')
    priceSocket.connect()
  }

  function onSelectedInstIdChange(value: string) {
    selectedInstId.value = value
  }

  function onSelectedKlineIntervalChange(value: string) {
    if (value in KLINE_INTERVAL_MAP) {
      selectedKlineInterval.value = value as KlineIntervalKey
    }
  }

  watch(
    () => [selectedInstId.value, selectedKlineInterval.value] as const,
    ([instId]) => {
      if (!instId) return
      void fetchHistoryTicks(instId)
    },
  )

  onMounted(() => {
    priceSocketState.value = 'connecting'
    priceSocket.connect()
  })

  onBeforeUnmount(() => {
    removeOpenHandler()
    removeCloseHandler()
    removeErrorHandler()
    removeMessageHandler()
    priceSocket.disconnect(1000, 'dashboard-leave')
  })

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

  const totalCoverage = computed(() => ruleCoverage.value.reduce((sum, item) => sum + item.value, 0))

  return {
    t,
    stats,
    severities,
    channelStatuses,
    recentEvents,
    ruleCoverage,
    totalCoverage,
    livePriceValue,
    livePriceHint,
    reconnectPriceSocket,
    klineCandles,
    klineIntervalMs,
    klineIntervalLabel,
    latestCandle,
    klineChangePercent,
    formatPrice,
    instOptions,
    selectedInstId,
    onSelectedInstIdChange,
    selectedKlineInterval,
    klineIntervalOptions,
    onSelectedKlineIntervalChange,
    klineLoading,
    klineErrorMessage,
  }
}
