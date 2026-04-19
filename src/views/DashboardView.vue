<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { PageHeader } from '../components/ui'
import { useDashboardPage } from '../composables/useDashboardPage'
import { formatNumber, formatPercent } from '../utils/formatters'

const {
  t,
  stats,
  severities,
  recentEvents,
  ruleCoverage,
  totalCoverage,
} = useDashboardPage()

const { locale } = useI18n()

function formatDashboardNumber(value: number) {
  return formatNumber(value, {
    locale: locale.value,
    maximumFractionDigits: 0,
  })
}

function formatDashboardPercentFromRatio(value: number) {
  return formatPercent(value, {
    locale: locale.value,
    isRatio: true,
    maximumFractionDigits: 0,
  })
}
</script>

<template>
  <section class="space-y-8 pb-10">
    <!-- Hero Header with Cyber Grid and Beam Effect -->
    <div class="relative overflow-hidden rounded-[2.5rem] border border-primary/20 bg-surface/10 px-8 py-10 shadow-panel backdrop-blur-2xl border-beam cyber-grid">
      <div class="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div class="max-w-3xl">
          <div class="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary">
            <span class="relative flex h-2 w-2">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
              <span class="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
            </span>
            {{ t('dashboard.heroEyebrow') }}
          </div>
          <h2 class="mt-6 text-4xl font-black tracking-tight text-text sm:text-5xl">
            {{ t('dashboard.heroTitle') }}
          </h2>
          <p class="mt-4 text-lg font-medium leading-relaxed text-muted/90">
            {{ t('dashboard.heroDescription') }}
          </p>
        </div>

        <div class="shrink-0">
          <div class="rounded-3xl border border-white/5 bg-white/5 p-1 backdrop-blur-3xl">
            <div class="rounded-[1.4rem] border border-primary/20 bg-primary/5 px-6 py-6 text-center">
              <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">{{ t('dashboard.windowLabel') }}</p>
              <p class="mt-2 text-2xl font-black text-text">{{ t('dashboard.last24Hours') }}</p>
              <div class="mt-4 flex justify-center gap-1">
                <div v-for="i in 5" :key="i" class="h-6 w-1 rounded-full bg-primary/20" :class="{'animate-pulse bg-primary/60': i === 3}"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Decorative background elements -->
      <div class="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-[100px]"></div>
      <div class="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-accent/10 blur-[100px]"></div>
    </div>

    <!-- Stats Row: Borderless with vibrant indicators -->
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div v-for="item in stats" :key="item.label" class="group relative overflow-hidden rounded-3xl p-1 transition-all duration-300 hover:-translate-y-1">
        <div class="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
        <div class="relative h-full rounded-[1.4rem] bg-surface/40 p-6 backdrop-blur-xl">
          <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted/60 group-hover:text-primary/70 transition-colors">{{ item.label }}</p>
          <p class="mt-4 text-3xl font-black tracking-tight text-text">{{ item.value }}</p>
          <div class="mt-4 flex items-center gap-2">
            <div class="h-1 flex-1 overflow-hidden rounded-full bg-border/20">
              <div class="h-full bg-primary/50" :style="{ width: '65%' }"></div>
            </div>
            <span class="text-[10px] font-bold text-muted/40 uppercase tracking-tighter">{{ item.hint }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <!-- Signals Section: Modern Timeline Style -->
      <div class="relative rounded-[2rem] border border-border/40 bg-surface/20 p-8 backdrop-blur-xl">
        <div class="mb-8 flex items-center justify-between">
          <PageHeader :title="t('dashboard.recentSignals')" :description="t('dashboard.recentSignalsDescription')" />
	          <button class="rounded-full bg-surface/60 px-4 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-all">
	            {{ t('dashboard.viewAll') }}
	          </button>
        </div>

        <div class="space-y-6">
          <div
            v-for="(item, idx) in recentEvents"
            :key="`${item.time}-${item.title}`"
            class="relative flex gap-6 pl-6 before:absolute before:bottom-0 before:left-0 before:top-8 before:w-px before:bg-gradient-to-b before:from-primary/40 before:to-transparent"
            :class="{'before:to-border/10': idx !== recentEvents.length - 1}"
          >
            <div class="absolute left-[-4px] top-2 h-2 w-2 rounded-full border border-primary bg-background shadow-[0_0_8px_hsl(var(--primary))]"></div>
            <div class="flex-1 rounded-2xl border border-border/30 bg-surface/30 p-5 transition-all hover:bg-surface/50 hover:border-primary/20">
              <div class="flex items-center justify-between mb-2">
                <span class="text-[10px] font-black uppercase tracking-widest text-primary/60">{{ item.time }}</span>
	                <span class="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">{{ item.toneLabel }}</span>
              </div>
              <p class="text-sm font-bold text-text">{{ item.title }}</p>
              <p class="mt-2 text-xs leading-relaxed text-muted/80">{{ item.detail }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="space-y-6">
        <!-- Severity Mix: Glass List -->
        <div class="relative rounded-[2rem] border border-primary/20 bg-primary/5 p-8 backdrop-blur-xl">
          <PageHeader :title="t('dashboard.severityMix')" :description="t('dashboard.severityMixHint')" />
          <div class="mt-8 flex flex-wrap gap-2">
            <div
              v-for="item in severities"
              :key="item.label"
              class="flex flex-1 min-w-[120px] flex-col rounded-2xl border border-border/40 bg-surface/60 p-4 transition-all hover:border-primary/40"
            >
              <div class="flex items-center gap-2 mb-3">
                <span class="h-2 w-2 rounded-full" :class="item.dot"></span>
                <span class="text-[10px] font-bold uppercase tracking-wider text-muted">{{ item.label }}</span>
              </div>
              <span class="text-2xl font-black text-text">{{ item.value }}</span>
            </div>
          </div>
        </div>

        <!-- Rule Coverage: Compact Dynamic Style -->
        <div class="relative rounded-[2rem] border border-border/40 bg-surface/20 p-8 backdrop-blur-xl">
          <PageHeader :title="t('dashboard.ruleCoverage')" :description="t('dashboard.ruleCoverageDescription')" />
          <div class="mt-6 grid gap-3">
            <div
              v-for="item in ruleCoverage"
              :key="item.label"
              class="group flex items-center gap-4 rounded-xl border border-transparent bg-surface-muted/30 p-3 hover:bg-surface-muted/50 transition-colors"
            >
	              <div class="h-10 w-10 flex shrink-0 items-center justify-center rounded-lg bg-surface/80 text-xs font-bold text-primary group-hover:scale-110 transition-transform">
	                {{ formatDashboardPercentFromRatio(item.value / (totalCoverage || 1)) }}
	              </div>
	              <div class="flex-1 min-w-0">
	                <div class="flex items-center justify-between mb-1.5">
	                  <p class="truncate text-xs font-bold text-text">{{ item.label }}</p>
	                  <p class="text-[10px] font-medium text-muted">{{ formatDashboardNumber(item.value) }}/{{ formatDashboardNumber(totalCoverage) }}</p>
	                </div>
                <div class="h-1 w-full overflow-hidden rounded-full bg-border/20">
                  <div class="h-full rounded-full transition-all duration-1000" :class="item.tone" :style="{ width: `${(item.value / totalCoverage) * 100}%` }" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
