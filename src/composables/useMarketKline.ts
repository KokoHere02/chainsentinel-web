import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { createPriceWebSocketClient, executeApi, getPriceHistoryAggregate, getPricePullTargets } from '../api'

import type { PriceWsMessage } from '../api'
import type { KlineCandle } from '../components/dashboard/PriceKlineChart.vue'
import type { PriceHistoryAggregateItem } from '../types/domain'
import { formatDateTime, formatNumber, formatPercent } from '../utils/formatters'

type PriceSocketState = 'connecting' | 'open' | 'closed' | 'error'
type PriceTick = { price: number; ts: number }
type HistoryLoadMeta = {
  oldestTs: number
  cursorToTs: number
  hasMoreBefore: boolean
}

type KlineIntervalKey = '1m' | '5m' | '15m' | '1h' | '4h' | '1d'

type UseMarketKlineOptions = {
  t: (key: string, params?: Record<string, unknown>) => string
}

const MAX_LIVE_TICKS_PER_INST = 3000
const API_MAX_LIMIT = 20_000
const INITIAL_PAGE_LOOKBACK_FACTOR = 2
const OLDER_PAGE_LOOKBACK_FACTOR = 8
const LIVE_TICK_RENDER_THROTTLE_MS = 120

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
  const configuredInstIds = ref<string[]>([])
  const historyCandlesByKey = ref<Record<string, KlineCandle[]>>({})
  const historyLoadedByKey = ref<Record<string, boolean>>({})
  const historyMetaByKey = ref<Record<string, HistoryLoadMeta>>({})
  const historyRequestToken = ref(0)
  const loadingOlderHistoryKey = ref('')
  const lastLiveRenderAtByInstId = ref<Record<string, number>>({})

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

    // Keep quote panel fully real-time.
    latestPriceByInstId.value[data.instId] = normalizedMessage

    // Throttle chart updates to avoid frame drops on high-frequency streams.
    const nowMs = Date.now()
    const lastRenderAt = lastLiveRenderAtByInstId.value[data.instId] || 0
    const currentTicks = liveTicksByInstId.value[data.instId] || []
    if (nowMs - lastRenderAt >= LIVE_TICK_RENDER_THROTTLE_MS || currentTicks.length === 0) {
      liveTicksByInstId.value[data.instId] = [
        ...currentTicks,
        { price: normalizedPrice, ts: normalizedTs },
      ].slice(-MAX_LIVE_TICKS_PER_INST)
      lastLiveRenderAtByInstId.value[data.instId] = nowMs
    } else {
      // Replace the latest buffered tick so the next render still reflects newest price.
      const nextTicks = currentTicks.slice()
      nextTicks[nextTicks.length - 1] = { price: normalizedPrice, ts: normalizedTs }
      liveTicksByInstId.value[data.instId] = nextTicks
    }

    if (!selectedInstId.value) {
      selectedInstId.value = data.instId
    }
  })

  const instOptions = computed(() => {
    const instSet = new Set<string>(configuredInstIds.value)
    for (const instId of Object.keys(latestPriceByInstId.value)) {
      instSet.add(instId)
    }
    return Array.from(instSet)
      .sort((a, b) => a.localeCompare(b))
      .map((instId) => ({ label: instId, value: instId }))
  })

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

    // Stream ticks are already appended in time order.
    for (const item of liveTicks) {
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

    return Array.from(map.values()).sort((a, b) => a.ts - b.ts)
  })

  const latestCandle = computed(() => klineCandles.value[klineCandles.value.length - 1] || null)
  const previousCandle = computed(() => klineCandles.value[klineCandles.value.length - 2] || null)
  const canLoadOlderHistory = computed(() => {
    const instId = selectedInstId.value
    if (!instId) return false
    const cacheKey = `${instId}|${selectedKlineInterval.value}`
    const meta = historyMetaByKey.value[cacheKey]
    return Boolean(meta?.hasMoreBefore)
  })
  const loadingOlderHistory = computed(() => {
    const instId = selectedInstId.value
    if (!instId) return false
    return loadingOlderHistoryKey.value === `${instId}|${selectedKlineInterval.value}`
  })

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

    klineLoading.value = true
    klineErrorMessage.value = ''
    await executeApi({
      request: async () => {
        const lookbackMs = intervalMs * target * INITIAL_PAGE_LOOKBACK_FACTOR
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
        return normalizeAggregateCandles(rows)
      },
      fallbackMessage: t('dashboard.klineLoadFailed'),
      onSuccess: (rebucketed) => {
        if (currentRequestToken !== historyRequestToken.value) {
          return
        }
        const sorted = rebucketed.slice().sort((a, b) => a.ts - b.ts)
        const oldestTs = sorted[0]?.ts
        historyCandlesByKey.value = {
          ...historyCandlesByKey.value,
          [cacheKey]: sorted,
        }
        historyLoadedByKey.value = {
          ...historyLoadedByKey.value,
          [cacheKey]: true,
        }
        if (oldestTs !== undefined) {
          const cursorToTs = Math.max(oldestTs - intervalMs, 0)
          historyMetaByKey.value = {
            ...historyMetaByKey.value,
            [cacheKey]: {
              oldestTs,
              cursorToTs,
              hasMoreBefore: cursorToTs > 0,
            },
          }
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

  async function loadOlderHistoryCandles() {
    const instId = selectedInstId.value
    if (!instId) return

    const intervalKey = selectedKlineInterval.value
    const intervalMs = KLINE_INTERVAL_MAP[intervalKey]
    const cacheKey = `${instId}|${intervalKey}`
    const meta = historyMetaByKey.value[cacheKey]
    if (!meta?.hasMoreBefore) return
    if (loadingOlderHistoryKey.value === cacheKey) return

    const to = meta.cursorToTs
    if (to <= 0) {
      historyMetaByKey.value = {
        ...historyMetaByKey.value,
        [cacheKey]: { ...meta, cursorToTs: 0, hasMoreBefore: false },
      }
      return
    }

    const target = getTargetCandleCount(intervalKey)
    const lookbackMs = intervalMs * target * OLDER_PAGE_LOOKBACK_FACTOR
    const from = Math.max(to - lookbackMs, 0)
    const estimatedBuckets = Math.ceil((to - from) / intervalMs)
    const limit = Math.min(API_MAX_LIMIT, Math.max(target * 2, estimatedBuckets + 16))

    loadingOlderHistoryKey.value = cacheKey
    klineErrorMessage.value = ''
    await executeApi({
      request: () =>
        getPriceHistoryAggregate({
          instId,
          from,
          to,
          bucketMs: intervalMs,
          limit,
        }),
      fallbackMessage: t('dashboard.klineLoadFailed'),
      onSuccess: (rows) => {
        const older = normalizeAggregateCandles(rows).filter((item) => item.ts < meta.oldestTs)
        if (older.length === 0) {
          const nextCursorToTs = Math.max(from - intervalMs, 0)
          historyMetaByKey.value = {
            ...historyMetaByKey.value,
            [cacheKey]: { ...meta, cursorToTs: nextCursorToTs, hasMoreBefore: nextCursorToTs > 0 },
          }
          return
        }

        const merged = [...older, ...(historyCandlesByKey.value[cacheKey] || [])]
          .sort((a, b) => a.ts - b.ts)
          .filter((item, index, arr) => index === 0 || item.ts !== arr[index - 1].ts)

        const oldestTs = merged[0]?.ts ?? meta.oldestTs
        const nextCursorToTs = Math.max(from - intervalMs, 0)
        historyCandlesByKey.value = {
          ...historyCandlesByKey.value,
          [cacheKey]: merged,
        }
        historyMetaByKey.value = {
          ...historyMetaByKey.value,
          [cacheKey]: {
            oldestTs,
            cursorToTs: nextCursorToTs,
            hasMoreBefore: nextCursorToTs > 0,
          },
        }
      },
      onError: (message) => {
        klineErrorMessage.value = message
      },
      onFinally: () => {
        if (loadingOlderHistoryKey.value === cacheKey) {
          loadingOlderHistoryKey.value = ''
        }
      },
    })
  }

  async function fetchConfiguredInstOptions() {
    await executeApi({
      request: () => getPricePullTargets({ enabled: true, limit: 500 }),
      fallbackMessage: '',
      onSuccess: (rows) => {
        configuredInstIds.value = rows
          .map((item) => item.instId.trim())
          .filter((item) => item.length > 0)

        if (!selectedInstId.value && configuredInstIds.value.length > 0) {
          selectedInstId.value = configuredInstIds.value[0]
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
    void fetchConfiguredInstOptions()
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
    canLoadOlderHistory,
    loadingOlderHistory,
    loadOlderHistoryCandles,
  }
}
