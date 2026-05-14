<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  AppButton,
  AppEmptyState,
  AppLoadingState,
  AppSelect,
  AppInput,
} from '../components/ui'
import { healthScannerPanelColumnOrder } from '../config/tableColumns'
import { useHealthScannerPage } from '../composables/useHealthScannerPage'

const {
  t,
  loadingHealth,
  runningScanner,
  refreshingPriceConfig,
  refreshingPriceWsConfig,
  retryingFailedAlerts,
  retryingSingleInternalAlert,
  evaluatingPriceRules,
  loadingRuleHitStats,
  loadingPriceTicks,
  loadingPriceTickAggregate,
  loadingPriceWsStatus,
  internalErrorMessage,
  health,
  readiness,
  liveness,
  latestScanResult,
  scanHistory,
  priceWsRuntimeRefreshResult,
  priceRuntimeRefreshResult,
  priceRuleEvaluateResult,
  ruleHitStats,
  priceTicks,
  priceTickAggregate,
  priceWsStatus,
  scannerMode,
  scannerTimesInput,
  retryFailedLimitInput,
  retryInternalAlertIdInput,
  priceQueryForm,
  scannerModeOptions,
  priceInstIdOptions,
  priceProviderOptions,
  parsedTimes,
  fetchHealthStatus,
  triggerScanner,
  runRefreshPriceConfig,
  runRefreshPriceWsConfig,
  runRetryFailedAlerts,
  runEvaluatePriceRules,
  fetchRuleHitStatsData,
  runRetryInternalAlert,
  fetchPriceTicksData,
  fetchPriceTickAggregateData,
  fetchPriceWsStatusData,
  getHealthStatusClass,
  getHealthStatusText,
  getHistoryStatusClass,
  getHistoryModeText,
  getHistoryDetailText,
  formatFallbackValue,
  formatDateTime,
  formatLocalizedNumber,
  formatRatePercent,
  onScannerModeModelChange,
  onPriceInstIdModelChange,
  onPriceProviderModelChange,
} = useHealthScannerPage()

type HealthTabKey = 'scanner' | 'internal' | 'data'

const activeTab = ref<HealthTabKey>('scanner')
const tabItems = computed(() => [
  { key: 'scanner' as const, label: t('healthScanner.runConfig') },
  { key: 'internal' as const, label: t('healthScanner.internalOps') },
  { key: 'data' as const, label: t('healthScanner.internalFetchPriceTicks') },
])

function setActiveTab(key: HealthTabKey) {
  activeTab.value = key
}

const latestHistoryItem = computed(() => scanHistory.value[0] ?? null)
const totalHistoryCount = computed(() => scanHistory.value.length)
const successHistoryCount = computed(() => scanHistory.value.filter((item) => item.success).length)
const historySuccessRateText = computed(() => {
  if (totalHistoryCount.value === 0) return '--'
  const rate = (successHistoryCount.value / totalHistoryCount.value) * 100
  return formatRatePercent(rate)
})
const latestExecutedAtText = computed(() => {
  if (latestScanResult.value?.executedAt) return formatDateTime(latestScanResult.value.executedAt)
  if (latestHistoryItem.value?.executedAt) return formatDateTime(latestHistoryItem.value.executedAt)
  return '--'
})
const scannerPrimaryActionLabel = computed(() =>
  runningScanner.value ? t('healthScanner.running') : t('healthScanner.runNow'),
)
const healthStatusClass = computed(() =>
  health.value ? getHealthStatusClass(health.value.status) : 'text-muted',
)
const healthStatusDotClass = computed(() =>
  health.value ? getHealthStatusClass(health.value.status).replace('text-', 'bg-') : 'bg-muted',
)
const healthStatusText = computed(() =>
  health.value ? getHealthStatusText(health.value.status) : '--',
)
const healthNameText = computed(() =>
  health.value ? formatFallbackValue(health.value.name) : '--',
)
const healthTimeText = computed(() =>
  health.value ? formatDateTime(health.value.time) : '--',
)
const readinessStatusClass = computed(() =>
  readiness.value ? getHealthStatusClass(readiness.value.status) : 'text-muted',
)
const readinessStatusDotClass = computed(() =>
  readiness.value ? getHealthStatusClass(readiness.value.status).replace('text-', 'bg-') : 'bg-muted',
)
const readinessStatusText = computed(() =>
  readiness.value ? getHealthStatusText(readiness.value.status) : '--',
)
const readinessTimeText = computed(() =>
  readiness.value ? formatDateTime(readiness.value.time) : '--',
)
const livenessStatusClass = computed(() =>
  liveness.value ? getHealthStatusClass(liveness.value.status) : 'text-muted',
)
const livenessStatusDotClass = computed(() =>
  liveness.value ? getHealthStatusClass(liveness.value.status).replace('text-', 'bg-') : 'bg-muted',
)
const livenessStatusText = computed(() =>
  liveness.value ? getHealthStatusText(liveness.value.status) : '--',
)
const livenessTimeText = computed(() =>
  liveness.value ? formatDateTime(liveness.value.time) : '--',
)
const limitedScanHistory = computed(() => scanHistory.value.slice(0, 5))

const summaryItems = computed(() => [
  { key: 'run', label: t('healthScanner.summaryLastRun'), value: latestExecutedAtText.value },
  { key: 'total', label: t('healthScanner.summaryTotalRuns'), value: formatLocalizedNumber(totalHistoryCount.value, { maximumFractionDigits: 0 }) },
  { key: 'rate', label: t('healthScanner.summarySuccessRate'), value: historySuccessRateText.value },
  { key: 'health', label: t('healthScanner.summaryHealth'), value: health.value ? getHealthStatusText(health.value.status) : '--' },
])

type InternalActionKey = 'evaluate' | 'stats' | 'refreshPrice' | 'refreshWs'

const internalResultSummary = ref('')
const internalResultTitle = ref('')
const internalResultColumns = ref<string[]>([])
const internalResultRows = ref<Array<Record<string, string>>>([])

const internalActionButtons = computed<
  Array<{
    key: InternalActionKey
    label: string
    action: () => Promise<void>
    loading: boolean
  }>
>(() => [
  {
    key: 'evaluate',
    label: t('healthScanner.internalEvaluatePriceRules'),
    action: runEvaluatePriceRules,
    loading: evaluatingPriceRules.value,
  },
  {
    key: 'stats',
    label: t('healthScanner.internalFetchRuleHitStats'),
    action: fetchRuleHitStatsData,
    loading: loadingRuleHitStats.value,
  },
  {
    key: 'refreshPrice',
    label: t('healthScanner.internalRefreshPriceConfig'),
    action: runRefreshPriceConfig,
    loading: refreshingPriceConfig.value,
  },
  {
    key: 'refreshWs',
    label: t('healthScanner.internalRefreshPriceWsConfig'),
    action: runRefreshPriceWsConfig,
    loading: refreshingPriceWsConfig.value,
  },
])

const dataActionButtons = computed(() => [
  { key: 'ticks', label: t('healthScanner.internalFetchPriceTicks'), action: fetchPriceTicksData, loading: loadingPriceTicks.value },
  { key: 'aggregate', label: t('healthScanner.internalFetchPriceAggregate'), action: fetchPriceTickAggregateData, loading: loadingPriceTickAggregate.value },
  { key: 'ws', label: t('healthScanner.internalFetchPriceWsStatus'), action: fetchPriceWsStatusData, loading: loadingPriceWsStatus.value },
])

const dataPanelsWithColumns = computed(() =>
  dataPanels.value.map((panel) => ({
    ...panel,
    columns: resolvePanelColumns(panel.key, panel.data),
    previewRows: panel.data.slice(0, 12),
  })),
)

function getTabButtonClass(key: HealthTabKey) {
  return activeTab.value === key ? 'bg-primary text-white shadow-md' : 'text-muted hover:text-text'
}

function getActionButtonLabel(loading: boolean, loadingText: string, defaultText: string) {
  return loading ? loadingText : defaultText
}

const dataPanels = computed(() => [
  {
    key: 'ticks',
    title: t('healthScanner.internalFetchPriceTicks'),
    data: priceTicks.value as Array<Record<string, unknown>>,
    emptyText: t('healthScanner.internalPriceTicksEmpty'),
  },
  {
    key: 'aggregate',
    title: t('healthScanner.internalFetchPriceAggregate'),
    data: priceTickAggregate.value as Array<Record<string, unknown>>,
    emptyText: t('healthScanner.internalPriceAggregateEmpty'),
  },
  {
    key: 'ws',
    title: t('healthScanner.internalFetchPriceWsStatus'),
    data: priceWsStatus.value as Array<Record<string, unknown>>,
    emptyText: t('healthScanner.internalPriceWsStatusEmpty'),
  },
])

function resolvePanelColumns(panelKey: string, rows: Array<Record<string, unknown>>) {
  const first = rows[0]
  if (!first) return [] as string[]
  const keys = Object.keys(first)
  const preferred = healthScannerPanelColumnOrder[panelKey as keyof typeof healthScannerPanelColumnOrder] ?? []
  const ordered = preferred.filter((key) => keys.includes(key))
  const tail = keys.filter((key) => !ordered.includes(key))
  return [...ordered, ...tail].slice(0, 8)
}

const dataColumnLabelMap: Record<string, string> = {
  'ticks.id': 'healthScanner.dataColumns.id',
  'ticks.providerName': 'healthScanner.dataColumns.providerName',
  'ticks.instType': 'healthScanner.dataColumns.instType',
  'ticks.instId': 'healthScanner.dataColumns.instId',
  'ticks.baseSymbol': 'healthScanner.dataColumns.baseSymbol',
  'ticks.quoteSymbol': 'healthScanner.dataColumns.quoteSymbol',
  'ticks.price': 'healthScanner.dataColumns.price',
  'ticks.quoteTs': 'healthScanner.dataColumns.quoteTs',
  'ticks.ingestedAt': 'healthScanner.dataColumns.ingestedAt',
  'aggregate.bucketStartTs': 'healthScanner.dataColumns.bucketStartTs',
  'aggregate.last': 'healthScanner.dataColumns.last',
  'aggregate.min': 'healthScanner.dataColumns.min',
  'aggregate.max': 'healthScanner.dataColumns.max',
  'aggregate.count': 'healthScanner.dataColumns.count',
  'ws.provider': 'healthScanner.dataColumns.provider',
  'ws.started': 'healthScanner.dataColumns.started',
  'ws.connected': 'healthScanner.dataColumns.connected',
  'ws.reconnectScheduled': 'healthScanner.dataColumns.reconnectScheduled',
  'ws.reconnectAttempts': 'healthScanner.dataColumns.reconnectAttempts',
  'ws.lastReconnectReason': 'healthScanner.dataColumns.lastReconnectReason',
  'ws.lastReconnectAt': 'healthScanner.dataColumns.lastReconnectAt',
  'ws.lastErrorType': 'healthScanner.dataColumns.lastErrorType',
  'ws.lastErrorMessage': 'healthScanner.dataColumns.lastErrorMessage',
  'ws.lastErrorAt': 'healthScanner.dataColumns.lastErrorAt',
  'ws.lastResubscribeCount': 'healthScanner.dataColumns.lastResubscribeCount',
  'ws.lastResubscribeAt': 'healthScanner.dataColumns.lastResubscribeAt',
  'ws.cachedQueryCount': 'healthScanner.dataColumns.cachedQueryCount',
}

const inlineResultColumnLabelMap: Record<string, string> = {
  field: 'common.field',
  value: 'common.value',
  insertedCount: 'healthScanner.inlineColumns.insertedCount',
  createdCount: 'healthScanner.inlineColumns.createdCount',
  executedAt: 'healthScanner.inlineColumns.executedAt',
  refreshed: 'healthScanner.inlineColumns.refreshed',
  refreshedAt: 'healthScanner.inlineColumns.refreshedAt',
  total: 'healthScanner.inlineColumns.total',
  success: 'healthScanner.inlineColumns.success',
  failed: 'healthScanner.inlineColumns.failed',
  skipped: 'healthScanner.inlineColumns.skipped',
  failedAlertIds: 'healthScanner.inlineColumns.failedAlertIds',
  retriedAt: 'healthScanner.inlineColumns.retriedAt',
}

function getDataColumnLabel(panelKey: string, columnKey: string) {
  const i18nKey = dataColumnLabelMap[`${panelKey}.${columnKey}`]
  return i18nKey ? t(i18nKey) : columnKey
}

function getInlineResultColumnLabel(columnKey: string) {
  const i18nKey = inlineResultColumnLabelMap[columnKey]
  return i18nKey ? t(i18nKey) : columnKey
}

function formatPanelCell(columnKey: string, value: unknown) {
  if (value === null || value === undefined || value === '') return '--'
  const key = columnKey.toLowerCase()
  if (typeof value === 'boolean') return value ? t('common.enabled') : t('common.disabled')
  if (key.includes('time') || key.endsWith('at') || key.endsWith('ts')) return formatDateTime(value)
  return String(value)
}

function formatInlineResultValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '--'
  if (typeof value === 'boolean') return value ? t('common.enabled') : t('common.disabled')
  if (typeof value === 'number') return formatLocalizedNumber(value)
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function normalizeToInlineTable(
  value: unknown,
): { columns: string[]; rows: Array<Record<string, string>> } {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return { columns: ['value'], rows: [] }
    }
    const first = value[0]
    if (first && typeof first === 'object' && !Array.isArray(first)) {
      const keys = Object.keys(first as Record<string, unknown>).slice(0, 8)
      const rows = value.slice(0, 12).map((item) => {
        const row: Record<string, string> = {}
        for (const key of keys) {
          row[key] = formatInlineResultValue((item as Record<string, unknown>)[key])
        }
        return row
      })
      return { columns: keys, rows }
    }
    return {
      columns: ['value'],
      rows: value.slice(0, 12).map((item) => ({ value: formatInlineResultValue(item) })),
    }
  }

  if (value && typeof value === 'object') {
    const rows = Object.entries(value as Record<string, unknown>).map(([key, raw]) => ({
      field: key,
      value: formatInlineResultValue(raw),
    }))
    return { columns: ['field', 'value'], rows }
  }

  return {
    columns: ['value'],
    rows: [{ value: formatInlineResultValue(value) }],
  }
}

function buildInlineResult(actionKey: InternalActionKey) {
  if (actionKey === 'evaluate') {
    return {
      title: t('healthScanner.internalPriceEvaluateResult'),
      value: priceRuleEvaluateResult.value,
    }
  }
  if (actionKey === 'refreshPrice') {
    return {
      title: t('healthScanner.internalRefreshPriceResult'),
      value: priceRuntimeRefreshResult.value,
    }
  }
  if (actionKey === 'refreshWs') {
    return {
      title: t('healthScanner.internalRefreshPriceWsResult'),
      value: priceWsRuntimeRefreshResult.value,
    }
  }
  return {
    title: t('healthScanner.internalFetchRuleHitStats'),
    value: ruleHitStats.value,
  }
}

function buildInternalActionSummary(actionKey: InternalActionKey) {
  if (internalErrorMessage.value) {
    return t('healthScanner.internalActionSummaryError', {
      message: internalErrorMessage.value,
    })
  }

  if (actionKey === 'evaluate') {
    const result = priceRuleEvaluateResult.value
    if (!result) return t('healthScanner.internalActionSummaryNoData')
    return t('healthScanner.internalActionSummaryEvaluate', {
      time: formatDateTime(result.executedAt),
      inserted: formatFallbackValue(result.insertedCount),
      created: formatFallbackValue(result.createdCount),
    })
  }

  if (actionKey === 'refreshPrice') {
    const result = priceRuntimeRefreshResult.value
    if (!result) return t('healthScanner.internalActionSummaryNoData')
    return t('healthScanner.internalActionSummaryRefresh', {
      refreshed: result.refreshed ? t('common.enabled') : t('common.disabled'),
      time: formatDateTime(result.refreshedAt),
    })
  }

  if (actionKey === 'refreshWs') {
    const result = priceWsRuntimeRefreshResult.value
    if (!result) return t('healthScanner.internalActionSummaryNoData')
    return t('healthScanner.internalActionSummaryRefresh', {
      refreshed: result.refreshed ? t('common.enabled') : t('common.disabled'),
      time: formatDateTime(result.refreshedAt),
    })
  }

  return t('healthScanner.internalActionSummaryStats', {
    count: formatLocalizedNumber(ruleHitStats.value.length, { maximumFractionDigits: 0 }),
  })
}

async function runInternalAction(button: (typeof internalActionButtons.value)[number]) {
  internalResultSummary.value = ''
  await button.action()
  internalResultSummary.value = buildInternalActionSummary(button.key)
  const inlineResult = buildInlineResult(button.key)
  const table = normalizeToInlineTable(inlineResult.value)
  internalResultTitle.value = inlineResult.title
  internalResultColumns.value = table.columns
  internalResultRows.value = table.rows
}

watch(
  () => activeTab.value,
  (tab) => {
    if (tab !== 'data') return
    if (priceTicks.value.length === 0 && !loadingPriceTicks.value) {
      void fetchPriceTicksData()
    }
    if (priceWsStatus.value.length === 0 && !loadingPriceWsStatus.value) {
      void fetchPriceWsStatusData()
    }
  },
)
</script>

<template>
  <section class="space-y-4 pb-8">
    <header class="flex flex-col gap-3 border-b border-border/70 pb-3 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex min-w-0 items-center gap-3">
        <span class="h-2 w-2 rounded-full shadow-[0_0_12px_currentColor]" :class="[healthStatusDotClass, healthStatusClass]"></span>
        <h1 class="truncate text-base font-semibold uppercase text-text">{{ t('routes.healthScanner') }}</h1>
        <span class="font-mono text-xs" :class="healthStatusClass">{{ healthStatusText }}</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <AppButton variant="secondary" size="sm" :disabled="loadingHealth" @click="fetchHealthStatus">
          {{ t('healthScanner.refreshHealth') }}
        </AppButton>
        <AppButton size="sm" :disabled="runningScanner" @click="triggerScanner">
          {{ scannerPrimaryActionLabel }}
        </AppButton>
      </div>
    </header>

    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div v-for="item in summaryItems" :key="item.key" class="border border-border/80 bg-surface/58 px-4 py-3">
        <p class="truncate text-[11px] font-semibold uppercase text-muted">{{ item.label }}</p>
        <p class="mt-2 truncate font-mono text-xl font-semibold text-text">{{ item.value }}</p>
      </div>
    </div>

    <nav class="flex w-full gap-1 border border-border/80 bg-surface/60 p-1 sm:w-fit">
      <button
        v-for="item in tabItems"
        :key="item.key"
        type="button"
        class="h-8 min-w-0 flex-1 px-3 text-xs font-semibold uppercase transition-colors sm:flex-none"
        :class="getTabButtonClass(item.key)"
        @click="setActiveTab(item.key)"
      >
        {{ item.label }}
      </button>
    </nav>

    <div class="relative">
      <template v-if="activeTab === 'scanner'">
        <div class="grid gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">
          <div class="space-y-4">
            <section class="ui-panel p-4">
              <div class="mb-4 flex items-center justify-between">
                <h2 class="text-sm font-semibold uppercase text-text">{{ t('healthScanner.runConfig') }}</h2>
                <span class="text-xs text-muted">{{ t('healthScanner.effectiveTimes', { times: parsedTimes }) }}</span>
              </div>
              <div class="grid gap-3">
                <div class="space-y-1.5">
                  <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.historyMode') }}</p>
                  <AppSelect :model-value="scannerMode" :options="scannerModeOptions" @update:model-value="onScannerModeModelChange" />
                </div>
                <div class="space-y-1.5">
                  <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.times') }}</p>
                  <AppInput v-model="scannerTimesInput" type="number" min="1" :placeholder="t('healthScanner.times')" />
                </div>
                <AppButton :disabled="runningScanner" @click="triggerScanner">
                  {{ scannerPrimaryActionLabel }}
                </AppButton>
              </div>
            </section>

            <section class="ui-panel p-4">
              <h2 class="mb-3 text-sm font-semibold uppercase text-text">{{ t('healthScanner.systemHealth') }}</h2>
              <div v-if="loadingHealth && !health" class="py-8">
                <AppLoadingState :label="t('common.loading')" />
              </div>
              <div v-else class="divide-y divide-border/60 border-y border-border/60">
                <div class="flex items-center justify-between gap-3 px-2 py-3">
                  <div class="min-w-0">
                    <p class="truncate text-sm font-semibold text-text">{{ healthNameText }}</p>
                    <p class="mt-1 font-mono text-[11px] text-muted">{{ healthTimeText }}</p>
                  </div>
                  <span class="text-xs font-semibold uppercase" :class="healthStatusClass">{{ healthStatusText }}</span>
                </div>

                <div class="flex items-center justify-between gap-3 px-2 py-3">
                  <div class="flex min-w-0 items-center gap-3">
                    <span class="h-1.5 w-1.5 rounded-full" :class="readinessStatusDotClass"></span>
                    <div class="min-w-0">
                      <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.readinessLabel') }}</p>
                      <p class="mt-1 font-mono text-[11px] text-muted">{{ readinessTimeText }}</p>
                    </div>
                  </div>
                  <span class="text-xs font-semibold uppercase" :class="readinessStatusClass">{{ readinessStatusText }}</span>
                </div>

                <div class="flex items-center justify-between gap-3 px-2 py-3">
                  <div class="flex min-w-0 items-center gap-3">
                    <span class="h-1.5 w-1.5 rounded-full" :class="livenessStatusDotClass"></span>
                    <div class="min-w-0">
                      <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.livenessLabel') }}</p>
                      <p class="mt-1 font-mono text-[11px] text-muted">{{ livenessTimeText }}</p>
                    </div>
                  </div>
                  <span class="text-xs font-semibold uppercase" :class="livenessStatusClass">{{ livenessStatusText }}</span>
                </div>
              </div>
            </section>
          </div>

          <section class="ui-panel p-4">
            <h2 class="mb-3 text-sm font-semibold uppercase text-text">{{ t('healthScanner.scanLogs') }}</h2>
            <AppEmptyState v-if="scanHistory.length === 0" :title="t('healthScanner.noHistory')" />
            <div v-else class="max-h-[540px] overflow-y-auto border-y border-border/60">
              <div
                v-for="item in limitedScanHistory"
                :key="item.id"
                class="grid grid-cols-[0.75rem_6rem_minmax(0,1fr)_11rem] items-center gap-3 border-b border-border/50 px-2 py-2 text-sm last:border-0"
              >
                <span class="h-1.5 w-1.5 rounded-full" :class="getHistoryStatusClass(item).replace('text-', 'bg-')"></span>
                <span class="text-xs font-semibold text-text">{{ getHistoryModeText(item.mode) }}</span>
                <p class="truncate text-xs text-muted">{{ getHistoryDetailText(item) }}</p>
                <span class="truncate text-right font-mono text-[11px] text-muted">{{ formatDateTime(item.executedAt) }}</span>
              </div>
            </div>
          </section>
        </div>
      </template>

      <template v-else-if="activeTab === 'internal'">
        <div class="grid gap-4 xl:grid-cols-[1fr_1fr]">
          <section class="ui-panel p-4">
            <h2 class="mb-3 text-sm font-semibold uppercase text-text">{{ t('healthScanner.internalOps') }}</h2>
            <div class="grid gap-2 sm:grid-cols-2">
              <AppButton
                v-for="btn in internalActionButtons"
                :key="btn.key"
                variant="secondary"
                class="justify-start"
                :disabled="btn.loading"
                @click="runInternalAction(btn)"
              >
                {{ getActionButtonLabel(btn.loading, t('common.updating'), btn.label) }}
              </AppButton>
            </div>
          </section>

          <section class="ui-panel p-4">
            <h2 class="mb-3 text-sm font-semibold uppercase text-text">{{ t('healthScanner.internalRetryFailed') }}</h2>
            <div class="grid gap-3 md:grid-cols-2">
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.internalRetryLimit') }}</p>
                <div class="flex gap-2">
                  <AppInput v-model="retryFailedLimitInput" type="number" class="min-w-0 flex-1" :placeholder="t('healthScanner.internalRetryLimit')" />
                  <AppButton :disabled="retryingFailedAlerts" @click="runRetryFailedAlerts">
                    {{ t('healthScanner.internalRetryFailed') }}
                  </AppButton>
                </div>
              </div>
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.internalRetrySingleId') }}</p>
                <div class="flex gap-2">
                  <AppInput v-model="retryInternalAlertIdInput" type="number" class="min-w-0 flex-1" :placeholder="t('healthScanner.internalRetrySingleId')" />
                  <AppButton :disabled="retryingSingleInternalAlert" @click="runRetryInternalAlert">
                    {{ t('healthScanner.internalRetrySingle') }}
                  </AppButton>
                </div>
              </div>
            </div>
          </section>

          <section class="ui-panel p-4 xl:col-span-2">
            <div class="mb-3 flex items-center justify-between gap-3">
              <h2 class="text-sm font-semibold uppercase text-text">{{ t('healthScanner.internalResultSummaryTitle') }}</h2>
              <span class="truncate text-right text-xs text-muted">{{ internalResultTitle || '--' }}</span>
            </div>
            <p v-if="internalResultSummary" class="mb-3 border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-text">
              {{ internalResultSummary }}
            </p>
            <div v-if="internalResultColumns.length === 0" class="border-y border-border/60 py-8 text-center text-xs text-muted">
              {{ t('healthScanner.internalActionSummaryNoData') }}
            </div>
            <div v-else class="overflow-x-auto border border-border/60">
              <table class="w-full min-w-[680px] table-fixed text-left">
                <thead>
                  <tr class="border-b border-border/70 text-[10px] font-semibold uppercase text-muted">
                    <th v-for="column in internalResultColumns" :key="column" class="px-3 py-2.5">
                      {{ getInlineResultColumnLabel(column) }}
                    </th>
                  </tr>
                </thead>
                <tbody class="text-xs">
                  <tr v-for="(row, idx) in internalResultRows" :key="idx" class="border-b border-border/50 last:border-0">
                    <td v-for="column in internalResultColumns" :key="`${idx}-${column}`" class="truncate px-3 py-2.5 text-text/90">
                      {{ row[column] ?? '--' }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </template>

      <template v-else>
        <div class="space-y-4">
          <section class="ui-panel p-4">
            <div class="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <h2 class="text-sm font-semibold uppercase text-text">{{ t('healthScanner.internalFetchPriceTicks') }}</h2>
              <div class="flex flex-wrap gap-2">
                <AppButton
                  v-for="btn in dataActionButtons"
                  :key="btn.key"
                  variant="secondary"
                  size="sm"
                  :disabled="btn.loading"
                  @click="btn.action"
                >
                  {{ getActionButtonLabel(btn.loading, t('common.loading'), btn.label) }}
                </AppButton>
              </div>
            </div>
            <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.internalPriceProvider') }}</p>
                <AppSelect
                  :model-value="priceQueryForm.provider"
                  :options="priceProviderOptions"
                  @update:model-value="onPriceProviderModelChange"
                />
              </div>
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.internalPriceInstId') }}</p>
                <AppSelect
                  :model-value="priceQueryForm.instId"
                  :options="priceInstIdOptions"
                  @update:model-value="onPriceInstIdModelChange"
                />
              </div>
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.internalPriceFrom') }}</p>
                <AppInput v-model="priceQueryForm.from" :placeholder="t('healthScanner.internalPriceFrom')" />
              </div>
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.internalPriceTo') }}</p>
                <AppInput v-model="priceQueryForm.to" :placeholder="t('healthScanner.internalPriceTo')" />
              </div>
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.internalPriceLimit') }}</p>
                <AppInput v-model="priceQueryForm.limit" :placeholder="t('healthScanner.internalPriceLimit')" />
              </div>
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold uppercase text-muted">{{ t('healthScanner.internalPriceBucketMs') }}</p>
                <AppInput v-model="priceQueryForm.bucketMs" :placeholder="t('healthScanner.internalPriceBucketMs')" />
              </div>
            </div>
          </section>

          <div class="grid gap-4">
            <section v-for="panel in dataPanelsWithColumns" :key="panel.key" class="ui-panel p-4">
              <div class="mb-3 flex items-center justify-between border-b border-border/60 pb-3">
                <h2 class="text-sm font-semibold uppercase text-text">{{ panel.title }}</h2>
                <span class="font-mono text-xs text-muted">{{ panel.data.length }}</span>
              </div>
              <div class="overflow-x-auto">
                <div v-if="panel.data.length === 0" class="border-y border-border/60 p-8 text-center text-xs text-muted">{{ panel.emptyText }}</div>
                <table v-else class="w-full min-w-[720px] table-fixed text-left">
                  <thead>
                    <tr class="border-b border-border/70 text-[10px] font-semibold uppercase text-muted">
                      <th
                        v-for="column in panel.columns"
                        :key="column"
                        class="px-3 pb-3 text-left align-middle"
                      >
                        {{ getDataColumnLabel(panel.key, column) }}
                      </th>
                    </tr>
                  </thead>
                  <tbody class="font-mono text-xs">
                    <tr v-for="(row, ridx) in panel.previewRows" :key="ridx" class="border-b border-border/50 last:border-0">
                      <td
                        v-for="column in panel.columns"
                        :key="`${ridx}-${column}`"
                        class="truncate px-3 py-3 align-middle text-text/85"
                      >
                        {{ formatPanelCell(column, row[column]) }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
