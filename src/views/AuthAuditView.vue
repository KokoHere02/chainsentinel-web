<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { AppButton, AppCard, AppEmptyState, AppInput, AppLoadingState, AppSelect, PaginationBar } from '../components/ui'
import { useAppStore } from '../stores/app'
import { executeApi, getAuthAudit } from '../api'

import type { AuthAuditItem } from '../types/domain'

const { t, locale } = useI18n()
const appStore = useAppStore()

const loading = ref(false)
const keyword = ref('')
const limit = ref('50')
const startTime = ref('')
const endTime = ref('')
const resultFilter = ref('')
const page = ref(1)
const pageSize = 8
const records = ref<AuthAuditItem[]>([])

const limitOptions = [
  { label: '20', value: '20' },
  { label: '50', value: '50' },
  { label: '100', value: '100' },
  { label: '200', value: '200' },
]
const resultOptions = computed(() => [
  { label: t('authAudit.resultAll'), value: '' },
  { label: t('authAudit.success'), value: 'SUCCESS' },
  { label: t('authAudit.failed'), value: 'FAILED' },
])

const filteredRecords = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  const start = startTime.value ? new Date(startTime.value).getTime() : null
  const end = endTime.value ? new Date(endTime.value).getTime() : null

  return records.value.filter((item) => {
    const matchedKeyword =
      !q ||
      [item.action, item.result, item.reason, item.requestPath, item.traceId]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))

    if (!matchedKeyword) {
      return false
    }

    if (resultFilter.value) {
      const normalizedResult = (item.result || '').toUpperCase()
      if (resultFilter.value === 'SUCCESS' && normalizedResult !== 'SUCCESS') {
        return false
      }
      if (resultFilter.value === 'FAILED' && normalizedResult === 'SUCCESS') {
        return false
      }
    }

    if (!start && !end) {
      return true
    }

    const current = item.createdAt ? new Date(item.createdAt).getTime() : NaN
    if (Number.isNaN(current)) {
      return false
    }

    if (start && current < start) {
      return false
    }

    if (end && current > end) {
      return false
    }

    return true
  })
})

const successRecords = computed(() =>
  records.value.filter((item) => item.result?.toUpperCase() === 'SUCCESS').length,
)

const failedRecords = computed(() => records.value.length - successRecords.value)
const totalPages = computed(() => Math.max(1, Math.ceil(filteredRecords.value.length / pageSize)))
const pagedRecords = computed(() => {
  const startIndex = (page.value - 1) * pageSize
  return filteredRecords.value.slice(startIndex, startIndex + pageSize)
})
const canGoPrevious = computed(() => page.value > 1)
const canGoNext = computed(() => page.value < totalPages.value)
const pageSummary = computed(() =>
  t('authAudit.pageSummary', {
    page: page.value,
    totalPages: totalPages.value,
    total: filteredRecords.value.length,
  }),
)
const copiedTraceId = ref('')

function formatDateTime(value?: string) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(locale.value === 'zh-CN' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

function getResultClass(result?: string) {
  return result?.toUpperCase() === 'SUCCESS'
    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
    : 'border-rose-500/25 bg-rose-500/10 text-rose-600'
}

function getResultPanelClass(result?: string) {
  return result?.toUpperCase() === 'SUCCESS'
    ? 'border-emerald-500/18 bg-[linear-gradient(180deg,rgba(16,185,129,0.06),rgba(255,255,255,0))]'
    : 'border-rose-500/18 bg-[linear-gradient(180deg,rgba(244,63,94,0.06),rgba(255,255,255,0))]'
}

function getMethodClass(method?: string) {
  const normalized = String(method || '').toUpperCase()
  if (normalized === 'POST') return 'border-sky-500/25 bg-sky-500/10 text-sky-600'
  if (normalized === 'PATCH' || normalized === 'PUT') return 'border-amber-500/25 bg-amber-500/10 text-amber-600'
  if (normalized === 'DELETE') return 'border-rose-500/25 bg-rose-500/10 text-rose-600'
  return 'border-border/70 bg-surface text-muted'
}

function getActionInitial(action?: string) {
  const value = String(action || '').trim()
  return value ? value.slice(0, 1).toUpperCase() : '?'
}

async function copyTraceId(value?: string) {
  if (!value) return
  try {
    await navigator.clipboard.writeText(value)
    copiedTraceId.value = value
  } catch {
    copiedTraceId.value = ''
  }
}

async function fetchAudit() {
  loading.value = true

  await executeApi({
    request: () => getAuthAudit({ limit: Number(limit.value) }),
    fallbackMessage: t('authAudit.loadFailed'),
    onSuccess: (data) => {
      records.value = data
    },
    onFinally: () => {
      loading.value = false
    },
  })
}

function exportAudit() {
  const rows = filteredRecords.value.map((item) => ({
    action: item.action || '',
    result: item.result || '',
    reason: item.reason || '',
    traceId: item.traceId || '',
    requestIp: item.requestIp || '',
    requestPath: item.requestPath || '',
    requestMethod: item.requestMethod || '',
    createdAt: item.createdAt || '',
  }))

  const header = ['action', 'result', 'reason', 'traceId', 'requestIp', 'requestPath', 'requestMethod', 'createdAt']
  const csv = [
    header.join(','),
    ...rows.map((row) =>
      header
        .map((key) => `"${String(row[key as keyof typeof row] || '').replaceAll('"', '""')}"`)
        .join(','),
    ),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `auth-audit-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  appStore.pushToast(t('authAudit.exportSuccess'), 'success', 2200, t('toastSources.auth'))
}

watch(limit, () => {
  page.value = 1
  void fetchAudit()
})

watch([keyword, startTime, endTime, resultFilter], () => {
  page.value = 1
})

function previousPage() {
  if (!canGoPrevious.value) return
  page.value -= 1
}

function nextPage() {
  if (!canGoNext.value) return
  page.value += 1
}

onMounted(() => {
  void fetchAudit()
})
</script>

<template>
  <section class="space-y-6 pb-10">
    <AppCard class="overflow-hidden">
      <div class="relative">
        <div class="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.16),transparent_70%)] lg:block"></div>
        <div class="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-3xl">
            <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">
              {{ t('authAudit.eyebrow') }}
            </p>
            <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
              {{ t('authAudit.title') }}
            </h2>
            <p class="mt-3 text-sm leading-7 text-muted">
              {{ t('authAudit.description') }}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/70 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.totalRecords') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ records.length }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-emerald-500/15 bg-emerald-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-emerald-600/80">{{ t('authAudit.successRecords') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ successRecords }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-rose-500/15 bg-rose-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-rose-600/80">{{ t('authAudit.failedRecords') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ failedRecords }}</p>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <div class="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)] xl:items-start">
      <div class="space-y-6 xl:sticky xl:top-24">
        <AppCard class="overflow-hidden">
          <div class="space-y-4">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('common.search') }}</p>
              <p class="mt-2 text-sm leading-6 text-muted">{{ t('authAudit.description') }}</p>
            </div>

            <div class="space-y-3">
              <AppInput v-model="keyword" :placeholder="t('authAudit.searchPlaceholder')" />
              <AppSelect v-model="resultFilter" :options="resultOptions" />
              <AppSelect v-model="limit" :options="limitOptions" />
              <AppInput v-model="startTime" type="datetime-local" :placeholder="t('authAudit.startTime')" />
              <AppInput v-model="endTime" type="datetime-local" :placeholder="t('authAudit.endTime')" />
            </div>

            <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
              <AppButton :disabled="loading" @click="fetchAudit">{{ t('authAudit.refresh') }}</AppButton>
              <AppButton variant="secondary" :disabled="filteredRecords.length === 0" @click="exportAudit">
                {{ t('authAudit.export') }}
              </AppButton>
            </div>
          </div>
        </AppCard>
      </div>

      <div class="space-y-4">
        <AppCard class="overflow-hidden">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.totalRecords') }}</p>
              <p class="mt-2 text-base font-semibold text-text">{{ filteredRecords.length }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                {{ t('authAudit.successRecords') }}: {{ successRecords }}
              </span>
              <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                {{ t('authAudit.failedRecords') }}: {{ failedRecords }}
              </span>
            </div>
          </div>
        </AppCard>

        <div class="xl:max-h-[calc(100vh-13rem)] xl:overflow-y-auto xl:pr-1">
          <div v-if="loading" class="py-10">
            <AppLoadingState />
          </div>

          <AppEmptyState v-else-if="filteredRecords.length === 0" :title="t('authAudit.empty')" />

          <div v-else class="space-y-3">
            <AppCard
              v-for="(item, index) in pagedRecords"
              :key="`${item.traceId || item.action}-${index}`"
              :padded="false"
              class="overflow-hidden"
            >
              <div
                class="relative border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_30px_rgba(15,23,42,0.06)]"
                :class="getResultPanelClass(item.result)"
              >
                <div class="absolute inset-y-0 left-0 w-1" :class="item.result?.toUpperCase() === 'SUCCESS' ? 'bg-emerald-500/70' : 'bg-rose-500/70'"></div>

                <div class="flex flex-col gap-4">
                  <div class="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <div class="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/18 bg-primary/8 text-[11px] font-bold text-primary">
                          {{ getActionInitial(item.action) }}
                        </div>
                        <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getMethodClass(item.requestMethod)">
                          {{ item.requestMethod || '--' }}
                        </span>
                        <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getResultClass(item.result)">
                          {{ item.result || '--' }}
                        </span>
                        <span class="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
                          {{ formatDateTime(item.createdAt) }}
                        </span>
                      </div>

                      <p class="mt-3 text-lg font-semibold tracking-[-0.02em] text-text">
                        {{ item.action || '--' }}
                      </p>
                      <p class="mt-1 break-all text-sm text-muted">
                        {{ item.requestPath || '--' }}
                      </p>
                    </div>

                    <div class="grid gap-2 sm:grid-cols-2 xl:min-w-[21rem] xl:grid-cols-1">
                      <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-3 py-3">
                        <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.requestIp') }}</p>
                        <p class="mt-2 font-mono text-xs text-text">{{ item.requestIp || '--' }}</p>
                      </div>
                      <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-3 py-3">
                        <div class="flex items-center justify-between gap-3">
                          <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.traceId') }}</p>
                          <button
                            v-if="item.traceId"
                            type="button"
                            class="text-[10px] font-medium text-primary transition-colors hover:text-primary/80"
                            @click="copyTraceId(item.traceId)"
                          >
                            {{ copiedTraceId === item.traceId ? t('common.copied') : t('common.copy') }}
                          </button>
                        </div>
                        <p class="mt-2 break-all font-mono text-xs text-text">{{ item.traceId || '--' }}</p>
                      </div>
                    </div>
                  </div>

                  <div v-if="item.reason" class="rounded-[1rem] border border-rose-500/15 bg-rose-500/5 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-rose-600/70">{{ t('authAudit.reason') }}</p>
                    <p class="mt-2 text-sm leading-6 text-text">{{ item.reason }}</p>
                  </div>
                </div>
              </div>
            </AppCard>

            <PaginationBar
              :summary="pageSummary"
              :prev-disabled="!canGoPrevious"
              :next-disabled="!canGoNext"
              @previous="previousPage"
              @next="nextPage"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
