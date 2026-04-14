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
} from '../components/ui'
import { useHealthScannerPage } from '../composables/useHealthScannerPage'

const {
  t,
  loadingHealth,
  runningScanner,
  loadingChains,
  loadingChainDetail,
  creatingAddress,
  creatingToken,
  creatingChain,
  refreshingPriceConfig,
  refreshingPriceWsConfig,
  loadingFailureSummary,
  retryingFailedAlerts,
  retryingSingleInternalAlert,
  evaluatingPriceRules,
  loadingRuleHitStats,
  loadingPriceTicks,
  loadingPriceTickAggregate,
  errorMessage,
  successMessage,
  addressErrorMessage,
  addressSuccessMessage,
  tokenErrorMessage,
  tokenSuccessMessage,
  chainErrorMessage,
  chainSuccessMessage,
  internalErrorMessage,
  internalSuccessMessage,
  health,
  latestScanResult,
  latestCreatedAddress,
  latestCreatedToken,
  latestCreatedChain,
  scanHistory,
  chains,
  selectedChain,
  selectedChainKey,
  failureSummary,
  lastFailedAlert,
  batchRetryResult,
  priceRuntimeRefreshResult,
  priceWsRuntimeRefreshResult,
  priceRuleEvaluateResult,
  ruleHitStats,
  priceTicks,
  priceTickAggregate,
  retryInternalAlertResult,
  scannerMode,
  scannerTimesInput,
  addressForm,
  tokenForm,
  chainForm,
  retryFailedLimitInput,
  retryInternalAlertIdInput,
  priceQueryForm,
  scannerModeOptions,
  addressEnabledOptions,
  selectedChainOptions,
  parsedTimes,
  parsedRetryFailedLimit,
  parsedRetryInternalAlertId,
  fetchHealthStatus,
  triggerScanner,
  submitAddress,
  submitToken,
  fetchChains,
  fetchChainDetail,
  submitChain,
  runRefreshPriceConfig,
  runRefreshPriceWsConfig,
  fetchFailureInsights,
  runRetryFailedAlerts,
  runEvaluatePriceRules,
  fetchRuleHitStatsData,
  runRetryInternalAlert,
  fetchPriceTicksData,
  fetchPriceTickAggregateData,
  getHealthStatusClass,
  getHistoryStatusText,
  getHistoryStatusClass,
  getHistoryModeText,
  getHistoryDetailText,
  formatFallbackValue,
  formatDateTime,
  onScannerModeModelChange,
  onAddressEnabledModelChange,
  onTokenEnabledModelChange,
  onChainEnabledModelChange,
  onSelectedChainModelChange,
} = useHealthScannerPage()
</script>

<template>
  <section class="space-y-6">
    <AppCard class="overflow-hidden">
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-2xl">
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('healthScanner.eyebrow') }}</p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">{{ t('healthScanner.title') }}</h2>
          <p class="mt-3 text-sm leading-6 text-muted">
            {{ t('healthScanner.description') }}
          </p>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 px-4 py-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.healthLabel') }}</p>
            <p
              class="mt-3 text-lg font-semibold"
              :class="health ? getHealthStatusClass(health.status) : 'text-muted'"
            >
              {{ health ? formatFallbackValue(health.status) : '--' }}
            </p>
            <p class="mt-2 text-sm leading-6 text-muted">
              {{ t('healthScanner.healthHint') }}
            </p>
          </div>
          <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 px-4 py-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.lastRunLabel') }}</p>
            <p class="mt-3 text-lg font-semibold text-text">
              {{ latestScanResult ? formatDateTime(latestScanResult.executedAt) : '--' }}
            </p>
            <p class="mt-2 text-sm leading-6 text-muted">
              {{ t('healthScanner.lastRunHint') }}
            </p>
          </div>
        </div>
      </div>
    </AppCard>

    <AppAlert v-if="errorMessage">
      {{ errorMessage }}
    </AppAlert>

    <AppAlert v-if="successMessage" variant="info">
      {{ successMessage }}
    </AppAlert>

    <AppCard>
      <div class="space-y-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.runConfig') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.runConfigHint') }}</p>
        </div>

        <div class="grid gap-3 md:grid-cols-3">
          <AppSelect
            :model-value="scannerMode"
            :options="scannerModeOptions"
            @update:model-value="onScannerModeModelChange"
          />
          <AppInput
            v-model="scannerTimesInput"
            type="number"
            min="1"
            :placeholder="t('healthScanner.times')"
          />
          <div class="flex gap-2">
            <AppButton :disabled="runningScanner" @click="triggerScanner">
              {{ runningScanner ? t('healthScanner.running') : t('healthScanner.runNow') }}
            </AppButton>
            <AppButton variant="secondary" :disabled="loadingHealth" @click="fetchHealthStatus">
              {{ t('healthScanner.refreshHealth') }}
            </AppButton>
          </div>
        </div>

        <p class="text-xs text-muted">
          {{ t('healthScanner.effectiveTimes', { times: parsedTimes }) }}
        </p>
      </div>
    </AppCard>

    <AppCard>
      <div class="space-y-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.addressConfig') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.addressConfigHint') }}</p>
        </div>

        <AppAlert v-if="addressErrorMessage">
          {{ addressErrorMessage }}
        </AppAlert>

        <AppAlert v-if="addressSuccessMessage" variant="info">
          {{ addressSuccessMessage }}
        </AppAlert>

        <div class="grid gap-3 md:grid-cols-5">
          <AppInput
            v-model="addressForm.chain"
            type="text"
            :placeholder="t('healthScanner.addressChain')"
          />
          <AppInput
            v-model="addressForm.address"
            type="text"
            :placeholder="t('healthScanner.addressValue')"
          />
          <AppInput
            v-model="addressForm.tag"
            type="text"
            :placeholder="t('healthScanner.addressTag')"
          />
          <AppSelect
            :model-value="addressForm.enabled ? 'true' : 'false'"
            :options="addressEnabledOptions"
            @update:model-value="onAddressEnabledModelChange"
          />
          <AppButton :disabled="creatingAddress" @click="submitAddress">
            {{ creatingAddress ? t('healthScanner.addressCreating') : t('healthScanner.addressCreate') }}
          </AppButton>
        </div>

        <p class="text-xs text-muted">
          {{ t('healthScanner.addressLatest', { value: latestCreatedAddress?.id ?? '--' }) }}
        </p>
      </div>
    </AppCard>

    <AppCard>
      <div class="space-y-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.tokenConfig') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.tokenConfigHint') }}</p>
        </div>

        <AppAlert v-if="tokenErrorMessage">
          {{ tokenErrorMessage }}
        </AppAlert>

        <AppAlert v-if="tokenSuccessMessage" variant="info">
          {{ tokenSuccessMessage }}
        </AppAlert>

        <div class="grid gap-3 md:grid-cols-5">
          <AppInput v-model="tokenForm.chain" type="text" :placeholder="t('healthScanner.tokenChain')" />
          <AppInput v-model="tokenForm.tokenContract" type="text" :placeholder="t('healthScanner.tokenContract')" />
          <AppInput v-model="tokenForm.symbol" type="text" :placeholder="t('healthScanner.tokenSymbol')" />
          <AppSelect
            :model-value="tokenForm.enabled ? 'true' : 'false'"
            :options="addressEnabledOptions"
            @update:model-value="onTokenEnabledModelChange"
          />
          <AppButton :disabled="creatingToken" @click="submitToken">
            {{ creatingToken ? t('healthScanner.tokenCreating') : t('healthScanner.tokenCreate') }}
          </AppButton>
        </div>

        <p class="text-xs text-muted">
          {{ t('healthScanner.tokenLatest', { value: latestCreatedToken?.id ?? '--' }) }}
        </p>
      </div>
    </AppCard>

    <AppCard>
      <div class="space-y-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.chainConfig') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.chainConfigHint') }}</p>
        </div>

        <AppAlert v-if="chainErrorMessage">
          {{ chainErrorMessage }}
        </AppAlert>

        <AppAlert v-if="chainSuccessMessage" variant="info">
          {{ chainSuccessMessage }}
        </AppAlert>

        <div class="grid gap-3 md:grid-cols-6">
          <AppInput v-model="chainForm.chain" type="text" :placeholder="t('healthScanner.chainName')" />
          <AppInput v-model="chainForm.network" type="text" :placeholder="t('healthScanner.chainNetwork')" />
          <AppInput v-model="chainForm.rpcUrl" type="text" :placeholder="t('healthScanner.chainRpcUrl')" />
          <AppInput v-model="chainForm.confirmRequired" type="number" min="0" :placeholder="t('healthScanner.chainConfirmRequired')" />
          <AppSelect
            :model-value="chainForm.enabled ? 'true' : 'false'"
            :options="addressEnabledOptions"
            @update:model-value="onChainEnabledModelChange"
          />
          <AppButton :disabled="creatingChain" @click="submitChain">
            {{ creatingChain ? t('healthScanner.chainCreating') : t('healthScanner.chainCreate') }}
          </AppButton>
        </div>

        <div class="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <AppSelect
            :model-value="selectedChainKey"
            :options="selectedChainOptions"
            @update:model-value="onSelectedChainModelChange"
          />
          <AppButton variant="secondary" :disabled="loadingChainDetail || selectedChainOptions.length === 0" @click="fetchChainDetail">
            {{ t('healthScanner.chainDetailRefresh') }}
          </AppButton>
          <AppButton variant="secondary" :disabled="loadingChains" @click="fetchChains">
            {{ t('healthScanner.chainListRefresh') }}
          </AppButton>
        </div>

        <p class="text-xs text-muted">
          {{ t('healthScanner.chainLatest', { value: latestCreatedChain?.id ?? '--' }) }}
        </p>
      </div>
    </AppCard>

    <DataTableShell
      columns-class="grid grid-cols-[120px_120px_minmax(220px,1fr)_120px_100px]"
      :headers="[
        t('healthScanner.chainName'),
        t('healthScanner.chainNetwork'),
        t('healthScanner.chainRpcUrl'),
        t('healthScanner.chainConfirmRequired'),
        t('healthScanner.chainEnabled'),
      ]"
    >
      <AppEmptyState v-if="chains.length === 0" :title="t('healthScanner.chainEmpty')" />
      <template v-else>
        <div
          v-for="item in chains"
          :key="item.id"
          class="grid grid-cols-[120px_120px_minmax(220px,1fr)_120px_100px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
        >
          <span class="text-text">{{ item.chain }}</span>
          <span class="text-muted">{{ item.network }}</span>
          <span class="truncate text-muted" :title="item.rpcUrl">{{ item.rpcUrl }}</span>
          <span class="text-muted">{{ item.confirmRequired }}</span>
          <span class="text-muted">{{ item.enabled ? t('common.enabled') : t('common.disabled') }}</span>
        </div>
      </template>
    </DataTableShell>

    <DataTableShell
      columns-class="grid grid-cols-[120px_120px_minmax(220px,1fr)_120px_100px]"
      :headers="[
        t('healthScanner.chainName'),
        t('healthScanner.chainNetwork'),
        t('healthScanner.chainRpcUrl'),
        t('healthScanner.chainConfirmRequired'),
        t('healthScanner.chainEnabled'),
      ]"
    >
      <AppLoadingState v-if="loadingChainDetail" :label="t('healthScanner.chainDetailLoading')" />
      <div
        v-else
        class="grid grid-cols-[120px_120px_minmax(220px,1fr)_120px_100px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
      >
        <span class="text-text">{{ selectedChain?.chain ?? '--' }}</span>
        <span class="text-muted">{{ selectedChain?.network ?? '--' }}</span>
        <span class="truncate text-muted" :title="selectedChain?.rpcUrl ?? ''">{{ selectedChain?.rpcUrl ?? '--' }}</span>
        <span class="text-muted">{{ selectedChain?.confirmRequired ?? '--' }}</span>
        <span class="text-muted">{{ selectedChain ? (selectedChain.enabled ? t('common.enabled') : t('common.disabled')) : '--' }}</span>
      </div>
    </DataTableShell>

    <AppCard>
      <div class="space-y-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalOps') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.internalOpsHint') }}</p>
        </div>

        <AppAlert v-if="internalErrorMessage">
          {{ internalErrorMessage }}
        </AppAlert>

        <AppAlert v-if="internalSuccessMessage" variant="info">
          {{ internalSuccessMessage }}
        </AppAlert>

        <div class="flex flex-wrap gap-2">
          <AppButton variant="secondary" :disabled="refreshingPriceConfig" @click="runRefreshPriceConfig">
            {{ refreshingPriceConfig ? t('common.updating') : t('healthScanner.internalRefreshPriceConfig') }}
          </AppButton>
          <AppButton variant="secondary" :disabled="refreshingPriceWsConfig" @click="runRefreshPriceWsConfig">
            {{ refreshingPriceWsConfig ? t('common.updating') : t('healthScanner.internalRefreshPriceWsConfig') }}
          </AppButton>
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

        <div class="grid gap-3 md:grid-cols-[160px_auto]">
          <AppInput v-model="retryFailedLimitInput" type="number" min="1" :placeholder="t('healthScanner.internalRetryLimit')" />
          <AppButton :disabled="retryingFailedAlerts" @click="runRetryFailedAlerts">
            {{ retryingFailedAlerts ? t('common.updating') : t('healthScanner.internalRetryFailed') }}
          </AppButton>
        </div>
        <p class="text-xs text-muted">
          {{ t('healthScanner.internalRetryLimitEffective', { value: parsedRetryFailedLimit }) }}
        </p>

        <div class="grid gap-3 md:grid-cols-[160px_auto]">
          <AppInput v-model="retryInternalAlertIdInput" type="number" min="1" :placeholder="t('healthScanner.internalRetrySingleId')" />
          <AppButton :disabled="retryingSingleInternalAlert" @click="runRetryInternalAlert">
            {{ retryingSingleInternalAlert ? t('common.updating') : t('healthScanner.internalRetrySingle') }}
          </AppButton>
        </div>
        <p class="text-xs text-muted">
          {{ t('healthScanner.internalRetrySingleEffective', { value: parsedRetryInternalAlertId ?? '--' }) }}
        </p>

        <div class="grid gap-3 md:grid-cols-6">
          <AppInput v-model="priceQueryForm.provider" type="text" :placeholder="t('healthScanner.internalPriceProvider')" />
          <AppInput v-model="priceQueryForm.instId" type="text" :placeholder="t('healthScanner.internalPriceInstId')" />
          <AppInput v-model="priceQueryForm.from" type="number" :placeholder="t('healthScanner.internalPriceFrom')" />
          <AppInput v-model="priceQueryForm.to" type="number" :placeholder="t('healthScanner.internalPriceTo')" />
          <AppInput v-model="priceQueryForm.limit" type="number" min="1" :placeholder="t('healthScanner.internalPriceLimit')" />
          <AppInput v-model="priceQueryForm.bucketMs" type="number" min="1" :placeholder="t('healthScanner.internalPriceBucketMs')" />
        </div>
        <div class="flex flex-wrap gap-2">
          <AppButton variant="secondary" :disabled="loadingPriceTicks" @click="fetchPriceTicksData">
            {{ loadingPriceTicks ? t('common.loading') : t('healthScanner.internalFetchPriceTicks') }}
          </AppButton>
          <AppButton variant="secondary" :disabled="loadingPriceTickAggregate" @click="fetchPriceTickAggregateData">
            {{ loadingPriceTickAggregate ? t('common.loading') : t('healthScanner.internalFetchPriceAggregate') }}
          </AppButton>
        </div>
      </div>
    </AppCard>

    <div class="grid gap-4 xl:grid-cols-2">
      <AppCard>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalFailureSummary') }}</p>
        <pre class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100">{{ failureSummary ? JSON.stringify(failureSummary, null, 2) : '--' }}</pre>
      </AppCard>
      <AppCard>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalLastFailedAlert') }}</p>
        <pre class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100">{{ lastFailedAlert ? JSON.stringify(lastFailedAlert, null, 2) : '--' }}</pre>
      </AppCard>
      <AppCard>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalBatchRetryResult') }}</p>
        <pre class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100">{{ batchRetryResult ? JSON.stringify(batchRetryResult, null, 2) : '--' }}</pre>
      </AppCard>
      <AppCard>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalPriceEvaluateResult') }}</p>
        <pre class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100">{{ priceRuleEvaluateResult ? JSON.stringify(priceRuleEvaluateResult, null, 2) : '--' }}</pre>
      </AppCard>
      <AppCard>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalRefreshPriceResult') }}</p>
        <pre class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100">{{ priceRuntimeRefreshResult ? JSON.stringify(priceRuntimeRefreshResult, null, 2) : '--' }}</pre>
      </AppCard>
      <AppCard>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalRefreshPriceWsResult') }}</p>
        <pre class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100">{{ priceWsRuntimeRefreshResult ? JSON.stringify(priceWsRuntimeRefreshResult, null, 2) : '--' }}</pre>
      </AppCard>
      <AppCard>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.internalRetrySingleResult') }}</p>
        <pre class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100">{{ retryInternalAlertResult ? JSON.stringify(retryInternalAlertResult, null, 2) : '--' }}</pre>
      </AppCard>
    </div>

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
          <pre class="overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs leading-6 text-slate-100">{{ JSON.stringify(item, null, 2) }}</pre>
        </div>
      </template>
    </DataTableShell>

    <DataTableShell
      columns-class="grid grid-cols-[180px_160px_1fr]"
      :headers="[t('healthScanner.item'), t('healthScanner.status'), t('healthScanner.time')]"
    >
      <AppLoadingState v-if="loadingHealth && !health" :label="t('healthScanner.loadingHealth')" />

      <div
        v-else
        class="grid grid-cols-[180px_160px_1fr] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
      >
        <span class="text-text">{{ health ? formatFallbackValue(health.name) : '--' }}</span>
        <span
          class="font-medium"
          :class="health ? getHealthStatusClass(health.status) : 'text-muted'"
        >
          {{ health ? formatFallbackValue(health.status) : '--' }}
        </span>
        <span class="text-muted">{{ health ? formatDateTime(health.time) : '--' }}</span>
      </div>
    </DataTableShell>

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
      <AppEmptyState
        v-if="scanHistory.length === 0"
        :title="t('healthScanner.noHistory')"
      />

      <template v-else>
        <div
          v-for="item in scanHistory"
          :key="item.id"
          class="grid grid-cols-[220px_160px_100px_120px_minmax(280px,1fr)] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
        >
          <span class="text-muted">{{ formatDateTime(item.executedAt) }}</span>
          <span class="text-text">{{ getHistoryModeText(item.mode) }}</span>
          <span class="text-muted">{{ item.times }}</span>
          <span class="font-medium" :class="getHistoryStatusClass(item)">
            {{ getHistoryStatusText(item) }}
          </span>
          <span class="text-muted">{{ getHistoryDetailText(item) }}</span>
        </div>
      </template>
    </DataTableShell>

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
