<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import { AppAlert, AppButton, AppCard, AppLoadingState, StatCard } from '../components/ui'
import { useDashboardPage } from '../composables/useDashboardPage'
import { formatDateTime, formatNumber, formatPercent } from '../utils/formatters'

const {
  t,
  loading,
  errorMessage,
  stats,
  severities,
  recentEvents,
  ruleCoverage,
  totalCoverage,
  priceSummaryRows,
  backfillSummaryItems,
  backfillTaskRows,
  tickIngestSummary,
  fetchDashboard,
} = useDashboardPage()

const { locale } = useI18n()

function formatDashboardNumber(value: number) {
  return formatNumber(value, {
    locale: locale.value,
    maximumFractionDigits: 0,
  })
}

function formatPrice(value: number | null) {
  if (value === null) return '--'
  return formatNumber(value, {
    locale: locale.value,
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  })
}

function formatChange(value: number | null) {
  if (value === null) return '--'
  const sign = value >= 0 ? '+' : ''
  return `${sign}${formatPercent(value, { locale: locale.value, isRatio: false, maximumFractionDigits: 2 })}`
}

function formatDashboardPercentFromRatio(value: number) {
  return formatPercent(value, {
    locale: locale.value,
    isRatio: true,
    maximumFractionDigits: 0,
  })
}

function formatEventTime(value: string) {
  return formatDateTime(value, {
    locale: locale.value,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function formatTaskStatus(status: string) {
  const upper = status.toUpperCase()
  if (upper === 'SUCCEEDED') return 'bg-emerald-500/10 text-emerald-600'
  if (upper === 'FAILED') return 'bg-rose-500/10 text-rose-600'
  if (upper === 'RUNNING') return 'bg-sky-500/10 text-sky-600'
  return 'bg-amber-500/10 text-amber-600'
}

function severityBarWidth(value: number) {
  const total = severities.value.reduce((sum, item) => sum + item.value, 0)
  if (!total) return '0%'
  return `${(value / total) * 100}%`
}

function getIngestHealthTone(status: string) {
  const normalized = status.trim().toUpperCase()
  if (normalized === 'HEALTHY') return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
  if (normalized === 'WARN') return 'border-amber-500/25 bg-amber-500/10 text-amber-600'
  if (normalized === 'DEGRADED') return 'border-rose-500/25 bg-rose-500/10 text-rose-600'
  if (normalized === 'DISABLED') return 'border-slate-500/20 bg-slate-500/10 text-slate-500'
  return 'border-border/60 bg-surface/60 text-muted'
}
</script>

<template>
  <section class="space-y-4 pb-8">
    <div class="flex flex-col gap-3 border-b border-border/70 pb-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 items-center gap-3">
        <span class="h-2 w-2 rounded-full bg-success shadow-[0_0_12px_hsl(var(--success)/0.75)]"></span>
        <h1 class="truncate text-base font-semibold uppercase text-text">{{ t('routes.dashboard') }}</h1>
        <span class="hidden text-xs text-muted sm:inline">{{ t('dashboard.windowLabel') }} / {{ t('dashboard.last24Hours') }}</span>
      </div>
      <AppButton variant="primary" :disabled="loading" @click="fetchDashboard">
        {{ t('common.search') }}
      </AppButton>
    </div>

    <AppLoadingState v-if="loading" :label="t('common.loading')" />

    <AppAlert v-else-if="errorMessage" variant="error">
      {{ errorMessage }}
    </AppAlert>

    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        v-for="item in stats"
        :key="item.label"
        :label="item.label"
        :value="formatDashboardNumber(item.value)"
        :hint="item.hint"
      />
    </div>

    <div class="grid gap-4 xl:grid-cols-[1fr_1.05fr]">
      <AppCard>
        <div class="flex flex-col gap-4">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-sm font-semibold uppercase text-text">{{ t('dashboard.ingestConfigTitle') }}</h2>
            <span class="text-xs text-muted">{{ t('dashboard.ingestConfigEyebrow') }}</span>
          </div>

          <div class="grid divide-y divide-border/60 border-y border-border/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-5">
            <div class="px-3 py-3">
              <p class="text-[11px] font-semibold uppercase text-muted">{{ t('dashboard.ingestEnabled') }}</p>
              <p class="mt-2 font-mono text-xl font-semibold text-text">
                {{ tickIngestSummary.enabled === null ? '--' : (tickIngestSummary.enabled ? t('common.enabled') : t('common.disabled')) }}
              </p>
            </div>
            <div class="px-3 py-3">
              <p class="text-[11px] font-semibold uppercase text-muted">{{ t('dashboard.ingestBatchSize') }}</p>
              <p class="mt-2 font-mono text-xl font-semibold text-text">
                {{ tickIngestSummary.batchSize === null ? '--' : formatDashboardNumber(tickIngestSummary.batchSize) }}
              </p>
            </div>
            <div class="px-3 py-3">
              <p class="text-[11px] font-semibold uppercase text-muted">{{ t('dashboard.ingestFlushIntervalMs') }}</p>
              <p class="mt-2 font-mono text-xl font-semibold text-text">
                {{ tickIngestSummary.flushIntervalMs === null ? '--' : formatDashboardNumber(tickIngestSummary.flushIntervalMs) }}
              </p>
            </div>
            <div class="px-3 py-3">
              <p class="text-[11px] font-semibold uppercase text-muted">{{ t('dashboard.ingestMinPersistChangeRatio') }}</p>
              <p class="mt-2 font-mono text-xl font-semibold text-text">
                {{ tickIngestSummary.minPersistChangeRatio === null ? '--' : formatDashboardPercentFromRatio(tickIngestSummary.minPersistChangeRatio) }}
              </p>
            </div>
            <div class="px-3 py-3 sm:col-span-2 xl:col-span-1">
              <p class="text-[11px] font-semibold uppercase text-muted">{{ t('dashboard.ingestHighWatermark') }}</p>
              <p class="mt-2 font-mono text-xl font-semibold text-text">
                {{ tickIngestSummary.highWatermark === null ? '--' : formatDashboardNumber(tickIngestSummary.highWatermark) }}
              </p>
            </div>
          </div>
        </div>
      </AppCard>

      <AppCard>
        <div class="flex flex-col gap-4">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-sm font-semibold uppercase text-text">{{ t('dashboard.ingestHealthTitle') }}</h2>
            <span class="inline-flex w-fit border px-2.5 py-1 text-xs font-semibold" :class="getIngestHealthTone(tickIngestSummary.status)">
              {{ tickIngestSummary.status }}
            </span>
          </div>

          <div class="border-y border-border/60 py-3">
            <div class="flex items-end justify-between gap-4">
              <div>
                <p class="text-[11px] font-semibold uppercase text-muted">
                  {{ t('dashboard.ingestQueueFillRatio') }}
                </p>
                <p class="mt-2 font-mono text-3xl font-semibold text-text">
                  {{ tickIngestSummary.queueFillRatio === null ? '--' : formatDashboardPercentFromRatio(tickIngestSummary.queueFillRatio) }}
                </p>
              </div>
              <div class="text-right text-xs text-muted">
                <p>{{ t('dashboard.ingestQueueSize') }}: {{ tickIngestSummary.queueSize === null ? '--' : formatDashboardNumber(tickIngestSummary.queueSize) }}</p>
                <p>{{ t('dashboard.ingestQueueCapacity') }}: {{ tickIngestSummary.queueCapacity === null ? '--' : formatDashboardNumber(tickIngestSummary.queueCapacity) }}</p>
              </div>
            </div>
            <div class="mt-4 h-1.5 overflow-hidden bg-border/40">
              <div
                class="h-full bg-primary transition-all"
                :style="{ width: `${Math.min(100, Math.max(0, (tickIngestSummary.queueFillRatio ?? 0) * 100))}%` }"
              ></div>
            </div>
          </div>

          <div v-if="tickIngestSummary.reasons.length > 0" class="flex flex-wrap gap-2">
            <span
              v-for="reason in tickIngestSummary.reasons"
              :key="reason"
              class="border border-border/70 bg-surface/70 px-2 py-1 text-xs text-muted"
            >
              {{ reason }}
            </span>
          </div>
        </div>
      </AppCard>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
      <AppCard>
        <h2 class="mb-3 text-sm font-semibold uppercase text-text">{{ t('dashboard.recentSignals') }}</h2>
        <div class="max-h-[360px] overflow-y-auto border-y border-border/60">
          <div
            v-for="(item, idx) in recentEvents"
            :key="item.id"
            class="grid grid-cols-[5.5rem_minmax(0,1fr)_5.5rem] items-center gap-3 border-b border-border/50 px-2 py-2 text-sm last:border-0"
            :class="{ 'bg-surface/30': idx % 2 === 0 }"
          >
            <span class="font-mono text-xs text-muted">{{ formatEventTime(item.time) }}</span>
            <p class="truncate font-medium text-text">{{ item.title }}</p>
            <span class="justify-self-end bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">{{ item.toneLabel }}</span>
          </div>
          <p v-if="recentEvents.length === 0" class="text-sm text-muted">{{ t('dashboard.emptyRecentSignals') }}</p>
        </div>
      </AppCard>

      <AppCard>
        <div class="grid gap-5 lg:grid-cols-2 xl:grid-cols-1">
          <div>
            <h2 class="mb-3 text-sm font-semibold uppercase text-text">{{ t('dashboard.severityMix') }}</h2>
            <div class="grid gap-2">
            <div
              v-for="item in severities"
              :key="item.label"
              class="border border-border/60 bg-surface/45 px-3 py-2"
            >
              <div class="mb-2 flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="h-2 w-2 rounded-full" :class="item.dot"></span>
                  <span class="text-[11px] font-semibold uppercase text-muted">{{ item.label }}</span>
                </div>
                <span class="font-mono text-lg font-semibold text-text">{{ formatDashboardNumber(item.value) }}</span>
              </div>
              <div class="h-1 w-full overflow-hidden bg-border/40">
                <div class="h-full" :class="item.dot" :style="{ width: severityBarWidth(item.value) }"></div>
              </div>
            </div>
          </div>
          </div>

          <div>
            <h2 class="mb-3 text-sm font-semibold uppercase text-text">{{ t('dashboard.ruleCoverage') }}</h2>
            <div class="grid gap-2">
            <div
              v-for="item in ruleCoverage"
              :key="item.label"
              class="border border-border/60 bg-surface/45 px-3 py-2"
            >
              <div class="mb-2 flex items-center justify-between">
                <p class="text-[11px] font-semibold text-primary">
                  {{ formatDashboardPercentFromRatio(item.value / (totalCoverage || 1)) }}
                </p>
                <p class="text-[11px] text-muted">{{ formatDashboardNumber(item.value) }}/{{ formatDashboardNumber(totalCoverage) }}</p>
              </div>
              <div>
                <div class="mb-1.5 flex items-center justify-between">
                  <p class="truncate text-xs font-bold text-text">{{ item.label }}</p>
                </div>
                <div class="h-1 w-full overflow-hidden bg-border/30">
                  <div class="h-full" :class="item.tone" :style="{ width: `${(item.value / (totalCoverage || 1)) * 100}%` }" />
                </div>
              </div>
            </div>
            <p v-if="ruleCoverage.length === 0" class="text-sm text-muted">{{ t('dashboard.emptyRuleCoverage') }}</p>
          </div>
          </div>
        </div>
      </AppCard>
    </div>

    <AppCard>
      <h2 class="mb-3 text-sm font-semibold uppercase text-text">{{ t('dashboard.priceSummary') }}</h2>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[760px] table-fixed text-left">
          <thead>
            <tr class="border-b border-border/70 text-[11px] uppercase tracking-wide text-muted">
              <th class="px-3 py-3">{{ t('dashboard.priceInstId') }}</th>
              <th class="px-3 py-3 text-right">{{ t('dashboard.priceLatest') }}</th>
              <th class="px-3 py-3 text-right">{{ t('dashboard.priceBaseline') }}</th>
              <th class="px-3 py-3 text-right">{{ t('dashboard.priceChangePct') }}</th>
              <th class="px-3 py-3 text-right">{{ t('dashboard.priceUpdatedAtCol') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in priceSummaryRows" :key="item.instId" class="border-b border-border/50 text-sm last:border-0">
              <td class="px-3 py-3 font-semibold text-text">{{ item.instId }}</td>
              <td class="px-3 py-3 text-right text-text">{{ formatPrice(item.latestPrice) }}</td>
              <td class="px-3 py-3 text-right text-muted">{{ formatPrice(item.baselinePrice) }}</td>
              <td class="px-3 py-3 text-right" :class="item.changePct !== null && item.changePct >= 0 ? 'text-emerald-600' : 'text-rose-600'">
                {{ formatChange(item.changePct) }}
              </td>
              <td class="px-3 py-3 text-right text-muted">{{ item.latestQuoteTs ? formatDateTime(item.latestQuoteTs, { locale }) : '--' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="priceSummaryRows.length === 0" class="mt-4 text-sm text-muted">{{ t('dashboard.emptyPriceSummary') }}</p>
    </AppCard>

    <AppCard>
      <div class="mb-4 flex flex-col gap-3 border-b border-border/60 pb-4">
        <h2 class="text-sm font-semibold uppercase text-text">{{ t('dashboard.backfillTasks') }}</h2>
        <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="item in backfillSummaryItems" :key="item.key" class="border border-border/50 bg-surface/45 px-3 py-2">
            <p class="text-[11px] font-semibold uppercase text-muted">{{ item.label }}</p>
            <p class="mt-1 font-mono text-xl font-semibold text-text">{{ formatDashboardNumber(item.value) }}</p>
          </div>
        </div>
        <p v-if="backfillSummaryItems.length === 0" class="text-sm text-muted">{{ t('dashboard.emptyBackfillSummary') }}</p>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[980px] table-fixed text-left">
          <thead>
            <tr class="border-b border-border/70 text-[11px] uppercase tracking-wide text-muted">
              <th class="px-3 py-3">{{ t('dashboard.backfillTaskId') }}</th>
              <th class="px-3 py-3">{{ t('dashboard.backfillStatusCol') }}</th>
              <th class="px-3 py-3">{{ t('dashboard.backfillInstId') }}</th>
              <th class="px-3 py-3">{{ t('dashboard.backfillBar') }}</th>
              <th class="px-3 py-3 text-right">{{ t('dashboard.backfillRange') }}</th>
              <th class="px-3 py-3 text-right">{{ t('dashboard.backfillSubmittedAt') }}</th>
              <th class="px-3 py-3 text-right">{{ t('dashboard.backfillFinishedAt') }}</th>
              <th class="px-3 py-3">{{ t('dashboard.backfillError') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in backfillTaskRows" :key="item.taskId" class="border-b border-border/50 last:border-0 text-sm">
              <td class="px-3 py-3 font-semibold text-text truncate">{{ item.taskId }}</td>
              <td class="px-3 py-3">
                <span class="rounded-md px-2 py-1 text-xs font-semibold" :class="formatTaskStatus(item.status)">
                  {{ item.status }}
                </span>
              </td>
              <td class="px-3 py-3 text-text">{{ item.instId }}</td>
              <td class="px-3 py-3 text-muted">{{ item.bar }}</td>
              <td class="px-3 py-3 text-right text-muted">
                {{ item.fromTs ? formatDateTime(item.fromTs, { locale }) : '--' }} ~
                {{ item.toTs ? formatDateTime(item.toTs, { locale }) : '--' }}
              </td>
              <td class="px-3 py-3 text-right text-muted">{{ item.submittedAt !== '--' ? formatEventTime(item.submittedAt) : '--' }}</td>
              <td class="px-3 py-3 text-right text-muted">{{ item.finishedAt !== '--' ? formatEventTime(item.finishedAt) : '--' }}</td>
              <td class="px-3 py-3 text-rose-600 truncate">{{ item.error || '--' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="backfillTaskRows.length === 0" class="mt-4 text-sm text-muted">{{ t('dashboard.emptyBackfillTasks') }}</p>
    </AppCard>
  </section>
</template>
