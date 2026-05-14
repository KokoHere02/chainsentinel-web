<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue?: string | number
    options: Array<{
      label: string
      value: string | number
    }>
    disabled?: boolean
  }>(),
  {
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const isOpen = ref(false)
const highlightedIndex = ref(-1)
const menuStyle = ref<Record<string, string>>({})

const selectedLabel = computed(() => {
  const target = String(props.modelValue ?? '')
  const matched = props.options.find((item) => String(item.value) === target)
  return matched?.label ?? props.options[0]?.label ?? ''
})

function toggleOpen() {
  if (props.disabled) return
  if (isOpen.value) {
    close()
    return
  }
  void open()
}

async function open() {
  if (props.disabled) return
  isOpen.value = true
  const selectedIndex = props.options.findIndex((item) => String(item.value) === String(props.modelValue ?? ''))
  highlightedIndex.value = selectedIndex >= 0 ? selectedIndex : 0
  await nextTick()
  updateMenuPosition()
}

function close() {
  isOpen.value = false
}

function pickOption(value: string | number) {
  emit('update:modelValue', String(value))
  close()
}

function onDocumentPointerDown(event: Event) {
  if (!isOpen.value) return
  const target = event.target as Node | null
  if (!target) return
  if (rootRef.value?.contains(target)) return
  if (menuRef.value?.contains(target)) return
  close()
}

function onEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    close()
  }
}

function updateMenuPosition() {
  const trigger = triggerRef.value
  const menu = menuRef.value
  if (!trigger || !menu) return
  const rect = trigger.getBoundingClientRect()
  const viewportHeight = window.innerHeight
  const measuredHeight = Math.min(menu.offsetHeight || 0, 256)
  const gutter = 8

  const spaceBelow = viewportHeight - rect.bottom
  const spaceAbove = rect.top
  const shouldOpenUp = spaceBelow < measuredHeight + gutter && spaceAbove > measuredHeight + gutter
  const top = shouldOpenUp
    ? Math.max(gutter, rect.top - measuredHeight - gutter)
    : Math.min(viewportHeight - gutter - measuredHeight, rect.bottom + gutter)

  menuStyle.value = {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${top}px`,
    width: `${rect.width}px`,
    zIndex: '2400',
  }
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (props.disabled) return

  if (!isOpen.value && (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    void open()
    return
  }

  if (!isOpen.value) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    highlightedIndex.value = Math.min(props.options.length - 1, highlightedIndex.value + 1)
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    highlightedIndex.value = Math.max(0, highlightedIndex.value - 1)
    return
  }

  if (event.key === 'Home') {
    event.preventDefault()
    highlightedIndex.value = 0
    return
  }

  if (event.key === 'End') {
    event.preventDefault()
    highlightedIndex.value = Math.max(0, props.options.length - 1)
    return
  }

  if (event.key === 'Enter') {
    event.preventDefault()
    const item = props.options[highlightedIndex.value]
    if (item) pickOption(item.value)
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}

function onWindowLayoutChange() {
  if (!isOpen.value) return
  updateMenuPosition()
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onEscape)
  window.addEventListener('resize', onWindowLayoutChange)
  window.addEventListener('scroll', onWindowLayoutChange, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onEscape)
  window.removeEventListener('resize', onWindowLayoutChange)
  window.removeEventListener('scroll', onWindowLayoutChange, true)
})

async function onMenuEnter() {
  await nextTick()
  updateMenuPosition()
}
</script>

<template>
  <div ref="rootRef" class="relative">
    <button
      ref="triggerRef"
      type="button"
      class="ui-field pr-10"
      :class="[
        isOpen
          ? 'border-primary/45 bg-surface shadow-[0_0_0_3px_hsl(var(--primary)/0.12)]'
          : 'hover:border-primary/25 hover:bg-surface-muted/84 hover:shadow-[0_6px_16px_rgba(15,23,42,0.08)]',
        disabled ? 'cursor-not-allowed opacity-55' : '',
      ]"
      :disabled="disabled"
      @click="toggleOpen"
      @keydown="onTriggerKeydown"
    >
      <span class="block truncate">{{ selectedLabel }}</span>
      <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">
        <svg
          viewBox="0 0 20 20"
          class="h-4 w-4 fill-current transition-transform duration-200"
          :class="isOpen ? 'rotate-180' : ''"
          aria-hidden="true"
        >
          <path d="M5.47 7.47a.75.75 0 0 1 1.06 0L10 10.94l3.47-3.47a.75.75 0 0 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 0 1 0-1.06Z" />
        </svg>
      </span>
    </button>

    <Teleport to="body">
      <Transition
        @enter="onMenuEnter"
        enter-active-class="transition duration-180 ease-out"
        enter-from-class="translate-y-1 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-120 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="translate-y-1 opacity-0"
      >
        <div
          v-if="isOpen"
          ref="menuRef"
          class="max-h-64 overflow-y-auto rounded-lg border border-border bg-[hsl(var(--surface-elevated))] p-1.5 shadow-[0_18px_38px_rgba(15,23,42,0.2)]"
          :style="menuStyle"
          role="listbox"
        >
          <button
            v-for="(item, index) in options"
            :key="`${item.label}-${item.value}`"
            type="button"
            class="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm text-text transition-colors hover:bg-primary/10"
            :class="[
              String(modelValue ?? '') === String(item.value) ? 'bg-primary/12 text-primary' : '',
              highlightedIndex === index ? 'bg-primary/10' : '',
            ]"
            @mouseenter="highlightedIndex = index"
            @click="pickOption(item.value)"
          >
            <span class="truncate">{{ item.label }}</span>
            <svg
              v-if="String(modelValue ?? '') === String(item.value)"
              viewBox="0 0 20 20"
              class="ml-3 h-3.5 w-3.5 text-primary"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.03 7.09a1 1 0 0 1-1.42.005L3.29 8.846a1 1 0 1 1 1.42-1.41l4.26 4.294 6.324-6.374a1 1 0 0 1 1.41-.006Z" />
            </svg>
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
