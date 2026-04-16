<script setup lang="ts">
import { AppButton, AppCard, AppSelect, PageHeader, StatCard } from '../components/ui'
import PriceKlineChart from '../components/dashboard/PriceKlineChart.vue'
import { useDashboardPage } from '../composables/useDashboardPage'

const {
  t,
  stats,
  severities,
  channelStatuses,
  recentEvents,
  ruleCoverage,
  totalCoverage,
  livePriceValue,
  livePriceHint,
  reconnectPriceSocket,
  klineCandles,
  klineIntervalMs,
  latestCandle,
  klineChangePercent,
  formatPrice,
  instOptions,
  selectedInstId,
  onSelectedInstIdChange,
  selectedKlineInterval,
  klineIntervalOptions,
  onSelectedKlineIntervalChange,
  klineLoading,
  klineErrorMessage,
} = useDashboardPage()
</script>

<template>
  <section class="space-y-6">
    <div class="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.9fr)]">
      <AppCard class="overflow-hidden">
        <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-2xl">
            <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">
              {{ t('dashboard.heroEyebrow') }}
            </p>
            <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
              {{ t('dashboard.heroTitle') }}
            </h2>
            <p class="mt-3 text-sm leading-6 text-muted">
              {{ t('dashboard.heroDescription') }}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/78 px-4 py-4">
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('dashboard.signalLabel') }}</p>
              <p class="mt-3 text-lg font-semibold text-text">{{ livePriceValue }}</p>
              <p class="mt-2 text-sm leading-6 text-muted">{{ livePriceHint }}</p>
              <AppButton class="mt-3" size="sm" variant="secondary" @click="reconnectPriceSocket">
                {{ t('dashboard.reconnectWs') }}
              </AppButton>
            </div>
            <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/78 px-4 py-4">
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('dashboard.windowLabel') }}</p>
              <p class="mt-3 text-lg font-semibold text-text">{{ t('dashboard.last24Hours') }}</p>
              <p class="mt-2 text-sm leading-6 text-muted">{{ t('dashboard.windowHint') }}</p>
            </div>
          </div>
        </div>
      </AppCard>

      <AppCard muted>
        <PageHeader :title="t('dashboard.severityMix')" :description="t('dashboard.severityMixHint')" />

        <div class="mt-6 space-y-3">
          <div
            v-for="item in severities"
            :key="item.label"
            class="rounded-[1.25rem] border border-border/80 bg-surface/78 px-4 py-3"
          >
            <div class="flex items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <span class="h-2.5 w-2.5 rounded-full shadow-[0_0_12px_currentColor]" :class="item.dot"></span>
                <span class="text-sm font-medium text-text">{{ item.label }}</span>
              </div>
              <span class="text-sm text-muted">{{ item.value }}</span>
            </div>
          </div>
        </div>
      </AppCard>
    </div>

    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <StatCard
        v-for="item in stats"
        :key="item.label"
        :label="item.label"
        :value="item.value"
        :hint="item.hint"
        :hint-class="item.tone"
      />
    </div>

    <div class="grid gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,0.95fr)]">
      <AppCard class="overflow-hidden">
        <PageHeader :title="t('dashboard.priceKline')" :description="t('dashboard.priceKlineDescription')">
          <template #actions>
            <div class="flex items-center gap-2">
              <div class="min-w-[180px]">
                <p class="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('dashboard.selectInst') }}</p>
                <AppSelect :model-value="selectedInstId" :options="instOptions" @update:model-value="onSelectedInstIdChange" />
              </div>
              <div class="min-w-[120px]">
                <p class="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('dashboard.klineInterval') }}</p>
                <AppSelect :model-value="selectedKlineInterval" :options="klineIntervalOptions" @update:model-value="onSelectedKlineIntervalChange" />
              </div>
            </div>
          </template>
        </PageHeader>

        <div class="mt-6 rounded-[1.5rem] border border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface-muted)/0.6),transparent)] p-4">
          <div class="grid gap-3 sm:grid-cols-4">
            <div class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3">
              <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('dashboard.klineOpen') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ formatPrice(latestCandle?.open) }}</p>
            </div>
            <div class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3">
              <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('dashboard.klineHigh') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ formatPrice(latestCandle?.high) }}</p>
            </div>
            <div class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3">
              <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('dashboard.klineLow') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ formatPrice(latestCandle?.low) }}</p>
            </div>
            <div class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3">
              <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('dashboard.klineClose') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ formatPrice(latestCandle?.close) }}</p>
            </div>
            <div class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3">
              <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('dashboard.klineChange') }}</p>
              <p class="mt-2 text-lg font-semibold" :class="klineChangePercent !== null && klineChangePercent >= 0 ? 'text-emerald-600' : 'text-rose-600'">
                {{ klineChangePercent === null ? '--' : `${klineChangePercent >= 0 ? '+' : ''}${klineChangePercent.toFixed(2)}%` }}
              </p>
            </div>
          </div>

          <p v-if="klineErrorMessage" class="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {{ klineErrorMessage }}
          </p>
          <p v-if="klineLoading" class="mt-4 text-xs text-muted">
            {{ t('dashboard.klineLoading') }}
          </p>

          <PriceKlineChart
            v-if="klineCandles.length > 0"
            class="mt-5"
            :candles="klineCandles"
            :interval-ms="klineIntervalMs"
          />
          <div v-else class="mt-5 rounded-[1.25rem] border border-border/80 bg-slate-950/95 px-4 py-16 text-center text-sm text-slate-300">
            {{ t('dashboard.klineWaiting') }}
          </div>
        </div>
      </AppCard>

      <AppCard class="overflow-hidden">
        <PageHeader :title="t('dashboard.channelHealth')" :description="t('dashboard.channelHealthDescription')" />

        <div class="mt-6 space-y-3">
          <div
            v-for="item in channelStatuses"
            :key="item.label"
            class="rounded-[1.2rem] border border-border/80 bg-surface-muted/72 px-4 py-4"
          >
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <p class="text-sm font-semibold text-text">{{ item.label }}</p>
                <p class="mt-2 text-sm leading-6 text-muted">{{ item.hint }}</p>
              </div>
              <div class="shrink-0 text-right">
                <span class="inline-flex items-center gap-2 rounded-full border border-border/80 bg-surface px-3 py-1 text-xs font-medium">
                  <span class="h-2.5 w-2.5 rounded-full" :class="item.dot"></span>
                  <span :class="item.tone">{{ item.value }}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </AppCard>
    </div>

    <div class="grid gap-6 xl:grid-cols-[minmax(320px,0.95fr)_minmax(0,1.05fr)]">
      <AppCard>
        <PageHeader :title="t('dashboard.recentSignals')" :description="t('dashboard.recentSignalsDescription')" />

        <div class="mt-6 space-y-4">
          <div
            v-for="item in recentEvents"
            :key="`${item.time}-${item.title}`"
            class="rounded-[1.25rem] border border-border/80 bg-surface-muted/68 px-4 py-4"
          >
            <div class="flex items-start gap-4">
              <div class="rounded-full border px-3 py-1 text-xs font-medium" :class="item.tone">
                {{ item.time }}
              </div>
              <div class="min-w-0">
                <p class="text-sm font-semibold text-text">{{ item.title }}</p>
                <p class="mt-2 text-sm leading-6 text-muted">{{ item.detail }}</p>
              </div>
            </div>
          </div>
        </div>
      </AppCard>

      <AppCard>
        <PageHeader :title="t('dashboard.ruleCoverage')" :description="t('dashboard.ruleCoverageDescription')" />

        <div class="mt-6 space-y-4">
          <div
            v-for="item in ruleCoverage"
            :key="item.label"
            class="rounded-[1.25rem] border border-border/80 bg-surface-muted/68 px-4 py-4"
          >
            <div class="flex items-center justify-between gap-4">
              <p class="text-sm font-semibold text-text">{{ item.label }}</p>
              <p class="text-sm text-muted">{{ item.value }} / {{ totalCoverage }}</p>
            </div>
            <div class="mt-3 h-2.5 overflow-hidden rounded-full bg-border/60">
              <div
                class="h-full rounded-full"
                :class="item.tone"
                :style="{ width: `${(item.value / totalCoverage) * 100}%` }"
              />
            </div>
          </div>
        </div>
      </AppCard>
    </div>
  </section>
</template>
