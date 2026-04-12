<script setup lang="ts">
import { AppCard, PageHeader, StatCard } from '../components/ui'
import { useDashboardPage } from '../composables/useDashboardPage'

const {
  t,
  stats,
  severities,
  trendPoints,
  trendPolyline,
  criticalPolyline,
  areaPolyline,
  channelStatuses,
  recentEvents,
  ruleCoverage,
  totalCoverage,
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
              <p class="mt-3 text-lg font-semibold text-text">{{ t('dashboard.signalValue') }}</p>
              <p class="mt-2 text-sm leading-6 text-muted">{{ t('dashboard.signalHint') }}</p>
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
        <PageHeader :title="t('dashboard.alertTrend')" :description="t('dashboard.trendDescription')">
          <template #actions>
            <div class="rounded-full border border-border/80 bg-surface-muted/82 px-3 py-1 text-xs font-medium text-muted">
              {{ t('dashboard.last24Hours') }}
            </div>
          </template>
        </PageHeader>

        <div class="mt-6 rounded-[1.5rem] border border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface-muted)/0.6),transparent)] p-4">
          <div class="grid gap-3 sm:grid-cols-3">
            <div class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3">
              <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('dashboard.peakAlerts') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">63</p>
            </div>
            <div class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3">
              <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('dashboard.criticalPeak') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">8</p>
            </div>
            <div class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3">
              <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('dashboard.trendBias') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ t('dashboard.trendBiasUpward') }}</p>
            </div>
          </div>

          <div class="mt-5 overflow-hidden rounded-[1.25rem] border border-border/80 bg-slate-950/95 p-4">
            <svg viewBox="0 0 100 100" class="h-64 w-full">
              <defs>
                <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stop-color="rgba(56,189,248,0.35)" />
                  <stop offset="100%" stop-color="rgba(56,189,248,0)" />
                </linearGradient>
              </defs>

              <g>
                <line
                  v-for="line in [0, 25, 50, 75, 100]"
                  :key="line"
                  x1="0"
                  :y1="line"
                  x2="100"
                  :y2="line"
                  stroke="rgba(148,163,184,0.14)"
                  stroke-dasharray="1.5 2.5"
                />
              </g>

              <polygon :points="areaPolyline" fill="url(#trend-fill)" />
              <polyline
                :points="trendPolyline"
                fill="none"
                stroke="rgb(56,189,248)"
                stroke-width="2.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <polyline
                :points="criticalPolyline"
                fill="none"
                stroke="rgb(251,113,133)"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-dasharray="2 2"
              />

              <circle
                v-for="(point, index) in trendPoints"
                :key="point.hour"
                :cx="(index / Math.max(trendPoints.length - 1, 1)) * 100"
                :cy="100 - (point.alerts / 63) * 100"
                r="1.6"
                fill="rgb(125,211,252)"
              />
            </svg>

            <div class="mt-4 grid grid-cols-4 gap-3 text-xs text-slate-400 sm:grid-cols-8">
              <div v-for="point in trendPoints" :key="point.hour" class="space-y-1">
                <p>{{ point.hour }}</p>
                <p class="text-slate-200">{{ point.alerts }}</p>
              </div>
            </div>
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
