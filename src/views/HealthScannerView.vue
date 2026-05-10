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
const healthStatusInitial = computed(() => healthStatusText.value.slice(0, 1))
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
  <section class="health-scanner space-y-10 pb-10">
    <!-- Immersive Diagnostic Header -->
    <header class="relative overflow-hidden rounded-[2.5rem] border border-primary/35 bg-surface/10 p-10 backdrop-blur-3xl cyber-grid">
      <div class="scanline"></div>
      <div class="relative z-10 flex flex-col gap-10 lg:flex-row lg:items-center">
        <!-- Diagnostic Radar/Circle -->
        <div class="shrink-0 relative flex items-center justify-center">
           <div class="h-48 w-48 rounded-full border-2 border-primary/20 flex items-center justify-center">
              <div class="absolute inset-0 rounded-full border-t-2 border-primary animate-spin" :style="{ animationDuration: '3s' }"></div>
              <div class="absolute inset-4 rounded-full border-b-2 border-accent/30 animate-spin" :style="{ animationDuration: '5s', animationDirection: 'reverse' }"></div>
              <div class="text-center">
                 <p class="text-[10px] font-black text-primary/60 uppercase tracking-widest mb-1">{{ t('healthScanner.healthLabel') }}</p>
                 <p class="text-3xl font-black" :class="healthStatusClass">
                    {{ healthStatusInitial }}
                 </p>
              </div>
           </div>
        </div>

        <div class="flex-1">
          <div class="flex items-center gap-3 mb-4">
             <div class="h-[1px] w-8 bg-primary/40"></div>
             <span class="text-[10px] font-black uppercase tracking-[0.4em] text-primary">{{ t('healthScanner.eyebrow') }}</span>
          </div>
          <h2 class="text-5xl font-black tracking-tighter text-text">{{ t('healthScanner.title') }}</h2>
	          <div class="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6">
	             <div v-for="item in summaryItems" :key="item.key" class="hud-bracket p-4 rounded-2xl">
	                <p class="text-[10px] font-bold text-muted/60 uppercase tracking-wider">{{ item.label }}</p>
	                <p class="mt-1 text-lg font-black text-text truncate">{{ item.value }}</p>
	             </div>
	          </div>
        </div>

        <div class="shrink-0 flex flex-col gap-3">
          <AppButton variant="ghost" class="rounded-2xl border border-border/70 px-8 hover:bg-surface-muted/60" :disabled="loadingHealth" @click="fetchHealthStatus">
            <span class="text-xs font-bold">{{ t('healthScanner.refreshHealth') }}</span>
          </AppButton>
          <AppButton class="rounded-2xl px-8 shadow-lg shadow-primary/20" :disabled="runningScanner" @click="triggerScanner">
            <span class="text-xs font-bold">{{ scannerPrimaryActionLabel }}</span>
          </AppButton>
        </div>
      </div>
    </header>

    <!-- Content Navigator -->
    <nav class="ui-pill-nav mx-auto flex max-w-2xl justify-center">
      <button
        v-for="item in tabItems"
        :key="item.key"
        class="ui-pill-nav-button"
        :class="getTabButtonClass(item.key)"
        @click="setActiveTab(item.key)"
      >
        {{ item.label }}
      </button>
    </nav>

    <!-- Tab Sections: Borderless HUD style -->
    <div class="relative">
      <template v-if="activeTab === 'scanner'">
        <div class="grid gap-8">
          <!-- Configuration Console -->
          <div class="hud-bracket panel-scanner-control rounded-[2rem] p-8">
            <div class="flex items-center gap-4 mb-8">
               <div class="h-6 w-1 bg-primary"></div>
               <h3 class="text-lg font-black text-text uppercase tracking-tight">{{ t('healthScanner.runConfig') }}</h3>
            </div>
            <div class="grid gap-6 md:grid-cols-3 items-end">
              <div class="space-y-2">
                 <p class="text-[10px] font-bold text-muted/60 uppercase">{{ t('healthScanner.historyMode') }}</p>
                 <AppSelect :model-value="scannerMode" :options="scannerModeOptions" class="!bg-transparent border-white/10" @update:model-value="onScannerModeModelChange" />
              </div>
              <div class="space-y-2">
                 <p class="text-[10px] font-bold text-muted/60 uppercase">{{ t('healthScanner.times') }}</p>
                 <AppInput v-model="scannerTimesInput" type="number" min="1" class="!bg-transparent border-white/10" :placeholder="t('healthScanner.times')" />
              </div>
                 <div class="flex flex-col gap-2">
                     <p class="text-[10px] font-bold text-primary italic">{{ t('healthScanner.effectiveTimes', { times: parsedTimes }) }}</p>
                 <AppButton class="rounded-xl" :disabled="runningScanner" @click="triggerScanner">
                   {{ scannerPrimaryActionLabel }}
                 </AppButton>
              </div>
            </div>
          </div>

          <!-- History Feed -->
          <div class="grid gap-8 xl:grid-cols-2">
             <div class="relative space-y-4">
                <div class="flex items-center justify-between px-2">
	                   <span class="text-[10px] font-black uppercase tracking-widest opacity-40">{{ t('healthScanner.systemHealth') }}</span>
                </div>
                <div class="grid gap-4">
                  <div class="panel-health-card rounded-3xl border border-border/60 bg-surface/15 p-6 backdrop-blur-md">
                     <div v-if="loadingHealth && !health" class="flex justify-center p-10"><AppLoadingState /></div>
                     <div v-else class="flex items-center justify-between">
                        <div class="flex items-center gap-4">
                           <div class="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                              <div class="h-2 w-2 rounded-full" :class="healthStatusDotClass"></div>
                           </div>
                           <div>
                              <p class="text-sm font-bold text-text">{{ healthNameText }}</p>
                              <p class="text-[10px] font-mono text-muted">{{ healthTimeText }}</p>
                           </div>
                        </div>
                        <span class="text-xs font-black uppercase tracking-tighter" :class="healthStatusClass">
                          {{ healthStatusText }}
                        </span>
                     </div>
                  </div>

                  <div class="grid gap-4 md:grid-cols-2">
                    <div class="rounded-2xl border border-border/60 bg-surface/10 p-4">
                      <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                          <div class="h-8 w-8 rounded-lg bg-surface/70 flex items-center justify-center">
                            <div class="h-2 w-2 rounded-full" :class="readinessStatusDotClass"></div>
                          </div>
                          <div>
                            <p class="text-[10px] font-black uppercase tracking-widest text-muted/70">{{ t('healthScanner.readinessLabel') }}</p>
                            <p class="text-[10px] font-mono text-muted">{{ readinessTimeText }}</p>
                          </div>
                        </div>
                        <span class="text-[11px] font-black uppercase tracking-wide" :class="readinessStatusClass">{{ readinessStatusText }}</span>
                      </div>
                    </div>

                    <div class="rounded-2xl border border-border/60 bg-surface/10 p-4">
                      <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                          <div class="h-8 w-8 rounded-lg bg-surface/70 flex items-center justify-center">
                            <div class="h-2 w-2 rounded-full" :class="livenessStatusDotClass"></div>
                          </div>
                          <div>
                            <p class="text-[10px] font-black uppercase tracking-widest text-muted/70">{{ t('healthScanner.livenessLabel') }}</p>
                            <p class="text-[10px] font-mono text-muted">{{ livenessTimeText }}</p>
                          </div>
                        </div>
                        <span class="text-[11px] font-black uppercase tracking-wide" :class="livenessStatusClass">{{ livenessStatusText }}</span>
                      </div>
                    </div>
                  </div>
                </div>
             </div>

             <div class="relative space-y-4">
                <div class="flex items-center justify-between px-2">
	                   <span class="text-[10px] font-black uppercase tracking-widest opacity-40">{{ t('healthScanner.scanLogs') }}</span>
                </div>
                <div class="space-y-3">
                   <div v-if="scanHistory.length === 0" class="p-10 text-center"><AppEmptyState :title="t('healthScanner.noHistory')" /></div>
	                   <div v-for="item in limitedScanHistory" :key="item.id" class="panel-scan-log-item group relative flex items-center gap-4 p-4 rounded-2xl bg-surface/10 border border-transparent hover:border-primary/20 transition-all">
                      <div class="shrink-0 h-2 w-2 rounded-full" :class="getHistoryStatusClass(item).replace('text-', 'bg-')"></div>
                      <div class="flex-1 min-w-0">
                         <div class="flex justify-between">
                            <span class="text-xs font-bold text-text">{{ getHistoryModeText(item.mode) }}</span>
                            <span class="text-[10px] font-mono text-muted/50">{{ formatDateTime(item.executedAt) }}</span>
                         </div>
                         <p class="mt-1 text-[10px] text-muted truncate">{{ getHistoryDetailText(item) }}</p>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        </div>
      </template>

      <template v-else-if="activeTab === 'internal'">
         <div class="grid gap-8 lg:grid-cols-2">
            <div class="hud-bracket panel-internal-ops rounded-[2rem] p-8 space-y-6">
               <h4 class="text-xs font-black uppercase tracking-widest text-primary/80">{{ t('healthScanner.internalOps') }}</h4>
               <div class="grid gap-3">
                  <AppButton v-for="btn in internalActionButtons" :key="btn.key" variant="secondary" class="rounded-xl text-left justify-start border border-border/60 hover:bg-primary/10" :disabled="btn.loading" @click="runInternalAction(btn)">
                    <span class="text-xs font-bold">{{ getActionButtonLabel(btn.loading, t('common.updating'), btn.label) }}</span>
                  </AppButton>
               </div>
            </div>

            <div class="hud-bracket panel-internal-retry rounded-[2rem] p-8 space-y-8">
               <h4 class="text-xs font-black uppercase tracking-widest text-accent/80">{{ t('healthScanner.internalRetryFailed') }}</h4>
               <div class="space-y-6">
                  <div class="space-y-3">
                     <p class="text-[10px] font-bold text-muted/60 uppercase">{{ t('healthScanner.internalRetryLimit') }}</p>
                     <div class="flex gap-2">
                        <AppInput v-model="retryFailedLimitInput" type="number" class="flex-1 !bg-transparent border-white/10" :placeholder="t('healthScanner.internalRetryLimit')" />
                        <AppButton class="rounded-xl px-6" :disabled="retryingFailedAlerts" @click="runRetryFailedAlerts">{{ t('healthScanner.internalRetryFailed') }}</AppButton>
                     </div>
                  </div>
                  <div class="h-px bg-border/70"></div>
                  <div class="space-y-3">
                     <p class="text-[10px] font-bold text-muted/60 uppercase">{{ t('healthScanner.internalRetrySingleId') }}</p>
                     <div class="flex gap-2">
                        <AppInput v-model="retryInternalAlertIdInput" type="number" class="flex-1 !bg-transparent border-white/10" :placeholder="t('healthScanner.internalRetrySingleId')" />
                        <AppButton class="rounded-xl px-6" :disabled="retryingSingleInternalAlert" @click="runRetryInternalAlert">{{ t('healthScanner.internalRetrySingle') }}</AppButton>
                     </div>
                  </div>
               </div>
            </div>

            <div class="hud-bracket panel-internal-result rounded-[2rem] p-8 space-y-4 lg:col-span-2">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-black uppercase tracking-widest text-primary/80">
                  {{ t('healthScanner.internalResultSummaryTitle') }}
                </h4>
                <span class="text-[11px] text-muted">{{ internalResultTitle || '--' }}</span>
              </div>
              <p v-if="internalResultSummary" class="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-text">
                {{ internalResultSummary }}
              </p>
              <div v-if="internalResultColumns.length === 0" class="rounded-xl border border-border/60 bg-surface/20 px-4 py-10 text-center text-xs text-muted">
                {{ t('healthScanner.internalActionSummaryNoData') }}
              </div>
              <div v-else class="overflow-x-auto rounded-xl border border-border/60">
                <table class="w-full min-w-[680px] table-fixed text-left">
                  <thead>
                    <tr class="text-[10px] font-black uppercase text-muted/80 border-b border-border/70">
                      <th v-for="column in internalResultColumns" :key="column" class="px-3 py-2.5">
                        {{ getInlineResultColumnLabel(column) }}
                      </th>
                    </tr>
                  </thead>
                  <tbody class="text-xs">
                    <tr v-for="(row, idx) in internalResultRows" :key="idx" class="border-b border-border/50 last:border-0">
                      <td v-for="column in internalResultColumns" :key="`${idx}-${column}`" class="px-3 py-2.5 text-text/90 truncate">
                        {{ row[column] ?? '--' }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
         </div>
      </template>

      <template v-else>
         <div class="space-y-8">
            <div class="hud-bracket panel-data-query rounded-[2rem] p-8">
               <div class="flex items-center justify-between mb-8">
                  <h4 class="text-xs font-black uppercase tracking-widest text-primary/80">{{ t('healthScanner.internalFetchPriceTicks') }}</h4>
                  <div class="flex gap-2">
                     <AppButton v-for="btn in dataActionButtons" :key="btn.key" variant="secondary" size="sm" class="rounded-xl" :disabled="btn.loading" @click="btn.action">
                        {{ getActionButtonLabel(btn.loading, t('common.loading'), btn.label) }}
                     </AppButton>
                  </div>
               </div>
               <p class="mb-4 text-xs text-muted">{{ t('healthScanner.internalPriceQueryHint') }}</p>
               <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <div class="space-y-2 rounded-xl border border-border/70 bg-surface/30 p-3">
                     <p class="text-[10px] font-bold text-muted uppercase tracking-wide">{{ t('healthScanner.internalPriceProvider') }}</p>
                     <AppSelect
                       :model-value="priceQueryForm.provider"
                       :options="priceProviderOptions"
                       @update:model-value="onPriceProviderModelChange"
                     />
                  </div>
                  <div class="space-y-2 rounded-xl border border-border/70 bg-surface/30 p-3">
                     <p class="text-[10px] font-bold text-muted uppercase tracking-wide">{{ t('healthScanner.internalPriceInstId') }}</p>
                     <AppSelect
                       :model-value="priceQueryForm.instId"
                       :options="priceInstIdOptions"
                       @update:model-value="onPriceInstIdModelChange"
                     />
                  </div>
                  <div class="space-y-2 rounded-xl border border-border/70 bg-surface/30 p-3">
                     <p class="text-[10px] font-bold text-muted uppercase tracking-wide">{{ t('healthScanner.internalPriceFrom') }}</p>
                     <AppInput
                       v-model="priceQueryForm.from"
                       class="!bg-surface/55 border-border/70 text-xs"
                       :placeholder="t('healthScanner.internalPriceFrom')"
                     />
                  </div>
                  <div class="space-y-2 rounded-xl border border-border/70 bg-surface/30 p-3">
                     <p class="text-[10px] font-bold text-muted uppercase tracking-wide">{{ t('healthScanner.internalPriceTo') }}</p>
                     <AppInput
                       v-model="priceQueryForm.to"
                       class="!bg-surface/55 border-border/70 text-xs"
                       :placeholder="t('healthScanner.internalPriceTo')"
                     />
                  </div>
                  <div class="space-y-2 rounded-xl border border-border/70 bg-surface/30 p-3">
                     <p class="text-[10px] font-bold text-muted uppercase tracking-wide">{{ t('healthScanner.internalPriceLimit') }}</p>
                     <AppInput
                       v-model="priceQueryForm.limit"
                       class="!bg-surface/55 border-border/70 text-xs"
                       :placeholder="t('healthScanner.internalPriceLimit')"
                     />
                  </div>
                  <div class="space-y-2 rounded-xl border border-border/70 bg-surface/30 p-3">
                     <p class="text-[10px] font-bold text-muted uppercase tracking-wide">{{ t('healthScanner.internalPriceBucketMs') }}</p>
                     <AppInput
                       v-model="priceQueryForm.bucketMs"
                       class="!bg-surface/55 border-border/70 text-xs"
                       :placeholder="t('healthScanner.internalPriceBucketMs')"
                     />
                  </div>
               </div>
            </div>
            
	            <div class="grid gap-6">
	               <div v-for="panel in dataPanelsWithColumns" :key="panel.key" class="panel-data-result rounded-3xl border border-border/60 bg-surface/15 p-6 backdrop-blur-md">
	                  <div class="mb-4 flex items-center justify-between border-b border-border/60 pb-3">
	                     <span class="text-[11px] font-black tracking-wide text-primary">{{ panel.title }}</span>
	                     <span class="text-[10px] font-mono text-muted">{{ panel.data.length }}</span>
	                  </div>
	                  <div class="overflow-x-auto">
	                     <div v-if="panel.data.length === 0" class="p-8 text-center text-xs text-muted">{{ panel.emptyText }}</div>
	                     <table v-else class="w-full min-w-[720px] table-fixed text-left">
	                        <thead>
	                           <tr class="text-[10px] font-black text-muted/70 uppercase border-b border-border/70">
	                              <th
	                                v-for="column in panel.columns"
	                                :key="column"
	                                class="px-3 pb-3 text-left align-middle"
	                              >
	                                {{ getDataColumnLabel(panel.key, column) }}
	                              </th>
	                           </tr>
	                        </thead>
	                        <tbody class="text-xs font-mono">
	                           <tr v-for="(row, ridx) in panel.previewRows" :key="ridx" class="border-b border-border/50 last:border-0">
	                              <td
	                                v-for="column in panel.columns"
	                                :key="`${ridx}-${column}`"
	                                class="px-3 py-3 align-middle text-text/85 truncate"
	                              >
	                                {{ formatPanelCell(column, row[column]) }}
	                              </td>
	                           </tr>
	                        </tbody>
	                     </table>
	                  </div>
	               </div>
	            </div>
	         </div>
	      </template>
    </div>
  </section>
</template>

<style scoped>
.health-scanner :deep(.hud-bracket) {
  border-color: hsl(var(--border-strong) / 0.72);
  background: hsl(var(--surface) / 0.2);
}

.health-scanner :deep(.hud-bracket::before),
.health-scanner :deep(.hud-bracket::after) {
  border-color: hsl(var(--primary) / 0.82);
}

.health-scanner :deep(.cyber-grid) {
  background-image:
    linear-gradient(hsl(var(--border-strong) / 0.2) 1px, transparent 1px),
    linear-gradient(90deg, hsl(var(--border-strong) / 0.2) 1px, transparent 1px);
}

.health-scanner .panel-scanner-control {
  background: linear-gradient(160deg, hsl(var(--primary) / 0.09), hsl(var(--surface) / 0.2));
}

.health-scanner .panel-health-card {
  background: linear-gradient(180deg, hsl(var(--primary) / 0.07), hsl(var(--surface) / 0.2));
}

.health-scanner .panel-scan-log-item {
  background: linear-gradient(180deg, hsl(var(--surface) / 0.28), hsl(var(--surface) / 0.12));
}

.health-scanner .panel-internal-ops {
  background: linear-gradient(145deg, hsl(var(--primary) / 0.08), hsl(var(--surface) / 0.19));
}

.health-scanner .panel-internal-retry {
  background: linear-gradient(145deg, hsl(var(--accent) / 0.08), hsl(var(--surface) / 0.19));
}

.health-scanner .panel-data-query {
  background: linear-gradient(150deg, hsl(var(--primary) / 0.07), hsl(var(--surface) / 0.2));
}

.health-scanner .panel-data-result {
  background: linear-gradient(180deg, hsl(var(--accent) / 0.06), hsl(var(--surface) / 0.18));
}
</style>
