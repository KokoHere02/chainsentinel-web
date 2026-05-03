<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useRouter } from 'vue-router'

import { AppAlert, AppButton, AppCard, AppSelect, PageHeader } from '../components/ui'
import PriceKlineChart from '../components/dashboard/PriceKlineChart.vue'
import { useMarketKline } from '../composables/useMarketKline'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const searchFeedback = computed(() => {
  const instId = typeof route.query.instId === 'string' ? route.query.instId.trim() : ''
  return instId ? `instId=${instId}` : ''
})

const {
  livePriceValue,
  livePriceHint,
  reconnectPriceSocket,
  klineCandles,
  klineIntervalMs,
  latestCandle,
  klineChangePercent,
  formatPrice,
  formatKlineChangePercent,
  instOptions,
  selectedInstId,
  onSelectedInstIdChange,
  selectedKlineInterval,
  klineIntervalOptions,
  onSelectedKlineIntervalChange,
  klineLoading,
  klineErrorMessage,
  canLoadOlderHistory,
  loadingOlderHistory,
  loadOlderHistoryCandles,
} = useMarketKline({ t })

onMounted(() => {
  const instIdRaw = route.query.instId
  if (typeof instIdRaw !== 'string' || !instIdRaw.trim()) {
    return
  }

  const normalized = instIdRaw.trim().toUpperCase()
  const matched = instOptions.value.find((item) => String(item.value).toUpperCase() === normalized)
  if (matched) {
    onSelectedInstIdChange(String(matched.value))
  }
})

function clearSearchFeedback() {
  void router.replace({
    query: {
      ...route.query,
      instId: undefined,
    },
  })
}
</script>

<template>
  <section class="space-y-6">
    <AppAlert v-if="searchFeedback" variant="info">
      <div class="flex items-center justify-between gap-3">
        <span>{{ t('common.searchApplied', { value: searchFeedback }) }}</span>
        <AppButton size="sm" variant="secondary" @click="clearSearchFeedback">{{ t('common.clear') }}</AppButton>
      </div>
    </AppAlert>
    <AppCard class="overflow-hidden">
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-2xl">
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">
            {{ t('marketAnalysis.eyebrow') }}
          </p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
            {{ t('marketAnalysis.title') }}
          </h2>
          <p class="mt-3 text-sm leading-6 text-muted">
            {{ t('marketAnalysis.description') }}
          </p>
        </div>

        <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/78 px-4 py-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('dashboard.signalLabel') }}</p>
          <p class="mt-3 text-lg font-semibold text-text">{{ livePriceValue }}</p>
          <p class="mt-2 text-sm leading-6 text-muted">{{ livePriceHint }}</p>
          <AppButton class="mt-3" size="sm" variant="secondary" @click="reconnectPriceSocket">
            {{ t('dashboard.reconnectWs') }}
          </AppButton>
        </div>
      </div>
    </AppCard>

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
        <div class="grid gap-3 sm:grid-cols-5">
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
	              {{ formatKlineChangePercent(klineChangePercent) }}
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
          :can-load-older="canLoadOlderHistory"
          :loading-older="loadingOlderHistory"
          @request-older="loadOlderHistoryCandles"
        />
        <div v-else class="mt-5 rounded-[1.25rem] border border-border/80 bg-slate-950/95 px-4 py-16 text-center text-sm text-slate-300">
          {{ t('dashboard.klineWaiting') }}
        </div>
      </div>
    </AppCard>
  </section>
</template>
