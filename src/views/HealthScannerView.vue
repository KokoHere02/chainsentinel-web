<script setup lang="ts">
import {
  AppAlert,
  AppButton,
  AppCard,
  DataTableShell,
  AppEmptyState,
  AppLoadingState,
  AppSelect,
  AppInput,
  JsonPreviewPanel,
} from '../components/ui'
import { useHealthScannerPage } from '../composables/useHealthScannerPage'

const {
  t,
  loadingHealth,
  runningScanner,
  refreshingPriceConfig,
  refreshingPriceWsConfig,
  loadingFailureSummary,
  retryingFailedAlerts,
  retryingSingleInternalAlert,
  evaluatingPriceRules,
  loadingRuleHitStats,
  loadingPriceTicks,
  loadingPriceTickAggregate,
  loadingPriceWsStatus,
  errorMessage,
  successMessage,
  internalErrorMessage,
  internalSuccessMessage,
  health,
  latestScanResult,
  scanHistory,
  failureSummary,
  lastFailedAlert,
  batchRetryResult,
  priceRuntimeRefreshResult,
  priceWsRuntimeRefreshResult,
  priceRuleEvaluateResult,
  ruleHitStats,
  priceTicks,
  priceTickAggregate,
  priceWsStatus,
  retryInternalAlertResult,
  scannerMode,
  scannerTimesInput,
  retryFailedLimitInput,
  retryInternalAlertIdInput,
  priceQueryForm,
  scannerModeOptions,
  parsedTimes,
  parsedRetryFailedLimit,
  parsedRetryInternalAlertId,
  fetchHealthStatus,
  triggerScanner,
  runRefreshPriceConfig,
  runRefreshPriceWsConfig,
  fetchFailureInsights,
  runRetryFailedAlerts,
  runEvaluatePriceRules,
  fetchRuleHitStatsData,
  runRetryInternalAlert,
  fetchPriceTicksData,
  fetchPriceTickAggregateData,
  fetchPriceWsStatusData,
  getHealthStatusClass,
  getHistoryStatusText,
  getHistoryStatusClass,
  getHistoryModeText,
  getHistoryDetailText,
  formatFallbackValue,
  formatDateTime,
  onScannerModeModelChange,
} = useHealthScannerPage()
</script>

<template>
  <section class="space-y-6">
    <AppCard class="overflow-hidden">
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-2xl">
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('healthScanner.eyebrow') }}</p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">{{ t('healthScanner.title') }}</h2>
          <p class="mt-3 text-sm leading-6 text-muted">{{ t('healthScanner.description') }}</p>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 px-4 py-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.healthLabel') }}</p>
            <p class="mt-3 text-lg font-semibold" :class="health ? getHealthStatusClass(health.status) : 'text-muted'">
              {{ health ? formatFallbackValue(health.status) : '--' }}
            </p>
            <p class="mt-2 text-sm leading-6 text-muted">{{ t('healthScanner.healthHint') }}</p>
          </div>
          <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 px-4 py-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.lastRunLabel') }}</p>
            <p class="mt-3 text-lg font-semibold text-text">
              {{ latestScanResult ? formatDateTime(latestScanResult.executedAt) : '--' }}
            </p>
            <p class="mt-2 text-sm leading-6 text-muted">{{ t('healthScanner.lastRunHint') }}</p>
          </div>
        </div>
      </div>
    </AppCard>

    <AppAlert v-if="errorMessage">{{ errorMessage }}</AppAlert>
    <AppAlert v-if="successMessage" variant="info">{{ successMessage }}</AppAlert>

    <AppCard>
      <div class="space-y-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.runConfig') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.runConfigHint') }}</p>
        </div>
        <div class="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
          <AppSelect :model-value="scannerMode" :options="scannerModeOptions" @update:model-value="onScannerModeModelChange" />
          <AppInput v-model="scannerTimesInput" type="number" min="1" :placeholder="t('healthScanner.times')" />
          <div class="flex gap-2">
            <AppButton :disabled="runningScanner" @click="triggerScanner">
              {{ runningScanner ? t('healthScanner.running') : t('healthScanner.runNow') }}
            </AppButton>
            <AppButton variant="secondary" :disabled="loadingHealth" @click="fetchHealthStatus">
              {{ t('healthScanner.refreshHealth') }}
            </AppButton>
          </div>
          <AppButton variant="secondary" :disabled="refreshingPriceConfig" @click="runRefreshPriceConfig">
            {{ refreshingPriceConfig ? t('common.updating') : t('healthScanner.internalRefreshPriceConfig') }}
          </AppButton>
          <AppButton variant="secondary" :disabled="refreshingPriceWsConfig" @click="runRefreshPriceWsConfig">
            {{ refreshingPriceWsConfig ? t('common.updating') : t('healthScanner.internalRefreshPriceWsConfig') }}
          </AppButton>
        </div>
        <p class="text-xs text-muted">{{ t('healthScanner.effectiveTimes', { times: parsedTimes }) }}</p>
      </div>
    </AppCard>

    <AppCard>
      <div class="space-y-5">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalOps') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.internalOpsHint') }}</p>
        </div>
        <AppAlert v-if="internalErrorMessage">{{ internalErrorMessage }}</AppAlert>
        <AppAlert v-if="internalSuccessMessage" variant="info">{{ internalSuccessMessage }}</AppAlert>

        <div class="grid gap-4 xl:grid-cols-3">
          <div class="rounded-[1rem] border border-border/70 bg-surface-muted/55 p-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('healthScanner.internalEvaluatePriceRules') }}</p>
            <div class="mt-3 flex flex-wrap gap-2">
              <AppButton variant="secondary" :disabled="evaluatingPriceRules" @click="runEvaluatePriceRules">
                {{ evaluatingPriceRules ? t('common.updating') : t('healthScanner.internalEvaluatePriceRules') }}
              </AppButton>
              <AppButton variant="secondary" :disabled="loadingFailureSummary" @click="fetchFailureInsights">
                {{ loadingFailureSummary ? t('common.loading') : t('healthScanner.internalFetchFailure') }}
              </AppButton>
              <AppButton variant="secondary" :disabled="loadingRuleHitStats" @click="fetchRuleHitStatsData">
                {{ loadingRuleHitStats ? t('common.loading') : t('healthScanner.internalFetchRuleHitStats') }}
              </AppButton>
            </div>
          </div>

          <div class="rounded-[1rem] border border-border/70 bg-surface-muted/55 p-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('healthScanner.internalRetryFailed') }}</p>
            <div class="mt-3 grid gap-3">
              <div class="grid gap-3 md:grid-cols-[160px_auto]">
                <AppInput v-model="retryFailedLimitInput" type="number" min="1" :placeholder="t('healthScanner.internalRetryLimit')" />
                <AppButton :disabled="retryingFailedAlerts" @click="runRetryFailedAlerts">
                  {{ retryingFailedAlerts ? t('common.updating') : t('healthScanner.internalRetryFailed') }}
                </AppButton>
              </div>
              <p class="text-xs text-muted">{{ t('healthScanner.internalRetryLimitEffective', { value: parsedRetryFailedLimit }) }}</p>
              <div class="grid gap-3 md:grid-cols-[160px_auto]">
                <AppInput v-model="retryInternalAlertIdInput" type="number" min="1" :placeholder="t('healthScanner.internalRetrySingleId')" />
                <AppButton :disabled="retryingSingleInternalAlert" @click="runRetryInternalAlert">
                  {{ retryingSingleInternalAlert ? t('common.updating') : t('healthScanner.internalRetrySingle') }}
                </AppButton>
              </div>
              <p class="text-xs text-muted">
                {{ t('healthScanner.internalRetrySingleEffective', { value: parsedRetryInternalAlertId ?? '--' }) }}
              </p>
            </div>
          </div>

          <div class="rounded-[1rem] border border-border/70 bg-surface-muted/55 p-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('healthScanner.internalFetchPriceTicks') }}</p>
            <div class="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <AppInput v-model="priceQueryForm.provider" type="text" :placeholder="t('healthScanner.internalPriceProvider')" />
              <AppInput v-model="priceQueryForm.instId" type="text" :placeholder="t('healthScanner.internalPriceInstId')" />
              <AppInput v-model="priceQueryForm.from" type="number" :placeholder="t('healthScanner.internalPriceFrom')" />
              <AppInput v-model="priceQueryForm.to" type="number" :placeholder="t('healthScanner.internalPriceTo')" />
              <AppInput v-model="priceQueryForm.limit" type="number" min="1" :placeholder="t('healthScanner.internalPriceLimit')" />
              <AppInput v-model="priceQueryForm.bucketMs" type="number" min="1" :placeholder="t('healthScanner.internalPriceBucketMs')" />
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              <AppButton variant="secondary" :disabled="loadingPriceTicks" @click="fetchPriceTicksData">
                {{ loadingPriceTicks ? t('common.loading') : t('healthScanner.internalFetchPriceTicks') }}
              </AppButton>
              <AppButton variant="secondary" :disabled="loadingPriceTickAggregate" @click="fetchPriceTickAggregateData">
                {{ loadingPriceTickAggregate ? t('common.loading') : t('healthScanner.internalFetchPriceAggregate') }}
              </AppButton>
              <AppButton variant="secondary" :disabled="loadingPriceWsStatus" @click="fetchPriceWsStatusData">
                {{ loadingPriceWsStatus ? t('common.loading') : t('healthScanner.internalFetchPriceWsStatus') }}
              </AppButton>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <details class="rounded-[1rem] border border-border/80 bg-surface/82 p-4">
      <summary class="cursor-pointer text-sm font-semibold text-text">{{ t('healthScanner.internalFailureSummary') }}</summary>
      <div class="mt-4 grid gap-4 xl:grid-cols-2">
        <JsonPreviewPanel :title="t('healthScanner.internalFailureSummary')" :value="failureSummary" />
        <JsonPreviewPanel :title="t('healthScanner.internalLastFailedAlert')" :value="lastFailedAlert" />
        <JsonPreviewPanel :title="t('healthScanner.internalBatchRetryResult')" :value="batchRetryResult" />
        <JsonPreviewPanel :title="t('healthScanner.internalRetrySingleResult')" :value="retryInternalAlertResult" />
      </div>
    </details>

    <details class="rounded-[1rem] border border-border/80 bg-surface/82 p-4">
      <summary class="cursor-pointer text-sm font-semibold text-text">{{ t('healthScanner.internalPriceEvaluateResult') }}</summary>
      <div class="mt-4 grid gap-4 xl:grid-cols-2">
        <JsonPreviewPanel :title="t('healthScanner.internalPriceEvaluateResult')" :value="priceRuleEvaluateResult" />
        <JsonPreviewPanel :title="t('healthScanner.internalRefreshPriceResult')" :value="priceRuntimeRefreshResult" />
        <JsonPreviewPanel :title="t('healthScanner.internalRefreshPriceWsResult')" :value="priceWsRuntimeRefreshResult" />
      </div>
    </details>

    <div class="grid gap-4 xl:grid-cols-2">
      <AppCard>
        <DataTableShell
          columns-class="grid grid-cols-[180px_160px_1fr]"
          :headers="[t('healthScanner.item'), t('healthScanner.status'), t('healthScanner.time')]"
        >
          <AppLoadingState v-if="loadingHealth && !health" :label="t('healthScanner.loadingHealth')" />
          <div v-else class="grid grid-cols-[180px_160px_1fr] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0">
            <span class="text-text">{{ health ? formatFallbackValue(health.name) : '--' }}</span>
            <span class="font-medium" :class="health ? getHealthStatusClass(health.status) : 'text-muted'">
              {{ health ? formatFallbackValue(health.status) : '--' }}
            </span>
            <span class="text-muted">{{ health ? formatDateTime(health.time) : '--' }}</span>
          </div>
        </DataTableShell>
      </AppCard>

      <AppCard>
        <DataTableShell
          columns-class="grid grid-cols-[220px_160px_100px_120px_minmax(280px,1fr)]"
          :headers="[
            t('healthScanner.historyTime'),
            t('healthScanner.historyMode'),
            t('healthScanner.historyTimes'),
            t('healthScanner.historyResult'),
            t('healthScanner.historyDetail'),
          ]"
        >
          <AppEmptyState v-if="scanHistory.length === 0" :title="t('healthScanner.noHistory')" />
          <template v-else>
            <div
              v-for="item in scanHistory"
              :key="item.id"
              class="grid grid-cols-[220px_160px_100px_120px_minmax(280px,1fr)] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
            >
              <span class="text-muted">{{ formatDateTime(item.executedAt) }}</span>
              <span class="text-text">{{ getHistoryModeText(item.mode) }}</span>
              <span class="text-muted">{{ item.times }}</span>
              <span class="font-medium" :class="getHistoryStatusClass(item)">{{ getHistoryStatusText(item) }}</span>
              <span class="text-muted">{{ getHistoryDetailText(item) }}</span>
            </div>
          </template>
        </DataTableShell>
      </AppCard>
    </div>

    <details class="rounded-[1rem] border border-border/80 bg-surface/82 p-4">
      <summary class="cursor-pointer text-sm font-semibold text-text">{{ t('healthScanner.internalRuleHitPayload') }}</summary>
      <div class="mt-4">
        <DataTableShell
          columns-class="grid grid-cols-[80px_minmax(260px,1fr)]"
          :headers="[t('healthScanner.internalRuleHitIndex'), t('healthScanner.internalRuleHitPayload')]"
        >
          <AppEmptyState v-if="ruleHitStats.length === 0" :title="t('healthScanner.internalRuleHitEmpty')" />
          <template v-else>
            <div
              v-for="(item, index) in ruleHitStats"
              :key="index"
              class="grid grid-cols-[80px_minmax(260px,1fr)] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
            >
              <span class="text-muted">{{ index + 1 }}</span>
              <pre class="overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs leading-6 text-slate-100">{{
                JSON.stringify(item, null, 2)
              }}</pre>
            </div>
          </template>
        </DataTableShell>
      </div>
    </details>

    <DataTableShell
      columns-class="grid grid-cols-[140px_140px_140px_140px_140px_1fr]"
      :headers="[
        t('healthScanner.internalPriceProvider'),
        t('healthScanner.internalPriceInstId'),
        t('healthScanner.internalPriceBase'),
        t('healthScanner.internalPriceQuote'),
        t('healthScanner.internalPriceValue'),
        t('healthScanner.internalPriceIngestedAt'),
      ]"
    >
      <AppEmptyState v-if="priceTicks.length === 0" :title="t('healthScanner.internalPriceTicksEmpty')" />
      <template v-else>
        <div
          v-for="item in priceTicks"
          :key="item.id"
          class="grid grid-cols-[140px_140px_140px_140px_140px_1fr] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
        >
          <span class="text-muted">{{ item.providerName }}</span>
          <span class="text-muted">{{ item.instId }}</span>
          <span class="text-muted">{{ item.baseSymbol }}</span>
          <span class="text-muted">{{ item.quoteSymbol }}</span>
          <span class="text-text">{{ item.price }}</span>
          <span class="text-muted">{{ formatDateTime(item.ingestedAt) }}</span>
        </div>
      </template>
    </DataTableShell>

    <DataTableShell
      columns-class="grid grid-cols-[140px_90px_90px_120px_120px_minmax(220px,1fr)]"
      :headers="[
        t('healthScanner.internalPriceWsProvider'),
        t('healthScanner.internalPriceWsStarted'),
        t('healthScanner.internalPriceWsConnected'),
        t('healthScanner.internalPriceWsReconnectAttempts'),
        t('healthScanner.internalPriceWsCachedQueries'),
        t('healthScanner.internalPriceWsLastError'),
      ]"
    >
      <AppEmptyState v-if="priceWsStatus.length === 0" :title="t('healthScanner.internalPriceWsStatusEmpty')" />
      <template v-else>
        <div
          v-for="item in priceWsStatus"
          :key="item.provider"
          class="grid grid-cols-[140px_90px_90px_120px_120px_minmax(220px,1fr)] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
        >
          <span class="text-muted">{{ item.provider }}</span>
          <span class="text-muted">{{ item.started ? 'true' : 'false' }}</span>
          <span class="text-muted">{{ item.connected ? 'true' : 'false' }}</span>
          <span class="text-muted">{{ item.reconnectAttempts }}</span>
          <span class="text-muted">{{ item.cachedQueryCount ?? '--' }}</span>
          <span class="text-muted">{{ item.lastErrorMessage || '--' }}</span>
        </div>
      </template>
    </DataTableShell>

    <DataTableShell
      columns-class="grid grid-cols-[180px_140px_140px_140px_120px]"
      :headers="[
        t('healthScanner.internalPriceBucketStart'),
        t('healthScanner.internalPriceLast'),
        t('healthScanner.internalPriceMin'),
        t('healthScanner.internalPriceMax'),
        t('healthScanner.internalPriceCount'),
      ]"
    >
      <AppEmptyState v-if="priceTickAggregate.length === 0" :title="t('healthScanner.internalPriceAggregateEmpty')" />
      <template v-else>
        <div
          v-for="(item, index) in priceTickAggregate"
          :key="index"
          class="grid grid-cols-[180px_140px_140px_140px_120px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
        >
          <span class="text-muted">{{ item.bucketStartTs }}</span>
          <span class="text-text">{{ item.last }}</span>
          <span class="text-muted">{{ item.min }}</span>
          <span class="text-muted">{{ item.max }}</span>
          <span class="text-muted">{{ item.count }}</span>
        </div>
      </template>
    </DataTableShell>
  </section>
</template>
