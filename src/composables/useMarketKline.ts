import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { createPriceWebSocketClient, executeApi, getPriceHistoryAggregate } from '../api'

import type { PriceWsMessage } from '../api'
import type { KlineCandle } from '../components/dashboard/PriceKlineChart.vue'
import type { PriceHistoryAggregateItem } from '../types/domain'
import { formatDateTime, formatNumber, formatPercent } from '../utils/formatters'

type PriceSocketState = 'connecting' | 'open' | 'closed' | 'error'
type PriceTick = { price: number; ts: number }

type KlineIntervalKey = '1m' | '5m' | '15m' | '1h' | '4h' | '1d'

type UseMarketKlineOptions = {
  t: (key: string, params?: Record<string, unknown>) => string
}

const MAX_LIVE_TICKS_PER_INST = 3000
const API_MAX_LIMIT = 20_000

const KLINE_INTERVAL_MAP: Record<KlineIntervalKey, number> = {
  '1m': 60_000,
  '5m': 5 * 60_000,
  '15m': 15 * 60_000,
  '1h': 60 * 60_000,
  '4h': 4 * 60 * 60_000,
  '1d': 24 * 60 * 60_000,
}

const KLINE_TARGET_COUNT_MAP: Record<KlineIntervalKey, number> = {
  '1m': 240,
  '5m': 240,
  '15m': 240,
  '1h': 240,
  '4h': 240,
  '1d': 240,
}

const KLINE_LOOKBACK_FACTOR_MAP: Record<KlineIntervalKey, number[]> = {
  '1m': [12, 48, 144],
  '5m': [12, 36, 108],
  '15m': [12, 36, 108],
  '1h': [8, 24, 72],
  '4h': [6, 18, 54],
  '1d': [4, 12, 36],
}

function normalizeTimestampMs(rawTs: number) {
  return rawTs < 1_000_000_000_000 ? rawTs * 1000 : rawTs
}

function getBucketStartTs(ts: number, intervalMs: number) {
  return Math.floor(ts / intervalMs) * intervalMs
}

function toFiniteNumber(value: string | number | undefined | null) {
  const num = typeof value === 'number' ? value : Number.parseFloat(String(value))
  return Number.isFinite(num) ? num : null
}

function normalizeAggregateCandles(rows: PriceHistoryAggregateItem[]) {
  const sorted = rows
    .filter((row) => typeof row.bucketStartTs === 'number')
    .sort((a, b) => a.bucketStartTs - b.bucketStartTs)

  let prevClose: number | null = null
  return sorted
    .map((row) => {
      const close = toFiniteNumber(row.last)
      const high = toFiniteNumber(row.max)
      const low = toFiniteNumber(row.min)
      const ts = normalizeTimestampMs(row.bucketStartTs)

      if (!Number.isFinite(ts) || close === null || high === null || low === null) {
        return null
      }

      const open = prevClose ?? close
      prevClose = close
      return { ts, open, high, low, close } satisfies KlineCandle
    })
    .filter((item): item is KlineCandle => item !== null)
}

function getTargetCandleCount(key: KlineIntervalKey) {
  return KLINE_TARGET_COUNT_MAP[key]
}

function getAggregateQueryConfig(intervalKey: KlineIntervalKey) {
  const target = getTargetCandleCount(intervalKey)
  const now = Date.now()
  return { to: now, target }
}

export function useMarketKline(options: UseMarketKlineOptions) {
  const { t } = options
  const { locale } = useI18n()

  const priceSocketState = ref<PriceSocketState>('connecting')
  const selectedInstId = ref('')
  const selectedKlineInterval = ref<KlineIntervalKey>('1m')
  const klineLoading = ref(false)
  const klineErrorMessage = ref('')

  const latestPriceByInstId = ref<Record<string, PriceWsMessage>>({})
  const liveTicksByInstId = ref<Record<string, PriceTick[]>>({})
  const historyCandlesByKey = ref<Record<string, KlineCandle[]>>({})
  const historyLoadedByKey = ref<Record<string, boolean>>({})
  const historyRequestToken = ref(0)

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

    const formatted = formatNumber(Number(selectedLatestPrice.value.price), {
      locale: locale.value,
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    })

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

    const formattedTime = formatDateTime(selectedLatestPrice.value.ts, {
      locale: locale.value,
      year: undefined,
      month: undefined,
      day: undefined,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })

    return `${stateLabel} · ${t('dashboard.priceUpdatedAt', { time: formattedTime })}`
  })

  const klineIntervalOptions = computed(() => [
    { label: t('dashboard.klineInterval1m'), value: '1m' },
    { label: t('dashboard.klineInterval5m'), value: '5m' },
    { label: t('dashboard.klineInterval15m'), value: '15m' },
    { label: t('dashboard.klineInterval1h'), value: '1h' },
    { label: t('dashboard.klineInterval4h'), value: '4h' },
    { label: t('dashboard.klineInterval1d'), value: '1d' },
  ])

  const klineIntervalMs = computed(() => KLINE_INTERVAL_MAP[selectedKlineInterval.value])
  const targetKlineCount = computed(() => getTargetCandleCount(selectedKlineInterval.value))

  const historyCandlesForSelection = computed(() => {
    const instId = selectedInstId.value
    if (!instId) {
      return []
    }
    const cacheKey = `${instId}|${selectedKlineInterval.value}`
    return historyCandlesByKey.value[cacheKey] || []
  })

  const historyLoadedForSelection = computed(() => {
    const instId = selectedInstId.value
    if (!instId) {
      return false
    }
    const cacheKey = `${instId}|${selectedKlineInterval.value}`
    return Boolean(historyLoadedByKey.value[cacheKey])
  })

  const klineCandles = computed<KlineCandle[]>(() => {
    const baseCandles = historyCandlesForSelection.value
    const instId = selectedInstId.value
    const liveTicks = instId ? liveTicksByInstId.value[instId] || [] : []

    if (!historyLoadedForSelection.value || baseCandles.length === 0) {
      return []
    }

    const map = new Map<number, KlineCandle>()
    for (const item of baseCandles) {
      map.set(item.ts, { ts: item.ts, open: item.open, high: item.high, low: item.low, close: item.close })
    }

    const sortedLiveTicks = [...liveTicks].sort((a, b) => a.ts - b.ts)
    for (const item of sortedLiveTicks) {
      const bucketTs = getBucketStartTs(item.ts, klineIntervalMs.value)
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

    return Array.from(map.values()).sort((a, b) => a.ts - b.ts).slice(-targetKlineCount.value)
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
    return formatNumber(value, {
      locale: locale.value,
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    })
  }

  function formatKlineChangePercent(value: number | null | undefined) {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return '--'
    }
    const sign = value >= 0 ? '+' : ''
    return `${sign}${formatPercent(value, {
      locale: locale.value,
      isRatio: false,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }

  async function fetchHistoryCandles(instId: string) {
    if (!instId) {
      return
    }

    const currentRequestToken = ++historyRequestToken.value
    const intervalKey = selectedKlineInterval.value
    const intervalMs = KLINE_INTERVAL_MAP[intervalKey]
    const cacheKey = `${instId}|${intervalKey}`
    const { to, target } = getAggregateQueryConfig(intervalKey)
    const lookbackFactors = KLINE_LOOKBACK_FACTOR_MAP[intervalKey]

    klineLoading.value = true
    klineErrorMessage.value = ''
    await executeApi({
      request: async () => {
        let rebucketed: KlineCandle[] = []
        for (const factor of lookbackFactors) {
          const lookbackMs = intervalMs * target * factor
          const from = Math.max(to - lookbackMs, 0)
          const estimatedBuckets = Math.ceil(lookbackMs / intervalMs)
          const limit = Math.min(API_MAX_LIMIT, Math.max(target * 2, estimatedBuckets + 16))

          const rows = await getPriceHistoryAggregate({
            instId,
            from,
            to,
            bucketMs: intervalMs,
            limit,
          })

          rebucketed = normalizeAggregateCandles(rows)
          if (rebucketed.length >= Math.min(target, 120)) {
            break
          }
        }
        return rebucketed
      },
      fallbackMessage: t('dashboard.klineLoadFailed'),
      onSuccess: (rebucketed) => {
        if (currentRequestToken !== historyRequestToken.value) {
          return
        }
        historyCandlesByKey.value = {
          ...historyCandlesByKey.value,
          [cacheKey]: rebucketed.slice(-target),
        }
        historyLoadedByKey.value = {
          ...historyLoadedByKey.value,
          [cacheKey]: true,
        }
      },
      onError: (message) => {
        if (currentRequestToken !== historyRequestToken.value) {
          return
        }
        klineErrorMessage.value = message
        historyLoadedByKey.value = {
          ...historyLoadedByKey.value,
          [cacheKey]: false,
        }
      },
      onFinally: () => {
        if (currentRequestToken === historyRequestToken.value) {
          klineLoading.value = false
        }
      },
    })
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
      if (selectedInstId.value) {
        klineLoading.value = true
      }
      selectedKlineInterval.value = value as KlineIntervalKey
    }
  }

  watch(
    () => [selectedInstId.value, selectedKlineInterval.value] as const,
    ([instId]) => {
      if (!instId) return
      void fetchHistoryCandles(instId)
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

  return {
    livePriceValue,
    livePriceHint,
    reconnectPriceSocket,
    klineCandles,
    klineIntervalMs,
    latestCandle,
    klineChangePercent,
    formatPrice,
    formatKlineChangePercent,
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
