import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createChain,
  createMonitorAddress,
  createMonitorToken,
  evaluatePriceRules,
  getAlertFailureSummary,
  getApiErrorMessage,
  getChainDetail,
  getChains,
  getHealthStatus,
  getLastFailedAlert,
  getPriceTickAggregate,
  getPriceTicks,
  getRuleHitStats,
  refreshPriceRuntimeConfig,
  refreshPriceWsRuntimeConfig,
  retryInternalAlert,
  retryFailedAlerts,
  runScanner,
} from '../api'

import type {
  AlertFailureSummary,
  BatchRetryAlertsResult,
  ChainConfig,
  HealthStatus,
  LastFailedAlert,
  MonitorAddress,
  MonitorToken,
  PriceTick,
  PriceTickAggregateItem,
  RefreshRuntimeConfigResult,
  RuleHitStatItem,
  RunScannerResult,
} from '../types'

type ScannerMode = 'incremental' | 'full'
type ScannerHistoryItem = {
  id: string
  mode: ScannerMode
  times: number
  executedAt: string
  success: boolean
  insertedCount?: number
  createdCount?: number
  message?: string
}

const HISTORY_STORAGE_KEY = 'chainsentinel:scanner-history'
const HISTORY_MAX_ITEMS = 20

export function useHealthScannerPage() {
  const { t } = useI18n()

  const loadingHealth = ref(false)
  const runningScanner = ref(false)
  const loadingChains = ref(false)
  const loadingChainDetail = ref(false)
  const creatingAddress = ref(false)
  const creatingToken = ref(false)
  const creatingChain = ref(false)
  const refreshingPriceConfig = ref(false)
  const refreshingPriceWsConfig = ref(false)
  const loadingFailureSummary = ref(false)
  const retryingFailedAlerts = ref(false)
  const retryingSingleInternalAlert = ref(false)
  const evaluatingPriceRules = ref(false)
  const loadingRuleHitStats = ref(false)
  const loadingPriceTicks = ref(false)
  const loadingPriceTickAggregate = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  const addressErrorMessage = ref('')
  const addressSuccessMessage = ref('')
  const tokenErrorMessage = ref('')
  const tokenSuccessMessage = ref('')
  const chainErrorMessage = ref('')
  const chainSuccessMessage = ref('')
  const internalErrorMessage = ref('')
  const internalSuccessMessage = ref('')

  const health = ref<HealthStatus | null>(null)
  const latestScanResult = ref<RunScannerResult | null>(null)
  const latestCreatedAddress = ref<MonitorAddress | null>(null)
  const latestCreatedToken = ref<MonitorToken | null>(null)
  const latestCreatedChain = ref<ChainConfig | null>(null)
  const scanHistory = ref<ScannerHistoryItem[]>([])
  const chains = ref<ChainConfig[]>([])
  const selectedChain = ref<ChainConfig | null>(null)
  const selectedChainKey = ref('')
  const failureSummary = ref<AlertFailureSummary | null>(null)
  const lastFailedAlert = ref<LastFailedAlert | null>(null)
  const batchRetryResult = ref<BatchRetryAlertsResult | null>(null)
  const priceRuntimeRefreshResult = ref<RefreshRuntimeConfigResult | null>(null)
  const priceWsRuntimeRefreshResult = ref<RefreshRuntimeConfigResult | null>(null)
  const priceRuleEvaluateResult = ref<RunScannerResult | null>(null)
  const ruleHitStats = ref<RuleHitStatItem[]>([])
  const priceTicks = ref<PriceTick[]>([])
  const priceTickAggregate = ref<PriceTickAggregateItem[]>([])
  const retryInternalAlertResult = ref<unknown>(null)

  const scannerMode = ref<ScannerMode>('incremental')
  const scannerTimesInput = ref('1')
  const addressForm = ref({
    chain: 'ETH',
    address: '',
    tag: '',
    enabled: true,
  })
  const tokenForm = ref({
    chain: 'ETH',
    tokenContract: '',
    symbol: '',
    enabled: true,
  })
  const chainForm = ref({
    chain: 'ETH',
    network: 'sepolia',
    rpcUrl: '',
    confirmRequired: '12',
    enabled: true,
  })
  const retryFailedLimitInput = ref('100')
  const retryInternalAlertIdInput = ref('')
  const priceQueryForm = ref({
    provider: '',
    instId: '',
    from: '',
    to: '',
    limit: '20',
    bucketMs: '60000',
  })

  const scannerModeOptions = computed(() => [
    { label: t('healthScanner.incrementalMode'), value: 'incremental' },
    { label: t('healthScanner.fullMode'), value: 'full' },
  ])
  const addressEnabledOptions = computed(() => [
    { label: t('common.enabled'), value: 'true' },
    { label: t('common.disabled'), value: 'false' },
  ])
  const selectedChainOptions = computed(() =>
    chains.value.map((item) => ({
      label: `${item.chain} / ${item.network}`,
      value: `${item.chain}::${item.network}`,
    })),
  )

  const parsedTimes = computed(() => {
    const parsed = Number.parseInt(scannerTimesInput.value, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 1
    }

    return parsed
  })
  const parsedRetryFailedLimit = computed(() => {
    const parsed = Number.parseInt(retryFailedLimitInput.value, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 100
    }

    return parsed
  })
  const parsedRetryInternalAlertId = computed(() => {
    const parsed = Number.parseInt(retryInternalAlertIdInput.value, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return null
    }
    return parsed
  })

  async function fetchHealthStatus() {
    loadingHealth.value = true
    errorMessage.value = ''

    try {
      health.value = await getHealthStatus()
    } catch (error) {
      errorMessage.value = getApiErrorMessage(error, t('healthScanner.healthLoadFailed'))
    } finally {
      loadingHealth.value = false
    }
  }

  async function triggerScanner() {
    runningScanner.value = true
    errorMessage.value = ''
    successMessage.value = ''
    const requestStartedAt = new Date().toISOString()

    try {
      const result = await runScanner({
        times: parsedTimes.value,
        full: scannerMode.value === 'full',
      })

      latestScanResult.value = result
      appendHistory({
        id: `${Date.now()}-ok`,
        mode: scannerMode.value,
        times: parsedTimes.value,
        executedAt: result.executedAt || requestStartedAt,
        success: true,
        insertedCount: result.insertedCount,
        createdCount: result.createdCount,
      })
      successMessage.value = t('healthScanner.runSuccess')
      await fetchHealthStatus()
    } catch (error) {
      const message = getApiErrorMessage(error, t('healthScanner.runFailed'))
      errorMessage.value = message
      appendHistory({
        id: `${Date.now()}-failed`,
        mode: scannerMode.value,
        times: parsedTimes.value,
        executedAt: requestStartedAt,
        success: false,
        message,
      })
    } finally {
      runningScanner.value = false
    }
  }

  async function submitAddress() {
    const chain = addressForm.value.chain.trim()
    const address = addressForm.value.address.trim()
    const tag = addressForm.value.tag.trim()

    if (!chain || !address || !tag) {
      addressErrorMessage.value = t('healthScanner.addressValidationRequired')
      addressSuccessMessage.value = ''
      return
    }

    creatingAddress.value = true
    addressErrorMessage.value = ''
    addressSuccessMessage.value = ''

    try {
      const created = await createMonitorAddress({
        chain,
        address,
        tag,
        enabled: addressForm.value.enabled,
      })

      latestCreatedAddress.value = created
      addressForm.value.address = ''
      addressForm.value.tag = ''
      addressSuccessMessage.value = t('healthScanner.addressCreateSuccess', { id: created.id })
    } catch (error) {
      addressErrorMessage.value = getApiErrorMessage(error, t('healthScanner.addressCreateFailed'))
    } finally {
      creatingAddress.value = false
    }
  }

  async function submitToken() {
    const chain = tokenForm.value.chain.trim()
    const tokenContract = tokenForm.value.tokenContract.trim()
    const symbol = tokenForm.value.symbol.trim()

    if (!chain || !tokenContract || !symbol) {
      tokenErrorMessage.value = t('healthScanner.tokenValidationRequired')
      tokenSuccessMessage.value = ''
      return
    }

    creatingToken.value = true
    tokenErrorMessage.value = ''
    tokenSuccessMessage.value = ''

    try {
      const created = await createMonitorToken({
        chain,
        tokenContract,
        symbol,
        enabled: tokenForm.value.enabled,
      })

      latestCreatedToken.value = created
      tokenForm.value.tokenContract = ''
      tokenForm.value.symbol = ''
      tokenSuccessMessage.value = t('healthScanner.tokenCreateSuccess', { id: created.id })
    } catch (error) {
      tokenErrorMessage.value = getApiErrorMessage(error, t('healthScanner.tokenCreateFailed'))
    } finally {
      creatingToken.value = false
    }
  }

  async function fetchChains() {
    loadingChains.value = true
    chainErrorMessage.value = ''

    try {
      const data = await getChains()
      chains.value = data

      if (data.length > 0 && !selectedChainKey.value) {
        const first = data[0]
        selectedChainKey.value = `${first.chain}::${first.network}`
        await fetchChainDetail()
      }
    } catch (error) {
      chainErrorMessage.value = getApiErrorMessage(error, t('healthScanner.chainLoadFailed'))
    } finally {
      loadingChains.value = false
    }
  }

  async function fetchChainDetail() {
    if (!selectedChainKey.value) {
      selectedChain.value = null
      return
    }

    const [chain, network] = selectedChainKey.value.split('::')
    if (!chain || !network) {
      selectedChain.value = null
      return
    }

    loadingChainDetail.value = true
    chainErrorMessage.value = ''

    try {
      selectedChain.value = await getChainDetail(chain, network)
    } catch (error) {
      chainErrorMessage.value = getApiErrorMessage(error, t('healthScanner.chainDetailLoadFailed'))
    } finally {
      loadingChainDetail.value = false
    }
  }

  async function submitChain() {
    const chain = chainForm.value.chain.trim()
    const network = chainForm.value.network.trim()
    const rpcUrl = chainForm.value.rpcUrl.trim()
    const confirmRequired = Number.parseInt(chainForm.value.confirmRequired, 10)

    if (!chain || !network || !rpcUrl || !Number.isFinite(confirmRequired) || confirmRequired < 0) {
      chainErrorMessage.value = t('healthScanner.chainValidationRequired')
      chainSuccessMessage.value = ''
      return
    }

    creatingChain.value = true
    chainErrorMessage.value = ''
    chainSuccessMessage.value = ''

    try {
      const created = await createChain({
        chain,
        network,
        rpcUrl,
        confirmRequired,
        enabled: chainForm.value.enabled,
      })

      latestCreatedChain.value = created
      chainSuccessMessage.value = t('healthScanner.chainCreateSuccess', { id: created.id })
      selectedChainKey.value = `${created.chain}::${created.network}`
      await fetchChains()
    } catch (error) {
      chainErrorMessage.value = getApiErrorMessage(error, t('healthScanner.chainCreateFailed'))
    } finally {
      creatingChain.value = false
    }
  }

  async function runRefreshPriceConfig() {
    refreshingPriceConfig.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''

    try {
      priceRuntimeRefreshResult.value = await refreshPriceRuntimeConfig()
      internalSuccessMessage.value = t('healthScanner.internalRefreshPriceConfigSuccess')
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalRefreshPriceConfigFailed'))
    } finally {
      refreshingPriceConfig.value = false
    }
  }

  async function runRefreshPriceWsConfig() {
    refreshingPriceWsConfig.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''

    try {
      priceWsRuntimeRefreshResult.value = await refreshPriceWsRuntimeConfig()
      internalSuccessMessage.value = t('healthScanner.internalRefreshPriceWsConfigSuccess')
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalRefreshPriceWsConfigFailed'))
    } finally {
      refreshingPriceWsConfig.value = false
    }
  }

  async function fetchFailureInsights() {
    loadingFailureSummary.value = true
    internalErrorMessage.value = ''

    try {
      const [summary, last] = await Promise.all([
        getAlertFailureSummary(),
        getLastFailedAlert(),
      ])

      failureSummary.value = summary
      lastFailedAlert.value = last
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalFailureLoadFailed'))
    } finally {
      loadingFailureSummary.value = false
    }
  }

  async function runRetryFailedAlerts() {
    retryingFailedAlerts.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''

    try {
      batchRetryResult.value = await retryFailedAlerts(parsedRetryFailedLimit.value)
      internalSuccessMessage.value = t('healthScanner.internalRetryFailedSuccess')
      await fetchFailureInsights()
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalRetryFailedFailed'))
    } finally {
      retryingFailedAlerts.value = false
    }
  }

  async function runEvaluatePriceRules() {
    evaluatingPriceRules.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''

    try {
      priceRuleEvaluateResult.value = await evaluatePriceRules()
      internalSuccessMessage.value = t('healthScanner.internalEvaluatePriceRulesSuccess')
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalEvaluatePriceRulesFailed'))
    } finally {
      evaluatingPriceRules.value = false
    }
  }

  async function fetchRuleHitStatsData() {
    loadingRuleHitStats.value = true
    internalErrorMessage.value = ''

    try {
      ruleHitStats.value = await getRuleHitStats(true)
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalRuleHitStatsLoadFailed'))
    } finally {
      loadingRuleHitStats.value = false
    }
  }

  async function runRetryInternalAlert() {
    if (parsedRetryInternalAlertId.value === null) {
      internalErrorMessage.value = t('healthScanner.internalRetrySingleValidation')
      internalSuccessMessage.value = ''
      return
    }

    retryingSingleInternalAlert.value = true
    internalErrorMessage.value = ''
    internalSuccessMessage.value = ''

    try {
      retryInternalAlertResult.value = await retryInternalAlert(parsedRetryInternalAlertId.value)
      internalSuccessMessage.value = t('healthScanner.internalRetrySingleSuccess')
      await fetchFailureInsights()
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalRetrySingleFailed'))
    } finally {
      retryingSingleInternalAlert.value = false
    }
  }

  async function fetchPriceTicksData() {
    loadingPriceTicks.value = true
    internalErrorMessage.value = ''

    try {
      priceTicks.value = await getPriceTicks({
        provider: priceQueryForm.value.provider.trim() || undefined,
        instId: priceQueryForm.value.instId.trim() || undefined,
        from: Number.parseInt(priceQueryForm.value.from, 10) || undefined,
        to: Number.parseInt(priceQueryForm.value.to, 10) || undefined,
        limit: Number.parseInt(priceQueryForm.value.limit, 10) || undefined,
      })
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalPriceTicksLoadFailed'))
    } finally {
      loadingPriceTicks.value = false
    }
  }

  async function fetchPriceTickAggregateData() {
    const instId = priceQueryForm.value.instId.trim()
    if (!instId) {
      internalErrorMessage.value = t('healthScanner.internalPriceAggregateValidation')
      return
    }

    loadingPriceTickAggregate.value = true
    internalErrorMessage.value = ''

    try {
      priceTickAggregate.value = await getPriceTickAggregate({
        provider: priceQueryForm.value.provider.trim() || undefined,
        instId,
        from: Number.parseInt(priceQueryForm.value.from, 10) || undefined,
        to: Number.parseInt(priceQueryForm.value.to, 10) || undefined,
        bucketMs: Number.parseInt(priceQueryForm.value.bucketMs, 10) || undefined,
        limit: Number.parseInt(priceQueryForm.value.limit, 10) || undefined,
      })
    } catch (error) {
      internalErrorMessage.value = getApiErrorMessage(error, t('healthScanner.internalPriceAggregateLoadFailed'))
    } finally {
      loadingPriceTickAggregate.value = false
    }
  }

  function getHealthStatusClass(status: string) {
    const normalized = status.trim().toUpperCase()

    if (normalized === 'UP' || normalized === 'HEALTHY' || normalized === 'OK') {
      return 'text-emerald-600'
    }

    if (normalized === 'DEGRADED' || normalized === 'WARN' || normalized === 'WARNING') {
      return 'text-amber-600'
    }

    if (normalized === 'DOWN' || normalized === 'FAIL' || normalized === 'ERROR') {
      return 'text-rose-600'
    }

    return 'text-slate-500'
  }

  function formatFallbackValue(value: unknown) {
    if (value === null || value === undefined || value === '') {
      return '--'
    }

    return String(value)
  }

  function formatDateTime(value: unknown) {
    if (value === null || value === undefined || value === '') {
      return '--'
    }

    const text = String(value)
    const date = new Date(text)

    if (Number.isNaN(date.getTime())) {
      return text
    }

    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date)
  }

  function onScannerModeModelChange(value: string) {
    scannerMode.value = value === 'full' ? 'full' : 'incremental'
  }

  function onAddressEnabledModelChange(value: string) {
    addressForm.value.enabled = value !== 'false'
  }
  function onTokenEnabledModelChange(value: string) {
    tokenForm.value.enabled = value !== 'false'
  }
  function onChainEnabledModelChange(value: string) {
    chainForm.value.enabled = value !== 'false'
  }
  function onSelectedChainModelChange(value: string) {
    selectedChainKey.value = value
    void fetchChainDetail()
  }

  function getHistoryStatusText(item: ScannerHistoryItem) {
    return item.success ? t('healthScanner.historySuccess') : t('healthScanner.historyFailed')
  }

  function getHistoryStatusClass(item: ScannerHistoryItem) {
    return item.success ? 'text-emerald-600' : 'text-rose-600'
  }

  function getHistoryModeText(mode: ScannerMode) {
    return mode === 'full' ? t('healthScanner.fullMode') : t('healthScanner.incrementalMode')
  }

  function getHistoryDetailText(item: ScannerHistoryItem) {
    if (!item.success) {
      return item.message || t('healthScanner.runFailed')
    }

    return t('healthScanner.historyDetailSuccess', {
      inserted: item.insertedCount ?? '--',
      created: item.createdCount ?? '--',
    })
  }

  function appendHistory(item: ScannerHistoryItem) {
    scanHistory.value = [item, ...scanHistory.value].slice(0, HISTORY_MAX_ITEMS)
    persistHistory()
  }

  function persistHistory() {
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(scanHistory.value))
  }

  function restoreHistory() {
    if (typeof window === 'undefined') {
      return
    }

    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) {
      return
    }

    try {
      const parsed = JSON.parse(raw) as ScannerHistoryItem[]
      if (Array.isArray(parsed)) {
        scanHistory.value = parsed.slice(0, HISTORY_MAX_ITEMS)
      }
    } catch {
      scanHistory.value = []
    }
  }

  onMounted(() => {
    restoreHistory()
    void fetchHealthStatus()
    void fetchChains()
    void fetchFailureInsights()
    void fetchRuleHitStatsData()
  })

  return {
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
  }
}
