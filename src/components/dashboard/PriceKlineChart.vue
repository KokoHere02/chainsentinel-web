<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, toRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useKlineViewport } from '../../composables/useKlineViewport'
import { formatDateTime, formatNumber } from '../../utils/formatters'

export interface KlineCandle {
  ts: number
  open: number
  high: number
  low: number
  close: number
}

const props = defineProps<{
  candles: KlineCandle[]
  intervalMs: number
  canLoadOlder?: boolean
  loadingOlder?: boolean
}>()

const emit = defineEmits<{
  requestOlder: []
}>()

const { locale } = useI18n()

const containerRef = ref<HTMLElement | null>(null)
const chartWidth = ref(1200)
const chartHeight = 520
const axisLeft = 2
const axisGap = 6
const paddingRight = 16
const paddingTop = 16
const paddingBottom = 34
const {
  isDragging,
  zoomPercent,
  visibleCandles,
  visibleStart,
  zoomIn,
  zoomOut,
  resetView,
  lockCurrentVisibleCount,
  unlockVisibleCount,
  onWheel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
} = useKlineViewport(toRef(props, 'candles'), {
  minVisibleCandles: 24,
  defaultVisibleCandles: 240,
  maxZoomRatio: 12,
})
const lastOlderRequestAt = ref(0)
const pendingOlderRequest = ref(false)
let pointerMoveRaf = 0
let pendingPointerClientX: number | null = null
let pendingPointerMovementX = 0

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function requestOlderIfNeeded() {
  if (!props.canLoadOlder || props.loadingOlder) return
  const now = Date.now()
  if (now - lastOlderRequestAt.value < 800) return
  lastOlderRequestAt.value = now
  lockCurrentVisibleCount()
  pendingOlderRequest.value = true
  emit('requestOlder')
}

function onZoomInClick() {
  unlockVisibleCount()
  zoomIn()
}

function onZoomOutClick() {
  unlockVisibleCount()
  zoomOut()
}

function onResetViewClick() {
  unlockVisibleCount()
  resetView()
}

function onChartPointerMove(event: PointerEvent) {
  pendingPointerClientX = event.clientX
  pendingPointerMovementX = event.movementX
  if (pointerMoveRaf) {
    return
  }
  pointerMoveRaf = window.requestAnimationFrame(() => {
    pointerMoveRaf = 0
    if (pendingPointerClientX === null) {
      return
    }
    const nextClientX = pendingPointerClientX
    const movementX = pendingPointerMovementX
    pendingPointerClientX = null
    pendingPointerMovementX = 0
    onPointerMove({ clientX: nextClientX } as PointerEvent, plotWidth.value)
    if (visibleStart.value === 0 && movementX > 0) {
      requestOlderIfNeeded()
    }
  })
}

function onChartWheel(event: WheelEvent) {
  onWheel(event)
  if (visibleStart.value === 0 && event.deltaX > 0) {
    requestOlderIfNeeded()
  }
}

const priceMin = computed(() => {
  if (visibleCandles.value.length === 0) {
    return 0
  }

  return Math.min(...visibleCandles.value.map((item) => item.low))
})

const priceMax = computed(() => {
  if (visibleCandles.value.length === 0) {
    return 1
  }

  return Math.max(...visibleCandles.value.map((item) => item.high))
})

const paddedMin = computed(() => {
  const min = priceMin.value
  const max = priceMax.value
  const diff = Math.max(max - min, max * 0.002, 1e-6)
  return min - diff * 0.08
})

const paddedMax = computed(() => {
  const min = priceMin.value
  const max = priceMax.value
  const diff = Math.max(max - min, max * 0.002, 1e-6)
  return max + diff * 0.08
})

const yRange = computed(() => Math.max(paddedMax.value - paddedMin.value, 1e-9))

const yTicks = computed(() =>
  [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const value = paddedMax.value - yRange.value * ratio
    const y = paddingTop + ratio * plotHeight.value
    return { value, y }
  }),
)

const yTickLabels = computed(() => yTicks.value.map((item) => formatAxisPrice(item.value)))
const axisLabelChars = computed(() =>
  yTickLabels.value.reduce((max, label) => Math.max(max, label.length), 0),
)
const axisWidth = computed(() => {
  const estimated = axisLabelChars.value * 6.2
  return clamp(Math.round(estimated), 26, 48)
})
const plotLeft = computed(() => axisLeft + axisWidth.value + axisGap)
const plotWidth = computed(() => chartWidth.value - plotLeft.value - paddingRight)
const plotHeight = computed(() => chartHeight - paddingTop - paddingBottom)

function formatAxisPrice(value: number) {
  const abs = Math.abs(value)
  let maximumFractionDigits = 4
  if (abs >= 10_000) {
    maximumFractionDigits = 2
  } else if (abs >= 1_000) {
    maximumFractionDigits = 3
  }

  return formatNumber(value, {
    locale: locale.value,
    minimumFractionDigits: 2,
    maximumFractionDigits,
  })
}

function formatAxisTime(ts: number) {
  if (props.intervalMs >= 24 * 60 * 60_000) {
    return formatDateTime(ts, {
      locale: locale.value,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  if (props.intervalMs >= 60 * 60_000) {
    return formatDateTime(ts, {
      locale: locale.value,
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  return formatDateTime(ts, {
    locale: locale.value,
    hour: '2-digit',
    minute: '2-digit',
    second: props.intervalMs < 60_000 ? '2-digit' : undefined,
    hour12: false,
  })
}

function toY(price: number) {
  return paddingTop + ((paddedMax.value - price) / yRange.value) * plotHeight.value
}

function toX(index: number) {
  const count = Math.max(visibleCandles.value.length, 1)
  const step = plotWidth.value / count
  return plotLeft.value + index * step + step / 2
}

const candleShapes = computed(() => {
  const count = visibleCandles.value.length
  if (count === 0) {
    return []
  }

  const step = plotWidth.value / count
  const bodyWidth = Math.max(step * 0.62, 2)

  return visibleCandles.value.map((item, index) => {
    const x = toX(index)
    const openY = toY(item.open)
    const closeY = toY(item.close)
    const highY = toY(item.high)
    const lowY = toY(item.low)
    const top = Math.min(openY, closeY)
    const bottom = Math.max(openY, closeY)
    const bullish = item.close >= item.open

    return {
      x,
      openY,
      closeY,
      highY,
      lowY,
      top,
      height: Math.max(bottom - top, 1),
      bodyX: x - bodyWidth / 2,
      bodyWidth,
      bullish,
    }
  })
})

const gridY = computed(() => [0, 0.25, 0.5, 0.75, 1].map((ratio) => paddingTop + ratio * plotHeight.value))

const xLabels = computed(() => {
  if (visibleCandles.value.length === 0) {
    return []
  }

  const minLabelSpacing = props.intervalMs >= 24 * 60 * 60_000 ? 96 : props.intervalMs >= 60 * 60_000 ? 118 : 132
  const desiredTicks = Math.max(2, Math.floor(plotWidth.value / minLabelSpacing))
  const lastIndex = visibleCandles.value.length - 1
  const step = Math.max(1, Math.ceil(lastIndex / Math.max(desiredTicks - 1, 1)))
  const indexes = new Set<number>([0, lastIndex])
  for (let i = step; i < lastIndex; i += step) {
    indexes.add(i)
  }

  const roughLabels = Array.from(indexes)
    .sort((a, b) => a - b)
    .map((index) => ({
      index,
      x: toX(index),
      label: formatAxisTime(visibleCandles.value[index].ts),
    }))

  const accepted: typeof roughLabels = []
  let lastRight = -Infinity

  for (const item of roughLabels) {
    const estimatedWidth = Math.max(item.label.length * 6.4, 42)
    const isFirst = item.index === 0
    const isLast = item.index === lastIndex
    const left = isFirst ? item.x : item.x - estimatedWidth / 2
    const right = isLast ? item.x : item.x + estimatedWidth / 2

    if (left <= lastRight + 6) {
      if (isLast && accepted.length > 0) {
        const prev = accepted[accepted.length - 1]
        const prevWidth = Math.max(prev.label.length * 6.4, 42)
        const prevLeft = prev.index === 0 ? prev.x : prev.x - prevWidth / 2
        if (prevLeft > plotLeft.value + 8) {
          accepted.pop()
        } else {
          continue
        }
      } else {
        continue
      }
    }

    accepted.push(item)
    lastRight = right
  }

  return accepted
})

const verticalGridX = computed(() => xLabels.value.map((item) => item.x))
let resizeObserver: ResizeObserver | null = null

function updateChartWidth() {
  const nextWidth = containerRef.value?.clientWidth ?? 1200
  chartWidth.value = Math.max(Math.round(nextWidth), 320)
}

watch(
  () => props.loadingOlder,
  (loading) => {
    if (loading) return
    if (!pendingOlderRequest.value) return
    pendingOlderRequest.value = false
  },
)

onMounted(() => {
  updateChartWidth()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      updateChartWidth()
    })
    if (containerRef.value) {
      resizeObserver.observe(containerRef.value)
    }
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  if (pointerMoveRaf) {
    window.cancelAnimationFrame(pointerMoveRaf)
    pointerMoveRaf = 0
  }
})
</script>

<template>
  <div
    ref="containerRef"
    class="relative select-none overflow-hidden rounded-[1.25rem] border border-border/80 bg-slate-950/95 px-2 py-2"
    @wheel.prevent="onChartWheel"
  >
    <div class="pointer-events-none absolute right-3 top-3 z-[2] flex items-start gap-1.5 text-[11px] text-slate-300">
      <div class="pointer-events-auto flex items-center gap-1.5">
        <span
          class="inline-flex items-center rounded-md border border-slate-700/80 bg-slate-950/88 px-2 py-1 font-mono tabular-nums leading-none backdrop-blur"
          :title="`${$t('dashboard.klineVisibleCount')}: ${visibleCandles.length}/${candles.length}`"
        >
          {{ visibleCandles.length }}/{{ candles.length }}
        </span>
        <button
          type="button"
          class="rounded-md border border-slate-700 bg-slate-950/88 px-2 py-1 leading-none backdrop-blur transition hover:bg-slate-800"
          @click="onZoomOutClick"
        >
          -
        </button>
        <button
          type="button"
          class="rounded-md border border-slate-700 bg-slate-950/88 px-2 py-1 leading-none backdrop-blur transition hover:bg-slate-800"
          @click="onResetViewClick"
        >
          {{ zoomPercent }}
        </button>
        <button
          type="button"
          class="rounded-md border border-slate-700 bg-slate-950/88 px-2 py-1 leading-none backdrop-blur transition hover:bg-slate-800"
          @click="onZoomInClick"
        >
          +
        </button>
      </div>
    </div>

    <svg
      :viewBox="`0 0 ${chartWidth} ${chartHeight}`"
      class="h-[520px] w-full"
      style="touch-action: none;"
      :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
      @pointerdown="onPointerDown"
      @pointermove="onChartPointerMove"
      @pointerup="onPointerUp"
      @pointerleave="onPointerUp"
    >
      <g>
        <line
          v-for="line in gridY"
          :key="line"
          :x1="plotLeft"
          :y1="line"
          :x2="chartWidth - paddingRight"
          :y2="line"
          stroke="rgba(148,163,184,0.32)"
          stroke-dasharray="3 4"
        />
      </g>

      <g v-if="!isDragging">
        <line
          v-for="x in verticalGridX"
          :key="x"
          :x1="x"
          :y1="paddingTop"
          :x2="x"
          :y2="chartHeight - paddingBottom"
          stroke="rgba(148,163,184,0.24)"
          stroke-dasharray="3 5"
        />
      </g>

      <g>
        <text
          v-for="item in yTicks"
          :key="item.y"
          :x="axisLeft"
          :y="item.y + 4"
          text-anchor="start"
          font-size="11"
          font-weight="600"
          fill="rgba(226,232,240,0.92)"
          stroke="rgba(2,6,23,0.55)"
          stroke-width="1.1"
          paint-order="stroke"
        >
          {{ formatAxisPrice(item.value) }}
        </text>
      </g>

      <g v-for="(item, index) in candleShapes" :key="index">
        <line
          :x1="item.x"
          :y1="item.highY"
          :x2="item.x"
          :y2="item.lowY"
          :stroke="item.bullish ? 'rgb(52,211,153)' : 'rgb(251,113,133)'"
          stroke-width="1.6"
          stroke-linecap="round"
        />
        <rect
          :x="item.bodyX"
          :y="item.top"
          :width="item.bodyWidth"
          :height="item.height"
          :fill="item.bullish ? 'rgb(52,211,153)' : 'rgb(251,113,133)'"
          rx="1"
        />
      </g>

      <g v-if="!isDragging">
        <text
          v-for="item in xLabels"
          :key="item.label"
          :x="item.x"
          :y="chartHeight - 6"
          :text-anchor="item.index === 0 ? 'start' : item.index === visibleCandles.length - 1 ? 'end' : 'middle'"
          font-size="11"
          fill="rgba(148,163,184,0.85)"
        >
          {{ item.label }}
        </text>
      </g>
    </svg>
  </div>
</template>
