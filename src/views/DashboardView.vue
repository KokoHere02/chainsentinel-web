<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import { AppAlert, AppButton, AppCard, AppLoadingState, PageHeader, StatCard } from '../components/ui'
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
  <section class="space-y-6 pb-10">
    <AppCard class="relative overflow-hidden">
      <div class="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 bg-gradient-to-l from-primary/10 to-transparent lg:block"></div>
      <div class="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div class="max-w-3xl">
          <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">
            {{ t('dashboard.heroEyebrow') }}
          </p>
          <h2 class="mt-3 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
            {{ t('dashboard.heroTitle') }}
          </h2>
          <p class="mt-3 text-sm leading-6 text-muted sm:text-base">
            {{ t('dashboard.heroDescription') }}
          </p>
        </div>

        <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <div class="ui-chip inline-flex w-fit items-center gap-2">
            <span class="data-dot"></span>
            <span>{{ t('dashboard.windowLabel') }}: {{ t('dashboard.last24Hours') }}</span>
          </div>
          <AppButton variant="primary" :disabled="loading" @click="fetchDashboard">
            {{ t('common.search') }}
          </AppButton>
        </div>
      </div>
    </AppCard>

    <AppLoadingState v-if="loading" :label="t('common.loading')" />

    <AppAlert v-else-if="errorMessage" variant="error">
      {{ errorMessage }}
    </AppAlert>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        v-for="item in stats"
        :key="item.label"
        :label="item.label"
        :value="formatDashboardNumber(item.value)"
        :hint="item.hint"
      />
    </div>

    <div class="grid gap-6 xl:grid-cols-[1fr_1.05fr]">
      <AppCard>
        <div class="flex flex-col gap-5">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div class="max-w-2xl">
              <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">
                {{ t('dashboard.ingestConfigEyebrow') }}
              </p>
              <h3 class="mt-3 text-xl font-semibold tracking-tight text-text">
                {{ t('dashboard.ingestConfigTitle') }}
              </h3>
              <p class="mt-2 text-sm leading-6 text-muted">
                {{ t('dashboard.ingestConfigDescription') }}
              </p>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="rounded-2xl border border-border/60 bg-surface/60 p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('dashboard.ingestEnabled') }}</p>
              <p class="mt-2 text-2xl font-black text-text">
                {{ tickIngestSummary.enabled === null ? '--' : (tickIngestSummary.enabled ? t('common.enabled') : t('common.disabled')) }}
              </p>
            </div>
            <div class="rounded-2xl border border-border/60 bg-surface/60 p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('dashboard.ingestBatchSize') }}</p>
              <p class="mt-2 text-2xl font-black text-text">
                {{ tickIngestSummary.batchSize === null ? '--' : formatDashboardNumber(tickIngestSummary.batchSize) }}
              </p>
            </div>
            <div class="rounded-2xl border border-border/60 bg-surface/60 p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('dashboard.ingestFlushIntervalMs') }}</p>
              <p class="mt-2 text-2xl font-black text-text">
                {{ tickIngestSummary.flushIntervalMs === null ? '--' : formatDashboardNumber(tickIngestSummary.flushIntervalMs) }}
              </p>
            </div>
            <div class="rounded-2xl border border-border/60 bg-surface/60 p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('dashboard.ingestMinPersistChangeRatio') }}</p>
              <p class="mt-2 text-2xl font-black text-text">
                {{ tickIngestSummary.minPersistChangeRatio === null ? '--' : formatDashboardPercentFromRatio(tickIngestSummary.minPersistChangeRatio) }}
              </p>
            </div>
            <div class="rounded-2xl border border-border/60 bg-surface/60 p-4 sm:col-span-2">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('dashboard.ingestHighWatermark') }}</p>
              <p class="mt-2 text-2xl font-black text-text">
                {{ tickIngestSummary.highWatermark === null ? '--' : formatDashboardNumber(tickIngestSummary.highWatermark) }}
              </p>
            </div>
          </div>
        </div>
      </AppCard>

      <AppCard>
        <div class="flex flex-col gap-5">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div class="max-w-2xl">
              <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">
                {{ t('dashboard.ingestHealthEyebrow') }}
              </p>
              <h3 class="mt-3 text-xl font-semibold tracking-tight text-text">
                {{ t('dashboard.ingestHealthTitle') }}
              </h3>
              <p class="mt-2 text-sm leading-6 text-muted">
                {{ t('dashboard.ingestHealthDescription') }}
              </p>
            </div>
            <span class="inline-flex w-fit rounded-full border px-3 py-1 text-xs font-semibold" :class="getIngestHealthTone(tickIngestSummary.status)">
              {{ tickIngestSummary.status }}
            </span>
          </div>

          <div class="rounded-2xl border border-border/60 bg-surface/60 p-4">
            <div class="flex items-end justify-between gap-4">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {{ t('dashboard.ingestQueueFillRatio') }}
                </p>
                <p class="mt-2 text-3xl font-black text-text">
                  {{ tickIngestSummary.queueFillRatio === null ? '--' : formatDashboardPercentFromRatio(tickIngestSummary.queueFillRatio) }}
                </p>
              </div>
              <div class="text-right text-xs text-muted">
                <p>{{ t('dashboard.ingestQueueSize') }}: {{ tickIngestSummary.queueSize === null ? '--' : formatDashboardNumber(tickIngestSummary.queueSize) }}</p>
                <p>{{ t('dashboard.ingestQueueCapacity') }}: {{ tickIngestSummary.queueCapacity === null ? '--' : formatDashboardNumber(tickIngestSummary.queueCapacity) }}</p>
              </div>
            </div>
            <div class="mt-4 h-2 overflow-hidden rounded-full bg-border/30">
              <div
                class="h-full rounded-full bg-primary transition-all"
                :style="{ width: `${Math.min(100, Math.max(0, (tickIngestSummary.queueFillRatio ?? 0) * 100))}%` }"
              ></div>
            </div>
          </div>

          <div v-if="tickIngestSummary.reasons.length > 0" class="flex flex-wrap gap-2">
            <span
              v-for="reason in tickIngestSummary.reasons"
              :key="reason"
              class="rounded-full border border-border/60 bg-surface/70 px-3 py-1 text-xs text-muted"
            >
              {{ reason }}
            </span>
          </div>
        </div>
      </AppCard>
    </div>

    <div class="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
      <AppCard>
        <div class="mb-5">
          <PageHeader :title="t('dashboard.recentSignals')" :description="t('dashboard.recentSignalsDescription')" />
        </div>
        <div class="max-h-[420px] space-y-3 overflow-y-auto pr-2">
          <div
            v-for="(item, idx) in recentEvents"
            :key="item.id"
            class="relative flex gap-4 pl-5 before:absolute before:bottom-0 before:left-0 before:top-8 before:w-px before:bg-gradient-to-b before:from-primary/40 before:to-transparent"
            :class="{ 'before:to-border/10': idx !== recentEvents.length - 1 }"
          >
            <div class="absolute left-[-3px] top-2 h-1.5 w-1.5 rounded-full bg-primary"></div>
            <div class="flex-1 rounded-xl border border-border/50 bg-surface/60 p-3.5">
              <div class="mb-1 flex items-center justify-between">
                <span class="text-[10px] font-bold uppercase tracking-widest text-muted">{{ formatEventTime(item.time) }}</span>
                <span class="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">{{ item.toneLabel }}</span>
              </div>
              <p class="text-sm font-semibold text-text">{{ item.title }}</p>
              <p class="mt-1 text-xs leading-relaxed text-muted">{{ item.detail }}</p>
            </div>
          </div>
          <p v-if="recentEvents.length === 0" class="text-sm text-muted">{{ t('dashboard.emptyRecentSignals') }}</p>
        </div>
      </AppCard>

      <div class="space-y-6">
        <AppCard>
          <PageHeader :title="t('dashboard.severityMix')" :description="t('dashboard.severityMixHint')" />
          <div class="mt-5 grid gap-3">
            <div
              v-for="item in severities"
              :key="item.label"
              class="rounded-xl border border-border/50 bg-surface/60 p-3.5"
            >
              <div class="mb-2 flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="h-2 w-2 rounded-full" :class="item.dot"></span>
                  <span class="text-[11px] font-semibold uppercase tracking-wide text-muted">{{ item.label }}</span>
                </div>
                <span class="text-xl font-bold text-text">{{ formatDashboardNumber(item.value) }}</span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full bg-border/30">
                <div class="h-full rounded-full" :class="item.dot" :style="{ width: severityBarWidth(item.value) }"></div>
              </div>
            </div>
          </div>
        </AppCard>

        <AppCard>
          <PageHeader :title="t('dashboard.ruleCoverage')" :description="t('dashboard.ruleCoverageDescription')" />
          <div class="mt-5 grid gap-3">
            <div
              v-for="item in ruleCoverage"
              :key="item.label"
              class="group rounded-xl border border-border/40 bg-surface/60 p-3.5"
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
                <div class="h-1 w-full overflow-hidden rounded-full bg-border/20">
                  <div class="h-full rounded-full" :class="item.tone" :style="{ width: `${(item.value / (totalCoverage || 1)) * 100}%` }" />
                </div>
              </div>
            </div>
            <p v-if="ruleCoverage.length === 0" class="text-sm text-muted">{{ t('dashboard.emptyRuleCoverage') }}</p>
          </div>
        </AppCard>
      </div>
    </div>

    <AppCard>
      <PageHeader :title="t('dashboard.priceSummary')" :description="t('dashboard.priceSummaryDescription')" />
      <div class="mt-5 overflow-x-auto">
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
            <tr v-for="item in priceSummaryRows" :key="item.instId" class="border-b border-border/50 last:border-0 text-sm">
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
      <PageHeader :title="t('dashboard.backfillSummary')" :description="t('dashboard.backfillSummaryDescription')" />
      <div class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="item in backfillSummaryItems" :key="item.key" class="rounded-xl border border-border/50 bg-surface/60 px-4 py-3">
          <p class="text-[11px] font-semibold uppercase tracking-wide text-muted">{{ item.label }}</p>
          <p class="mt-2 text-2xl font-black text-text">{{ formatDashboardNumber(item.value) }}</p>
        </div>
      </div>
      <p v-if="backfillSummaryItems.length === 0" class="mt-4 text-sm text-muted">{{ t('dashboard.emptyBackfillSummary') }}</p>
    </AppCard>

    <AppCard>
      <PageHeader :title="t('dashboard.backfillTasks')" :description="t('dashboard.backfillTasksDescription')" />
      <div class="mt-5 overflow-x-auto">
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
