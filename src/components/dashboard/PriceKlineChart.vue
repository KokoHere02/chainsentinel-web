<script setup lang="ts">
import { computed } from 'vue'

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
}>()

const chartWidth = 1000
const chartHeight = 360
const paddingLeft = 54
const paddingRight = 16
const paddingTop = 16
const paddingBottom = 24
const plotWidth = chartWidth - paddingLeft - paddingRight
const plotHeight = chartHeight - paddingTop - paddingBottom

const priceMin = computed(() => {
  if (props.candles.length === 0) {
    return 0
  }

  return Math.min(...props.candles.map((item) => item.low))
})

const priceMax = computed(() => {
  if (props.candles.length === 0) {
    return 1
  }

  return Math.max(...props.candles.map((item) => item.high))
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
    const y = paddingTop + ratio * plotHeight
    return { value, y }
  }),
)

function formatAxisPrice(value: number) {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(value)
}

function formatAxisTime(ts: number) {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: props.intervalMs < 60_000 ? '2-digit' : undefined,
    hour12: false,
  }).format(new Date(ts))
}

function toY(price: number) {
  return paddingTop + ((paddedMax.value - price) / yRange.value) * plotHeight
}

function toX(index: number) {
  const count = Math.max(props.candles.length, 1)
  const step = plotWidth / count
  return paddingLeft + index * step + step / 2
}

const candleShapes = computed(() => {
  const count = props.candles.length
  if (count === 0) {
    return []
  }

  const step = plotWidth / count
  const bodyWidth = Math.max(step * 0.62, 2)

  return props.candles.map((item, index) => {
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

const gridY = computed(() => [0, 0.25, 0.5, 0.75, 1].map((ratio) => paddingTop + ratio * plotHeight))

const xLabels = computed(() => {
  if (props.candles.length === 0) {
    return []
  }

  const indexes = new Set<number>([
    0,
    Math.floor((props.candles.length - 1) / 2),
    props.candles.length - 1,
  ])

  return Array.from(indexes)
    .sort((a, b) => a - b)
    .map((index) => ({
      x: toX(index),
      label: formatAxisTime(props.candles[index].ts),
    }))
})
</script>

<template>
  <div class="overflow-hidden rounded-[1.25rem] border border-border/80 bg-slate-950/95 p-4">
    <svg :viewBox="`0 0 ${chartWidth} ${chartHeight}`" class="h-64 w-full">
      <g>
        <line
          v-for="line in gridY"
          :key="line"
          :x1="paddingLeft"
          :y1="line"
          :x2="chartWidth - paddingRight"
          :y2="line"
          stroke="rgba(148,163,184,0.14)"
          stroke-dasharray="1.5 2.5"
        />
      </g>

      <g>
        <text
          v-for="item in yTicks"
          :key="item.y"
          :x="paddingLeft - 8"
          :y="item.y + 4"
          text-anchor="end"
          font-size="11"
          fill="rgba(148,163,184,0.8)"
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

      <g>
        <text
          v-for="item in xLabels"
          :key="item.label"
          :x="item.x"
          :y="chartHeight - 6"
          text-anchor="middle"
          font-size="11"
          fill="rgba(148,163,184,0.85)"
        >
          {{ item.label }}
        </text>
      </g>
    </svg>
  </div>
</template>
