<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    rows: any[]
    rowHeight?: number
    maxHeight?: number
    overscan?: number
  }>(),
  {
    rowHeight: 56,
    maxHeight: 520,
    overscan: 6,
  },
)

const containerRef = ref<HTMLDivElement | null>(null)
const scrollTop = ref(0)
const viewportHeight = ref(props.maxHeight)
let resizeObserver: ResizeObserver | null = null

const visibleCount = computed(() =>
  Math.max(1, Math.ceil(viewportHeight.value / props.rowHeight)),
)
const startIndex = computed(() =>
  Math.max(0, Math.floor(scrollTop.value / props.rowHeight) - props.overscan),
)
const endIndex = computed(() =>
  Math.min(props.rows.length, startIndex.value + visibleCount.value + props.overscan * 2),
)
const visibleRows = computed<any[]>(() => props.rows.slice(startIndex.value, endIndex.value))
const offsetY = computed(() => startIndex.value * props.rowHeight)
const totalHeight = computed(() => props.rows.length * props.rowHeight)
const bodyStyle = computed(() => ({ height: `${totalHeight.value}px` }))
const contentStyle = computed(() => ({ transform: `translateY(${offsetY.value}px)` }))
const containerStyle = computed(() => ({ maxHeight: `${props.maxHeight}px` }))

function updateViewportHeight() {
  viewportHeight.value = containerRef.value?.clientHeight || props.maxHeight
}

function handleScroll(event: Event) {
  scrollTop.value = (event.target as HTMLDivElement).scrollTop
}

watch(
  () => props.rows.length,
  () => {
    if (!containerRef.value) {
      return
    }
    const maxScrollTop = Math.max(0, totalHeight.value - viewportHeight.value)
    if (scrollTop.value > maxScrollTop) {
      scrollTop.value = maxScrollTop
      containerRef.value.scrollTop = maxScrollTop
    }
  },
)

onMounted(() => {
  updateViewportHeight()
  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => updateViewportHeight())
    resizeObserver.observe(containerRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <div
    ref="containerRef"
    class="overflow-y-auto overflow-x-visible"
    :style="containerStyle"
    @scroll.passive="handleScroll"
  >
    <div class="relative" :style="bodyStyle">
      <div class="absolute inset-x-0 top-0" :style="contentStyle">
        <template v-for="(row, idx) in visibleRows" :key="startIndex + idx">
          <slot name="row" :row="row" :index="startIndex + idx" />
        </template>
      </div>
    </div>
  </div>
</template>
