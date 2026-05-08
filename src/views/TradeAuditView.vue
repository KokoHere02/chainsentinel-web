<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { AppButton, AppCard, AppEmptyState, AppInput, AppLoadingState, AppSelect, PaginationBar } from '../components/ui'
import {
  executeApi,
  getTradeAuditOrderCreate,
  getTradeAuditOrderCreateSummary,
  getTradeAuditOrderCreateTrend,
} from '../api'
import { useAppStore } from '../stores/app'
import { formatDateTime as formatDateTimeValue } from '../utils/formatters'

import type {
  TradeAuditOrderCreateItem,
  TradeAuditOrderCreateSummary,
  TradeAuditOrderCreateTrendItem,
} from '../types/domain'
import type { TablePageResult } from '../types/api'

const { t, locale } = useI18n()
const appStore = useAppStore()

const loading = ref(false)
const summaryLoading = ref(false)
const trendLoading = ref(false)
const copiedTraceId = ref('')

const filters = reactive({
  result: 'FAIL',
  username: '',
  rejectCode: '',
  from: '',
  to: '',
  size: '20',
  bucketSec: '3600',
})

const currentPage = ref(1)
const auditPage = ref<TablePageResult<TradeAuditOrderCreateItem>>({
  list: [],
  page: 0,
  size: 20,
  total: 0,
  totalPages: 0,
})
const summary = ref<TradeAuditOrderCreateSummary>({
  totalCount: 0,
  successCount: 0,
  rejectCount: 0,
  rejectRate: 0,
  topRejectCodes: [],
})
const trend = ref<TradeAuditOrderCreateTrendItem[]>([])

const resultOptions = computed(() => [
  { label: t('tradeAudit.resultAll'), value: '' },
  { label: t('tradeAudit.resultSuccess'), value: 'SUCCESS' },
  { label: t('tradeAudit.resultFail'), value: 'FAIL' },
])
const sizeOptions = [
  { label: '20', value: '20' },
  { label: '50', value: '50' },
  { label: '100', value: '100' },
]
const bucketOptions = [
  { label: '300', value: '300' },
  { label: '900', value: '900' },
  { label: '3600', value: '3600' },
]

const totalPages = computed(() => Math.max(auditPage.value.totalPages, 1))
const hasUnknownTotal = computed(
  () => auditPage.value.total === auditPage.value.list.length && auditPage.value.totalPages > 1,
)
const canGoPrevious = computed(() => currentPage.value > 1)
const canGoNext = computed(() =>
  hasUnknownTotal.value
    ? auditPage.value.list.length >= Number(filters.size)
    : currentPage.value < totalPages.value,
)
const pageSummary = computed(() =>
  hasUnknownTotal.value
    ? t('tradeAudit.pageSummaryLite', {
        page: currentPage.value,
        count: auditPage.value.list.length,
      })
    : t('tradeAudit.pageSummary', {
        page: currentPage.value,
        totalPages: totalPages.value,
        total: auditPage.value.total,
      }),
)
const successRows = computed(() =>
  auditPage.value.list.filter((item) => normalizeResult(item.result) === 'SUCCESS'),
)
const rejectRows = computed(() =>
  auditPage.value.list.filter((item) => normalizeResult(item.result) === 'FAIL'),
)
const maxTrendTotal = computed(() => Math.max(...trend.value.map((item) => item.totalCount), 0))
const rejectRatePercent = computed(() => Number(summary.value.rejectRate || 0) * 100)

function normalizeResult(value?: string | null) {
  return String(value || '').trim().toUpperCase()
}

function normalizeRejectCode(item: TradeAuditOrderCreateItem) {
  if (item.rejectCode) {
    return item.rejectCode
  }

  const reason = String(item.reason || '')
  const matched = reason.match(/code=([^,]+)/i)
  return matched?.[1] || ''
}

function buildQueryTime(value: string) {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString()
}

function formatDateTime(value?: string | number | null) {
  return formatDateTimeValue(value, {
    locale: locale.value,
    hour12: false,
  })
}

function formatPercent(value?: string | number | null) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '--'
  return `${(num * 100).toFixed(2)}%`
}

function getResultTone(value?: string | null) {
  return normalizeResult(value) === 'SUCCESS'
    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
    : 'border-rose-500/25 bg-rose-500/10 text-rose-600'
}

function getRateTone(value: number) {
  if (value >= 20) return 'border-rose-500/20 bg-rose-500/8 text-rose-600'
  if (value >= 5) return 'border-amber-500/20 bg-amber-500/8 text-amber-600'
  return 'border-emerald-500/20 bg-emerald-500/8 text-emerald-600'
}

async function copyTraceId(value?: string | null) {
  if (!value) return
  try {
    await navigator.clipboard.writeText(value)
    copiedTraceId.value = value
  } catch {
    copiedTraceId.value = ''
  }
}

function getListQuery(page = currentPage.value) {
  return {
    result: filters.result || undefined,
    username: filters.username.trim() || undefined,
    rejectCode: filters.rejectCode.trim() || undefined,
    from: buildQueryTime(filters.from),
    to: buildQueryTime(filters.to),
    page: page - 1,
    size: Number(filters.size),
  }
}

function getSharedQuery() {
  return {
    username: filters.username.trim() || undefined,
    rejectCode: filters.rejectCode.trim() || undefined,
    from: buildQueryTime(filters.from),
    to: buildQueryTime(filters.to),
  }
}

async function fetchRecords(page = currentPage.value) {
  loading.value = true

  await executeApi({
    request: () => getTradeAuditOrderCreate(getListQuery(page)),
    fallbackMessage: t('tradeAudit.loadFailed'),
    onSuccess: (data) => {
      auditPage.value = data
      currentPage.value = Math.max((data.page || 0) + 1, 1)
    },
    onFinally: () => {
      loading.value = false
    },
  })
}

async function fetchSummary() {
  summaryLoading.value = true

  await executeApi({
    request: () => getTradeAuditOrderCreateSummary({ ...getSharedQuery(), top: 10 }),
    fallbackMessage: t('tradeAudit.summaryFailed'),
    onSuccess: (data) => {
      summary.value = data
    },
    onFinally: () => {
      summaryLoading.value = false
    },
  })
}

async function fetchTrend() {
  trendLoading.value = true

  await executeApi({
    request: () =>
      getTradeAuditOrderCreateTrend({
        username: filters.username.trim() || undefined,
        from: buildQueryTime(filters.from),
        to: buildQueryTime(filters.to),
        bucketSec: Number(filters.bucketSec),
      }),
    fallbackMessage: t('tradeAudit.trendFailed'),
    onSuccess: (data) => {
      trend.value = data
    },
    onFinally: () => {
      trendLoading.value = false
    },
  })
}

async function refreshAll(page = 1) {
  currentPage.value = page
  await Promise.all([fetchRecords(page), fetchSummary(), fetchTrend()])
}

async function exportAudit() {
  const header = [
    'id',
    'createdAt',
    'action',
    'result',
    'username',
    'rejectCode',
    'accountId',
    'orderId',
    'symbol',
    'orderStatus',
    'reason',
    'traceId',
    'requestIp',
  ]

  const rows = auditPage.value.list.map((item) => ({
    id: item.id ?? '',
    createdAt: item.createdAt ?? '',
    action: item.action ?? '',
    result: item.result ?? '',
    username: item.username ?? '',
    rejectCode: normalizeRejectCode(item),
    accountId: item.accountId ?? '',
    orderId: item.orderId ?? '',
    symbol: item.symbol ?? '',
    orderStatus: item.orderStatus ?? '',
    reason: item.reason ?? '',
    traceId: item.traceId ?? '',
    requestIp: item.requestIp ?? '',
  }))

  const csv = [
    header.join(','),
    ...rows.map((row) =>
      header.map((key) => `"${String(row[key as keyof typeof row] || '').replaceAll('"', '""')}"`).join(','),
    ),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `trade-audit-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  appStore.pushToast(t('tradeAudit.exportSuccess'), 'success', 2200, t('toastSources.trade'))
}

function previousPage() {
  if (!canGoPrevious.value) return
  void refreshAll(currentPage.value - 1)
}

function nextPage() {
  if (!canGoNext.value) return
  void refreshAll(currentPage.value + 1)
}

onMounted(() => {
  void refreshAll()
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
              {{ t('tradeAudit.eyebrow') }}
            </p>
            <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
              {{ t('tradeAudit.title') }}
            </h2>
            <p class="mt-3 text-sm leading-7 text-muted">
              {{ t('tradeAudit.description') }}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-4">
            <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/70 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.totalCount') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ summary.totalCount }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-emerald-500/15 bg-emerald-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-emerald-600/80">{{ t('tradeAudit.successCount') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ summary.successCount }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-rose-500/15 bg-rose-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-rose-600/80">{{ t('tradeAudit.rejectCount') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ summary.rejectCount }}</p>
            </div>
            <div class="rounded-[1.35rem] border px-4 py-4" :class="getRateTone(rejectRatePercent)">
              <p class="text-[11px] uppercase tracking-[0.18em]">{{ t('tradeAudit.rejectRate') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ formatPercent(summary.rejectRate) }}</p>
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
              <p class="mt-2 text-sm leading-6 text-muted">{{ t('tradeAudit.description') }}</p>
            </div>

            <div class="space-y-3">
              <AppSelect v-model="filters.result" :options="resultOptions" />
              <AppInput v-model="filters.username" :placeholder="t('tradeAudit.usernamePlaceholder')" />
              <AppInput v-model="filters.rejectCode" :placeholder="t('tradeAudit.rejectCodePlaceholder')" />
              <AppInput v-model="filters.from" type="datetime-local" :placeholder="t('tradeAudit.from')" />
              <AppInput v-model="filters.to" type="datetime-local" :placeholder="t('tradeAudit.to')" />
              <AppSelect v-model="filters.size" :options="sizeOptions" />
              <AppSelect v-model="filters.bucketSec" :options="bucketOptions" />
            </div>

            <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
              <AppButton :disabled="loading || summaryLoading || trendLoading" @click="refreshAll()">
                {{ t('tradeAudit.refresh') }}
              </AppButton>
              <AppButton variant="secondary" :disabled="auditPage.list.length === 0" @click="exportAudit">
                {{ t('tradeAudit.export') }}
              </AppButton>
            </div>
          </div>
        </AppCard>

        <AppCard class="overflow-hidden">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.topRejectCodes') }}</p>
              <p class="mt-2 text-sm text-muted">{{ summary.topRejectCodes.length }}</p>
            </div>
          </div>

          <div v-if="summaryLoading" class="py-8">
            <AppLoadingState />
          </div>

          <AppEmptyState v-else-if="summary.topRejectCodes.length === 0" :title="t('tradeAudit.noRejectCodes')" />

          <div v-else class="mt-4 space-y-3">
            <div
              v-for="item in summary.topRejectCodes"
              :key="item.rejectCode"
              class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3"
            >
              <div class="flex items-center justify-between gap-3">
                <p class="font-mono text-xs text-text">{{ item.rejectCode }}</p>
                <span class="text-sm font-semibold text-text">{{ item.total }}</span>
              </div>
              <div class="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted/80">
                <div
                  class="h-full rounded-full bg-[linear-gradient(90deg,rgba(244,63,94,0.82),rgba(251,146,60,0.7))]"
                  :style="{ width: `${summary.rejectCount ? Math.max((item.total / summary.rejectCount) * 100, 6) : 0}%` }"
                ></div>
              </div>
            </div>
          </div>
        </AppCard>
      </div>

      <div class="space-y-6">
        <AppCard class="overflow-hidden">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.trendTitle') }}</p>
              <p class="mt-2 text-sm text-muted">{{ filters.bucketSec }}s</p>
            </div>
          </div>

          <div v-if="trendLoading" class="py-10">
            <AppLoadingState />
          </div>

          <AppEmptyState v-else-if="trend.length === 0" :title="t('tradeAudit.noTrend')" />

          <div v-else class="mt-4 space-y-3">
            <div
              v-for="item in trend"
              :key="`${item.bucketStartTs}-${item.totalCount}-${item.rejectCount}`"
              class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-4"
            >
              <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p class="text-sm font-medium text-text">{{ formatDateTime(item.bucketStartTs) }}</p>
                  <p class="mt-1 text-xs text-muted">
                    {{ t('tradeAudit.recentBucketTotal') }} {{ item.totalCount }} |
                    {{ t('tradeAudit.recentBucketSuccess') }} {{ item.successCount }} |
                    {{ t('tradeAudit.recentBucketReject') }} {{ item.rejectCount }}
                  </p>
                </div>
                <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getRateTone(Number(item.rejectRate || 0) * 100)">
                  {{ formatPercent(item.rejectRate) }}
                </span>
              </div>

              <div class="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted/80">
                <div
                  class="h-full rounded-full bg-[linear-gradient(90deg,rgba(14,165,233,0.85),rgba(16,185,129,0.72))]"
                  :style="{ width: `${maxTrendTotal ? Math.max((item.totalCount / maxTrendTotal) * 100, 4) : 0}%` }"
                ></div>
              </div>
            </div>
          </div>
        </AppCard>

        <AppCard class="overflow-hidden">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.recordsTitle') }}</p>
              <p class="mt-2 text-base font-semibold text-text">{{ auditPage.total }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                {{ t('tradeAudit.successRows') }}: {{ successRows.length }}
              </span>
              <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                {{ t('tradeAudit.rejectRows') }}: {{ rejectRows.length }}
              </span>
            </div>
          </div>
        </AppCard>

        <div v-if="loading" class="py-10">
          <AppLoadingState />
        </div>

        <AppEmptyState v-else-if="auditPage.list.length === 0" :title="t('tradeAudit.empty')" />

        <div v-else class="space-y-4">
          <AppCard
            v-for="item in auditPage.list"
            :key="item.id"
            :padded="false"
            class="overflow-hidden"
          >
            <div class="border p-5">
              <div class="flex flex-col gap-4">
                <div class="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getResultTone(item.result)">
                        {{ normalizeResult(item.result) || '--' }}
                      </span>
                      <span class="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
                        {{ formatDateTime(item.createdAt) }}
                      </span>
                    </div>

                    <p class="mt-3 text-lg font-semibold tracking-[-0.02em] text-text">
                      {{ item.action || '--' }}
                    </p>
                    <p class="mt-1 text-sm text-muted">
                      {{ item.username || '--' }} | IP {{ item.requestIp || '--' }}
                    </p>
                  </div>

                  <div class="grid gap-2 sm:grid-cols-2 xl:min-w-[24rem] xl:grid-cols-2">
                    <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-3 py-3">
                      <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.rejectCode') }}</p>
                      <p class="mt-2 font-mono text-xs text-text">{{ normalizeRejectCode(item) || '--' }}</p>
                    </div>
                    <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-3 py-3">
                      <div class="flex items-center justify-between gap-3">
                        <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.traceId') }}</p>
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

                <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.accountId') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ item.accountId ?? '--' }}</p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.orderId') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ item.orderId ?? '--' }}</p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.symbol') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ item.symbol || '--' }}</p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.orderStatus') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ item.orderStatus || '--' }}</p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.result') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ normalizeResult(item.result) || '--' }}</p>
                  </div>
                </div>

                <div v-if="item.reason" class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                  <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('tradeAudit.reason') }}</p>
                  <p class="mt-2 break-all text-sm leading-6 text-text">{{ item.reason }}</p>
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
  </section>
</template>
