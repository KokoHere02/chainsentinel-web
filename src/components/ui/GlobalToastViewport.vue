<script setup lang="ts">
import { storeToRefs } from 'pinia'

import { useAppStore } from '../../stores/app'

const appStore = useAppStore()
const { toasts } = storeToRefs(appStore)

const toneClasses = {
  info:
    'border-l-[3px] border-primary/35 bg-[linear-gradient(135deg,hsl(var(--primary)/0.18),hsl(var(--surface)/0.98)_42%,hsl(var(--surface-muted)/0.94))] text-text',
  success:
    'border-l-[3px] border-success/40 bg-[linear-gradient(135deg,hsl(var(--success)/0.18),hsl(var(--surface)/0.98)_42%,hsl(var(--surface-muted)/0.94))] text-text',
  error:
    'border-l-[3px] border-danger/45 bg-[linear-gradient(135deg,hsl(var(--danger)/0.2),hsl(var(--surface)/0.99)_40%,hsl(var(--surface-muted)/0.95))] text-text',
}

const dotClasses = {
  info: 'bg-primary shadow-[0_0_0_5px_hsl(var(--primary)/0.16)]',
  success: 'bg-success shadow-[0_0_0_5px_hsl(var(--success)/0.16)]',
  error: 'bg-danger shadow-[0_0_0_5px_hsl(var(--danger)/0.16)]',
}

const toneLabel = {
  info: 'Info',
  success: 'Success',
  error: 'Error',
}

const iconContainerClasses = {
  info: 'bg-primary/12 text-primary',
  success: 'bg-success/12 text-success',
  error: 'bg-danger/12 text-danger',
}

function getToneIconPath(tone: 'info' | 'success' | 'error') {
  if (tone === 'success') {
    return 'M16.707 5.293a1 1 0 0 1 0 1.414l-7.25 7.25a1 1 0 0 1-1.414 0l-3.25-3.25a1 1 0 1 1 1.414-1.414l2.543 2.543 6.543-6.543a1 1 0 0 1 1.414 0Z'
  }

  if (tone === 'error') {
    return 'M6.28 5.22a.75.75 0 0 1 1.06 0L12 9.94l4.66-4.72a.75.75 0 1 1 1.06 1.06L13.06 11l4.66 4.72a.75.75 0 0 1-1.06 1.06L12 12.06l-4.66 4.72a.75.75 0 1 1-1.06-1.06L10.94 11 6.28 6.28a.75.75 0 0 1 0-1.06Z'
  }

  return 'M10.75 6.75a1.25 1.25 0 1 1 2.5 0v4.5a1.25 1.25 0 1 1-2.5 0v-4.5Zm1.25 9a1.375 1.375 0 1 0 0 2.75 1.375 1.375 0 0 0 0-2.75Z'
}
</script>

<template>
  <Teleport to="body">
    <div class="pointer-events-none fixed right-4 top-4 z-[2600] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3">
      <TransitionGroup
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="translate-y-2 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="translate-y-2 opacity-0"
      >
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="pointer-events-auto rounded-[1.25rem] border border-border/80 px-4 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.18)] backdrop-blur-xl"
          :class="toneClasses[toast.tone]"
        >
          <div class="flex items-start gap-3">
            <div class="mt-0.5 flex items-center gap-3">
              <span class="h-2.5 w-2.5 shrink-0 rounded-full" :class="dotClasses[toast.tone]" />
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                :class="iconContainerClasses[toast.tone]"
              >
                <svg viewBox="0 0 24 24" class="h-4 w-4 fill-current" aria-hidden="true">
                  <path :d="getToneIconPath(toast.tone)" />
                </svg>
              </div>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
                  {{ toneLabel[toast.tone] }}
                </p>
                <span
                  v-if="toast.sourceLabel"
                  class="rounded-full border border-border/70 bg-surface/55 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
                >
                  {{ toast.sourceLabel }}
                </span>
              </div>
              <p class="mt-1 min-w-0 text-sm leading-6 text-text">{{ toast.message }}</p>
            </div>
            <button
              type="button"
              class="shrink-0 rounded-lg px-2 py-1 text-xs text-muted transition-colors hover:bg-black/5 hover:text-text"
              @click="appStore.removeToast(toast.id)"
            >
              关闭
            </button>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
