<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { AppButton, AppCard, AppEmptyState, AppInput, AppLoadingState, AppSelect, PaginationBar } from '../components/ui'
import { executeApi, getAuthAudit } from '../api'
import { useAppStore } from '../stores/app'
import { formatDateTime as formatDateTimeValue } from '../utils/formatters'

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
const pageSize = 10
const records = ref<AuthAuditItem[]>([])
const copiedTraceId = ref('')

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
      [item.action, item.result, item.reason, item.requestPath, item.traceId, item.requestIp, item.requestMethod]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))

    if (!matchedKeyword) return false

    if (resultFilter.value) {
      const normalizedResult = (item.result || '').toUpperCase()
      if (resultFilter.value === 'SUCCESS' && normalizedResult !== 'SUCCESS') return false
      if (resultFilter.value === 'FAILED' && normalizedResult === 'SUCCESS') return false
    }

    if (!start && !end) return true

    const current = item.createdAt ? new Date(item.createdAt).getTime() : NaN
    if (Number.isNaN(current)) return false
    if (start && current < start) return false
    if (end && current > end) return false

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

function formatDateTime(value?: string) {
  return formatDateTimeValue(value, { locale: locale.value, hour12: false })
}

function getResultClass(result?: string) {
  return result?.toUpperCase() === 'SUCCESS'
    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
    : 'border-rose-500/25 bg-rose-500/10 text-rose-600'
}

function getMethodClass(method?: string) {
  const normalized = String(method || '').toUpperCase()
  if (normalized === 'POST') return 'border-sky-500/25 bg-sky-500/10 text-sky-600'
  if (normalized === 'PATCH' || normalized === 'PUT') return 'border-amber-500/25 bg-amber-500/10 text-amber-600'
  if (normalized === 'DELETE') return 'border-rose-500/25 bg-rose-500/10 text-rose-600'
  return 'border-border/70 bg-surface text-muted'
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

function clearFilters() {
  keyword.value = ''
  resultFilter.value = ''
  startTime.value = ''
  endTime.value = ''
  page.value = 1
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
  <section class="space-y-5 pb-10">
    <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">
          {{ t('authAudit.eyebrow') }}
        </p>
        <h2 class="mt-2 text-2xl font-semibold tracking-[-0.02em] text-text">
          {{ t('authAudit.title') }}
        </h2>
      </div>
      <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
        <span class="rounded-full border border-border/70 bg-surface px-3 py-1 text-xs font-medium text-muted">
          {{ t('authAudit.totalRecords') }}: <span class="text-text">{{ records.length }}</span>
        </span>
        <span class="rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {{ t('authAudit.successRecords') }}: <span class="text-text">{{ successRecords }}</span>
        </span>
        <span class="rounded-full border border-rose-500/20 bg-rose-500/5 px-3 py-1 text-xs font-medium text-rose-700 dark:text-rose-300">
          {{ t('authAudit.failedRecords') }}: <span class="text-text">{{ failedRecords }}</span>
        </span>
      </div>
    </div>

    <AppCard :padded="false" class="overflow-hidden">
      <div class="border-b border-border/70 px-4 py-4 sm:px-5">
        <div class="space-y-4">
          <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-text">{{ t('authAudit.totalRecords') }}</p>
              <p class="mt-1 text-xs text-muted">{{ pageSummary }}</p>
            </div>

            <div class="flex flex-wrap gap-2 xl:justify-end">
              <AppButton class="shrink-0 whitespace-nowrap" size="sm" variant="secondary" :disabled="loading" @click="fetchAudit">
                {{ t('authAudit.refresh') }}
              </AppButton>
              <AppButton
                class="shrink-0 whitespace-nowrap"
                size="sm"
                variant="secondary"
                :disabled="!keyword && !resultFilter && !startTime && !endTime"
                @click="clearFilters"
              >
                {{ t('common.clear') }}
              </AppButton>
              <AppButton class="shrink-0 whitespace-nowrap" size="sm" :disabled="filteredRecords.length === 0" @click="exportAudit">
                {{ t('authAudit.export') }}
              </AppButton>
            </div>
          </div>

          <div class="rounded-xl border border-border/70 bg-background/45 p-4">
            <div class="space-y-3">
              <label class="grid max-w-[520px] gap-1.5">
                <span class="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('common.search') }}</span>
                <AppInput v-model="keyword" :placeholder="t('authAudit.searchPlaceholder')" />
              </label>

              <div class="grid max-w-[900px] gap-3 sm:grid-cols-2 xl:grid-cols-[180px_140px_220px_220px]">
                <label class="grid gap-1.5">
                  <span class="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('authAudit.result') }}</span>
                  <AppSelect v-model="resultFilter" :options="resultOptions" />
                </label>
                <label class="grid gap-1.5">
                  <span class="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('authAudit.limit') }}</span>
                  <AppSelect v-model="limit" :options="limitOptions" />
                </label>
                <label class="grid gap-1.5">
                  <span class="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('authAudit.startTime') }}</span>
                  <AppInput v-model="startTime" type="datetime-local" :placeholder="t('authAudit.startTime')" />
                </label>
                <label class="grid gap-1.5">
                  <span class="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('authAudit.endTime') }}</span>
                  <AppInput v-model="endTime" type="datetime-local" :placeholder="t('authAudit.endTime')" />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="loading" class="py-12">
        <AppLoadingState />
      </div>

      <AppEmptyState v-else-if="filteredRecords.length === 0" class="py-12" :title="t('authAudit.empty')" />

      <template v-else>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[1180px] table-fixed text-left">
            <thead class="sticky top-0 z-[1]">
              <tr class="border-b border-border/70 bg-surface text-[11px] uppercase tracking-wide text-muted shadow-[0_1px_0_rgba(148,163,184,0.14)]">
                <th class="w-[220px] px-4 py-3">{{ t('authAudit.action') }}</th>
                <th class="w-[120px] px-4 py-3">{{ t('authAudit.result') }}</th>
                <th class="w-[110px] px-4 py-3">{{ t('authAudit.requestMethod') }}</th>
                <th class="px-4 py-3">{{ t('authAudit.requestPath') }}</th>
                <th class="w-[150px] px-4 py-3">{{ t('authAudit.requestIp') }}</th>
                <th class="w-[210px] px-4 py-3">{{ t('authAudit.createdAt') }}</th>
                <th class="w-[260px] px-4 py-3 text-right">{{ t('authAudit.traceId') }}</th>
              </tr>
            </thead>
            <tbody class="text-sm">
              <tr
                v-for="(item, index) in pagedRecords"
                :key="`${item.traceId || item.action}-${index}`"
                class="border-b border-border/50 transition-colors duration-200 last:border-0 hover:bg-surface-muted/35"
              >
                <td class="px-4 py-4 align-top">
                  <div class="min-w-0">
                    <p class="truncate font-semibold text-text">{{ item.action || '--' }}</p>
                    <p v-if="item.reason" class="mt-1 truncate text-xs text-rose-600">{{ item.reason }}</p>
                  </div>
                </td>
                <td class="px-4 py-4 align-top">
                  <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getResultClass(item.result)">
                    {{ item.result || '--' }}
                  </span>
                </td>
                <td class="px-4 py-4 align-top">
                  <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getMethodClass(item.requestMethod)">
                    {{ item.requestMethod || '--' }}
                  </span>
                </td>
                <td class="px-4 py-4 align-top">
                  <p class="break-all font-mono text-xs leading-5 text-text">{{ item.requestPath || '--' }}</p>
                </td>
                <td class="px-4 py-4 align-top font-mono text-xs text-muted">{{ item.requestIp || '--' }}</td>
                <td class="px-4 py-4 align-top text-muted">{{ formatDateTime(item.createdAt) }}</td>
                <td class="px-4 py-4 align-top">
                  <div class="flex justify-end gap-2">
                    <p class="max-w-[190px] truncate font-mono text-xs text-muted">{{ item.traceId || '--' }}</p>
                    <button
                      v-if="item.traceId"
                      type="button"
                      class="shrink-0 cursor-pointer text-xs font-medium text-primary transition-colors duration-200 hover:text-primary/80"
                      @click="copyTraceId(item.traceId)"
                    >
                      {{ copiedTraceId === item.traceId ? t('common.copied') : t('common.copy') }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="border-t border-border/70 px-4 py-3 sm:px-5">
          <PaginationBar
            :summary="pageSummary"
            :prev-disabled="!canGoPrevious"
            :next-disabled="!canGoNext"
            @previous="previousPage"
            @next="nextPage"
          />
        </div>
      </template>
    </AppCard>
  </section>
</template>
