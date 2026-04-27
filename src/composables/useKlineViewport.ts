import { computed, ref, type Ref } from 'vue'

type UseKlineViewportOptions = {
  minVisibleCandles?: number
  defaultVisibleCandles?: number
  maxZoomRatio?: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

export function useKlineViewport<T>(
  candles: Ref<T[]>,
  options: UseKlineViewportOptions = {},
) {
  const minVisibleCandles = options.minVisibleCandles ?? 24
  const defaultVisibleCandles = options.defaultVisibleCandles ?? 240
  const maxZoomRatio = options.maxZoomRatio ?? 12

  const zoomRatio = ref(1)
  const panFromRight = ref(0)
  const isDragging = ref(false)
  const lastDragX = ref(0)
  const lockedVisibleCount = ref<number | null>(null)

  const visibleCount = computed(() => {
    const total = candles.value.length
    if (total <= minVisibleCandles) {
      lockedVisibleCount.value = null
      return total
    }
    if (lockedVisibleCount.value !== null) {
      return clamp(lockedVisibleCount.value, minVisibleCandles, total)
    }
    const baseVisible = clamp(defaultVisibleCandles, minVisibleCandles, total)
    return clamp(Math.round(baseVisible / zoomRatio.value), minVisibleCandles, total)
  })

  const maxPan = computed(() => Math.max(candles.value.length - visibleCount.value, 0))

  const visibleStart = computed(() =>
    clamp(candles.value.length - visibleCount.value - panFromRight.value, 0, maxPan.value),
  )

  const visibleCandles = computed(() =>
    candles.value.slice(visibleStart.value, visibleStart.value + visibleCount.value),
  )

  const zoomPercent = computed(() => `${Math.round(zoomRatio.value * 100)}%`)

  function applyPan(nextPan: number) {
    panFromRight.value = clamp(nextPan, 0, maxPan.value)
  }

  function shiftPanBy(delta: number) {
    if (!Number.isFinite(delta) || delta === 0) return
    applyPan(panFromRight.value + Math.round(delta))
  }

  function lockCurrentVisibleCount() {
    if (candles.value.length <= minVisibleCandles) {
      lockedVisibleCount.value = null
      return
    }
    lockedVisibleCount.value = visibleCount.value
  }

  function unlockVisibleCount() {
    lockedVisibleCount.value = null
  }

  function zoomIn() {
    unlockVisibleCount()
    zoomRatio.value = clamp(zoomRatio.value * 1.2, 1, maxZoomRatio)
    applyPan(panFromRight.value)
  }

  function zoomOut() {
    unlockVisibleCount()
    zoomRatio.value = clamp(zoomRatio.value / 1.2, 1, maxZoomRatio)
    applyPan(panFromRight.value)
  }

  function resetView() {
    unlockVisibleCount()
    zoomRatio.value = 1
    panFromRight.value = 0
  }

  function onWheel(event: WheelEvent) {
    if (event.ctrlKey || Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      if (event.deltaY < 0) {
        zoomIn()
      } else {
        zoomOut()
      }
      return
    }

    const step = Math.max(1, Math.round(visibleCount.value * 0.06))
    if (event.deltaX > 0) {
      lockCurrentVisibleCount()
      applyPan(panFromRight.value + step)
    } else if (event.deltaX < 0) {
      lockCurrentVisibleCount()
      applyPan(panFromRight.value - step)
    }
  }

  function onPointerDown(event: PointerEvent) {
    event.preventDefault()
    isDragging.value = true
    lastDragX.value = event.clientX
  }

  function onPointerMove(event: PointerEvent, plotWidth: number) {
    if (!isDragging.value || visibleCandles.value.length <= 1) {
      return
    }
    const deltaX = event.clientX - lastDragX.value
    lastDragX.value = event.clientX
    const pxPerCandle = plotWidth / Math.max(visibleCandles.value.length, 1)
    const candleShift = Math.round(deltaX / Math.max(pxPerCandle, 1))
    if (candleShift === 0) {
      return
    }
    // Natural drag: content follows pointer direction.
    lockCurrentVisibleCount()
    applyPan(panFromRight.value + candleShift)
  }

  function onPointerUp() {
    isDragging.value = false
  }

  return {
    isDragging,
    zoomPercent,
    visibleCandles,
    visibleCount,
    visibleStart,
    zoomIn,
    zoomOut,
    resetView,
    lockCurrentVisibleCount,
    unlockVisibleCount,
    shiftPanBy,
    onWheel,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  }
}
