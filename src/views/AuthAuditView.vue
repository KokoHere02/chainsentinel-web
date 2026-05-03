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
const latestRecord = computed(() => records.value[0] ?? null)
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
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-2xl">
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
          <div class="rounded-[1.3rem] border border-border/70 bg-surface-muted/60 px-4 py-4">
            <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.totalRecords') }}</p>
            <p class="mt-3 text-2xl font-semibold text-text">{{ records.length }}</p>
          </div>
          <div class="rounded-[1.3rem] border border-border/70 bg-surface-muted/60 px-4 py-4">
            <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.successRecords') }}</p>
            <p class="mt-3 text-2xl font-semibold text-text">{{ successRecords }}</p>
          </div>
          <div class="rounded-[1.3rem] border border-border/70 bg-surface-muted/60 px-4 py-4">
            <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.failedRecords') }}</p>
            <p class="mt-3 text-2xl font-semibold text-text">{{ failedRecords }}</p>
          </div>
        </div>
      </div>
    </AppCard>

    <AppCard muted>
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.latestRecord') }}</p>
          <p class="mt-2 text-sm font-semibold text-text">{{ latestRecord?.action || '--' }}</p>
        </div>
        <p class="text-xs text-muted">{{ formatDateTime(latestRecord?.createdAt) }}</p>
      </div>
    </AppCard>

    <AppCard>
      <div class="grid gap-3 xl:grid-cols-[minmax(0,1fr)_180px_180px_minmax(0,220px)_minmax(0,220px)_auto_auto]">
        <AppInput v-model="keyword" :placeholder="t('authAudit.searchPlaceholder')" />
        <AppSelect v-model="limit" :options="limitOptions" />
        <AppSelect v-model="resultFilter" :options="resultOptions" />
        <AppInput v-model="startTime" type="datetime-local" :placeholder="t('authAudit.startTime')" />
        <AppInput v-model="endTime" type="datetime-local" :placeholder="t('authAudit.endTime')" />
        <AppButton :disabled="loading" @click="fetchAudit">{{ t('authAudit.refresh') }}</AppButton>
        <AppButton variant="secondary" :disabled="filteredRecords.length === 0" @click="exportAudit">
          {{ t('authAudit.export') }}
        </AppButton>
      </div>
    </AppCard>

    <div v-if="loading" class="py-10">
      <AppLoadingState />
    </div>

    <AppEmptyState v-else-if="filteredRecords.length === 0" :title="t('authAudit.empty')" />

    <div v-else class="space-y-4">
      <AppCard
        v-for="(item, index) in pagedRecords"
        :key="`${item.traceId || item.action}-${index}`"
        muted
        class="overflow-hidden"
      >
        <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-3">
              <span class="rounded-full border border-border/70 bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
                {{ item.requestMethod || '--' }}
              </span>
              <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getResultClass(item.result)">
                {{ item.result || '--' }}
              </span>
              <span class="truncate text-sm font-semibold text-text">{{ item.action }}</span>
            </div>

            <div class="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-3 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.requestPath') }}</p>
                <p class="mt-2 break-all text-xs text-text">{{ item.requestPath || '--' }}</p>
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
                <p class="mt-2 break-all text-xs text-text">{{ item.traceId || '--' }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-3 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.requestIp') }}</p>
                <p class="mt-2 text-xs text-text">{{ item.requestIp || '--' }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-3 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.createdAt') }}</p>
                <p class="mt-2 text-xs text-text">{{ formatDateTime(item.createdAt) }}</p>
              </div>
            </div>

            <div v-if="item.reason" class="mt-4 rounded-[1rem] border border-border/60 bg-surface/70 px-3 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authAudit.reason') }}</p>
              <p class="mt-2 text-sm text-text">{{ item.reason }}</p>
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
  </section>
</template>
