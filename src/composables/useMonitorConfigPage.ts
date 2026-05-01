import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createAddressScope,
  createChain,
  createMonitorAddress,
  createMonitorToken,
  createPricePullTarget,
  createPriceProviderConfig,
  createScopeToken,
  deleteAddressScope,
  deleteChain,
  deleteMonitorAddress,
  deletePricePullTarget,
  deletePriceProviderConfig,
  deleteScopeToken,
  disableChain,
  disablePriceProviderConfig,
  enableChain,
  enablePriceProviderConfig,
  executeApi,
  getChainDetail,
  getChains,
  getHoldings,
  getMonitorTree,
  getMonitorTokens,
  getPricePullTargets,
  getPriceProviderConfigs,
  updateAddressScope,
  updateMonitorAddress,
  updatePricePullTarget,
  updatePriceProviderConfig,
  updateScopeToken,
} from '../api'
import { useAppStore } from '../stores/app'

import type {
  AddressScope,
  ChainConfig,
  HoldingSnapshot,
  MonitorAddress,
  MonitorTreeAddressNode,
  MonitorToken,
  PriceProviderConfig,
  PricePullTarget,
  ScopeToken,
} from '../types'
import { formatDateTime } from '../utils/formatters'

export function useMonitorConfigPage() {
  const { t, locale } = useI18n()
  const appStore = useAppStore()
  const HOLDINGS_POLL_INTERVAL_MS = 45_000
  const HOLDINGS_API_LIMIT = 200
  const MONITOR_TREE_LIMIT = 200

  const loadingAddresses = ref(false)
  const loadingAddressHoldings = ref(false)
  const loadingAddressScopes = ref(false)
  const loadingScopeTokens = ref(false)
  const loadingTokens = ref(false)
  const loadingChains = ref(false)
  const loadingPricePullTargets = ref(false)
  const loadingPriceProviderConfigs = ref(false)
  const loadingChainDetail = ref(false)
  const chainActionKey = ref('')
  const pricePullTargetActionKey = ref('')
  const priceProviderConfigActionKey = ref('')

  const creatingAddress = ref(false)
  const creatingAddressScope = ref(false)
  const creatingScopeToken = ref(false)
  const creatingToken = ref(false)
  const creatingChain = ref(false)
  const creatingPricePullTarget = ref(false)
  const creatingPriceProviderConfig = ref(false)

  const addressErrorMessage = ref('')
  const addressHoldingErrorMessage = ref('')
  const addressSuccessMessage = ref('')
  const addressScopeErrorMessage = ref('')
  const addressScopeSuccessMessage = ref('')
  const scopeTokenErrorMessage = ref('')
  const scopeTokenSuccessMessage = ref('')
  const tokenErrorMessage = ref('')
  const tokenSuccessMessage = ref('')
  const chainErrorMessage = ref('')
  const chainSuccessMessage = ref('')
  const pricePullTargetErrorMessage = ref('')
  const pricePullTargetSuccessMessage = ref('')
  const priceProviderConfigErrorMessage = ref('')
  const priceProviderConfigSuccessMessage = ref('')

  const addresses = ref<MonitorAddress[]>([])
  const addressScopes = ref<AddressScope[]>([])
  const scopeTokens = ref<ScopeToken[]>([])
  const tokens = ref<MonitorToken[]>([])
  const chains = ref<ChainConfig[]>([])
  const holdingsByAddressKey = ref<Record<string, HoldingSnapshot>>({})
  const holdingsByAddressTokenKey = ref<Record<string, HoldingSnapshot>>({})
  const selectedChain = ref<ChainConfig | null>(null)
  const pricePullTargets = ref<PricePullTarget[]>([])
  const priceProviderConfigs = ref<PriceProviderConfig[]>([])
  const selectedChainKey = ref('')
  const editingPricePullTargetId = ref<number | null>(null)
  const editingPriceProviderConfigId = ref<number | null>(null)
  const editingAddressId = ref<number | null>(null)
  const editingAddressScopeId = ref<number | null>(null)
  const editingScopeTokenId = ref<number | null>(null)

  const addressDrawerOpen = ref(false)
  const addressScopeDrawerOpen = ref(false)
  const scopeTokenDrawerOpen = ref(false)
  const addressRequestController = ref<AbortController | null>(null)
  const holdingsRequestController = ref<AbortController | null>(null)
  const holdingsPollTimer = ref<ReturnType<typeof window.setInterval> | null>(null)
  const addressScopeRequestController = ref<AbortController | null>(null)
  const scopeTokenRequestController = ref<AbortController | null>(null)
  const tokenRequestController = ref<AbortController | null>(null)
  const chainRequestController = ref<AbortController | null>(null)
  const priceTargetRequestController = ref<AbortController | null>(null)
  const priceProviderRequestController = ref<AbortController | null>(null)

  const tokenCache = new Map<string, MonitorToken[]>()
  const monitorTreeCache = new Map<string, MonitorTreeAddressNode[]>()
  const chainCache = new Map<string, ChainConfig[]>()
  const priceTargetCache = new Map<string, PricePullTarget[]>()
  const priceProviderCache = new Map<string, PriceProviderConfig[]>()
  const monitorTreeInFlight = new Map<string, Promise<MonitorTreeAddressNode[]>>()
  const tokenInFlight = new Map<string, Promise<MonitorToken[]>>()
  const chainInFlight = new Map<string, Promise<ChainConfig[]>>()
  const priceTargetInFlight = new Map<string, Promise<PricePullTarget[]>>()
  const priceProviderInFlight = new Map<string, Promise<PriceProviderConfig[]>>()

  const latestCreatedAddress = ref<MonitorAddress | null>(null)
  const latestCreatedAddressScope = ref<AddressScope | null>(null)
  const latestCreatedScopeToken = ref<ScopeToken | null>(null)
  const latestCreatedToken = ref<MonitorToken | null>(null)
  const latestCreatedChain = ref<ChainConfig | null>(null)
  const latestCreatedPricePullTarget = ref<PricePullTarget | null>(null)
  const latestCreatedPriceProviderConfig = ref<PriceProviderConfig | null>(null)

  const addressForm = ref({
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
  const addressScopeForm = ref({
    monitorAddressId: '',
    chain: 'ETH',
    network: 'mainnet',
    enabled: true,
  })
  const scopeTokenForm = ref({
    monitorScopeId: '',
    tokenContract: 'NATIVE',
    symbol: 'ETH',
    decimals: '18',
    enabled: true,
  })
  const chainForm = ref({
    chain: 'ETH',
    network: 'sepolia',
    rpcHttpUrl: '',
    rpcWsUrl: '',
    balanceProtocol: 'HTTP',
    confirmRequired: '12',
    enabled: true,
  })
  const pricePullTargetForm = ref({
    assetId: '1',
    providerConfigId: '1',
    instType: 'SPOT',
    instId: '',
    quoteSymbol: 'USDT',
    enabled: true,
    pollIntervalMs: '1000',
    priority: '100',
  })
  const priceProviderConfigForm = ref({
    providerName: 'okx',
    baseUrl: '',
    enabled: true,
    priority: '1',
    timeoutMs: '1500',
  })

  const batchAddressForm = ref({
    address: '',
    tag: '',
    enabled: true,
    scopes: [] as Array<{
      chain: string
      network: string
      enabled: boolean
      tokens: Array<{
        tokenContract: string
        symbol: string
        decimals: string
        enabled: boolean
      }>
    }>,
  })

  const addressFilters = ref({
    q: '',
    enabled: '',
    limit: '50',
  })
  const tokenFilters = ref({
    q: '',
    chain: '',
    enabled: '',
    limit: '50',
  })
  const addressScopeFilters = ref({
    monitorAddressId: '',
    chain: '',
    network: '',
    enabled: '',
    limit: '50',
  })
  const scopeTokenFilters = ref({
    monitorScopeId: '',
    q: '',
    enabled: '',
    limit: '50',
  })
  const pricePullTargetFilters = ref({
    q: '',
    chain: '',
    enabled: '',
    limit: '100',
  })
  const priceProviderFilters = ref({
    q: '',
    enabled: '',
    limit: '100',
  })
  const chainFilterDraft = ref({
    keyword: '',
    enabled: '',
  })
  const chainFilterApplied = ref({
    keyword: '',
    enabled: '',
  })

  const enabledOptions = computed(() => [
    { label: t('common.enabled'), value: 'true' },
    { label: t('common.disabled'), value: 'false' },
  ])
  const enabledFilterOptions = computed(() => [
    { label: t('monitorConfig.allStatus'), value: '' },
    ...enabledOptions.value,
  ])

  const addressOptions = computed(() =>
    addresses.value.map((a) => ({
      label: `[ID: ${a.id}] ${a.tag} (${a.address.slice(0, 6)}...${a.address.slice(-4)})`,
      value: String(a.id),
    })),
  )

  const addressScopeOptions = computed(() =>
    addressScopes.value.map((s) => {
      const parentAddr = addresses.value.find((a) => a.id === s.monitorAddressId)
      const tag = parentAddr?.tag || `Address#${s.monitorAddressId}`
      return {
        label: `[ID: ${s.id}] ${s.chain}/${s.network} (${tag})`,
        value: String(s.id),
      }
    }),
  )

  const selectedChainOptions = computed(() =>
    chains.value.map((item) => ({
      label: `${item.chain} / ${item.network}`,
      value: `${item.chain}::${item.network}`,
    })),
  )
  const filteredChains = computed(() => {
    const keyword = chainFilterApplied.value.keyword.toLowerCase()
    const enabled =
      chainFilterApplied.value.enabled === ''
        ? null
        : chainFilterApplied.value.enabled === 'true'

    return chains.value.filter((item) => {
      const keywordMatched =
        keyword === '' ||
        item.chain.toLowerCase().includes(keyword) ||
        item.network.toLowerCase().includes(keyword) ||
        (item.rpcHttpUrl || item.rpcUrl || '').toLowerCase().includes(keyword) ||
        (item.rpcWsUrl || '').toLowerCase().includes(keyword) ||
        (item.balanceProtocol || 'HTTP').toLowerCase().includes(keyword)
      const enabledMatched = enabled === null || item.enabled === enabled
      return keywordMatched && enabledMatched
    })
  })

  function toCacheKey(value: unknown) {
    return JSON.stringify(value)
  }

  function setCache<T>(cache: Map<string, T>, key: string, value: T) {
    cache.set(key, value)
    if (cache.size > 40) {
      const firstKey = cache.keys().next().value
      if (firstKey) {
        cache.delete(firstKey)
      }
    }
  }

  function pushConfigToast(message: string, tone: 'success' | 'error' | 'info' = 'info') {
    if (!message.trim()) {
      return
    }

    appStore.pushToast(message, tone, 3200, t('toastSources.monitorConfig'))
  }

  function cancelAddressRequest() {
    addressRequestController.value?.abort()
    addressRequestController.value = null
  }

  function cancelHoldingsRequest() {
    holdingsRequestController.value?.abort()
    holdingsRequestController.value = null
  }

  function cancelAddressScopeRequest() {
    addressScopeRequestController.value?.abort()
    addressScopeRequestController.value = null
  }

  function cancelScopeTokenRequest() {
    scopeTokenRequestController.value?.abort()
    scopeTokenRequestController.value = null
  }

  function cancelTokenRequest() {
    tokenRequestController.value?.abort()
    tokenRequestController.value = null
  }

  function cancelChainRequest() {
    chainRequestController.value?.abort()
    chainRequestController.value = null
  }

  function cancelPriceTargetRequest() {
    priceTargetRequestController.value?.abort()
    priceTargetRequestController.value = null
  }

  function cancelPriceProviderRequest() {
    priceProviderRequestController.value?.abort()
    priceProviderRequestController.value = null
  }

  function cancelRequestsForTabSwitch(
    activeTab: 'address' | 'scope' | 'scopeToken' | 'token' | 'price' | 'provider' | 'chain',
  ) {
    if (activeTab !== 'address') cancelAddressRequest()
    if (activeTab !== 'scope') cancelAddressScopeRequest()
    if (activeTab !== 'scopeToken') cancelScopeTokenRequest()
    if (activeTab !== 'token') cancelTokenRequest()
    if (activeTab !== 'price') cancelPriceTargetRequest()
    if (activeTab !== 'provider') cancelPriceProviderRequest()
    if (activeTab !== 'chain') cancelChainRequest()
  }

  function resetPricePullTargetForm() {
    pricePullTargetForm.value = {
      assetId: '1',
      providerConfigId: '1',
      instType: 'SPOT',
      instId: '',
      quoteSymbol: 'USDT',
      enabled: true,
      pollIntervalMs: '1000',
      priority: '100',
    }
  }

  function resetPriceProviderConfigForm() {
    priceProviderConfigForm.value = {
      providerName: 'okx',
      baseUrl: '',
      enabled: true,
      priority: '1',
      timeoutMs: '1500',
    }
  }

  function toHoldingKey(chain: string, address: string) {
    return `${chain.trim().toUpperCase()}::${address.trim().toLowerCase()}`
  }

  function toHoldingTokenKey(chain: string, address: string, tokenContract: string) {
    return `${toHoldingKey(chain, address)}::${tokenContract.trim().toUpperCase()}`
  }

  function isNativeTokenContract(tokenContract: string) {
    const normalized = tokenContract.trim().toUpperCase()
    return (
      normalized === 'NATIVE' ||
      normalized === 'NATIVE_TOKEN' ||
      normalized === 'NATIVE_COIN' ||
      normalized === 'NATIVECOIN'
    )
  }

  function normalizeAddress(value: string) {
    return value.trim().toLowerCase()
  }

  function applyAddressFilters(data: MonitorAddress[]) {
    const q = addressFilters.value.q.trim().toLowerCase()
    const enabled =
      addressFilters.value.enabled === ''
        ? null
        : addressFilters.value.enabled === 'true'
    const limit = Math.max(1, Number.parseInt(addressFilters.value.limit, 10) || 50)

    return data
      .filter((item) => {
        const qMatched =
          !q ||
          item.address.toLowerCase().includes(q) ||
          item.tag.toLowerCase().includes(q)
        const enabledMatched = enabled === null || item.enabled === enabled
        return qMatched && enabledMatched
      })
      .slice(0, limit)
  }

  function applyMonitorTreeRows(rows: MonitorTreeAddressNode[]) {
    const nextAddresses: MonitorAddress[] = []
    const nextScopes: AddressScope[] = []
    const nextScopeTokens: ScopeToken[] = []

    for (const addressNode of rows) {
      const firstScopeChain = addressNode.scopes[0]?.chain || 'GLOBAL'
      nextAddresses.push({
        id: addressNode.id,
        chain: firstScopeChain,
        address: normalizeAddress(addressNode.address),
        tag: addressNode.tag || '',
        enabled: Boolean(addressNode.enabled),
      })

      for (const scope of addressNode.scopes || []) {
        nextScopes.push({
          id: scope.id,
          monitorAddressId: addressNode.id,
          chain: scope.chain,
          network: scope.network,
          enabled: Boolean(scope.enabled),
        })

        for (const token of scope.tokens || []) {
          nextScopeTokens.push({
            id: token.id,
            monitorScopeId: scope.id,
            tokenContract: token.tokenContract,
            symbol: token.symbol,
            decimals: token.decimals,
            enabled: Boolean(token.enabled),
          })
        }
      }
    }

    addresses.value = applyAddressFilters(nextAddresses)
    addressScopes.value = nextScopes
    scopeTokens.value = nextScopeTokens
  }

  async function fetchMonitorTree(options?: {
    loadingTarget?: 'address' | 'scope' | 'scopeToken'
  }) {
    const enabledOnly = addressFilters.value.enabled === 'true'
    const limit = Math.min(500, Math.max(1, Number.parseInt(addressFilters.value.limit, 10) || MONITOR_TREE_LIMIT))
    const queryKey = toCacheKey({ enabledOnly, limit })

    if (options?.loadingTarget === 'address') loadingAddresses.value = true
    if (options?.loadingTarget === 'scope') loadingAddressScopes.value = true
    if (options?.loadingTarget === 'scopeToken') loadingScopeTokens.value = true

    const controller = new AbortController()
    if (options?.loadingTarget === 'address') {
      cancelAddressRequest()
      addressRequestController.value = controller
      addressErrorMessage.value = ''
    }
    if (options?.loadingTarget === 'scope') {
      cancelAddressScopeRequest()
      addressScopeRequestController.value = controller
      addressScopeErrorMessage.value = ''
    }
    if (options?.loadingTarget === 'scopeToken') {
      cancelScopeTokenRequest()
      scopeTokenRequestController.value = controller
      scopeTokenErrorMessage.value = ''
    }

    const cached = monitorTreeCache.get(queryKey)
    if (cached) {
      applyMonitorTreeRows(cached)
      if (options?.loadingTarget === 'address') void fetchAddressHoldings({ silent: true })
      if (options?.loadingTarget === 'address') loadingAddresses.value = false
      if (options?.loadingTarget === 'scope') loadingAddressScopes.value = false
      if (options?.loadingTarget === 'scopeToken') loadingScopeTokens.value = false
      return
    }

    await executeApi({
      request: async () => {
        const existing = monitorTreeInFlight.get(queryKey)
        if (existing) {
          return existing
        }
        const requestPromise = getMonitorTree(
          {
            enabledOnly,
            limit,
          },
          { signal: controller.signal },
        ).finally(() => {
          monitorTreeInFlight.delete(queryKey)
        })
        monitorTreeInFlight.set(queryKey, requestPromise)
        return requestPromise
      },
      fallbackMessage:
        options?.loadingTarget === 'scope'
          ? t('monitorConfig.scopeLoadFailed')
          : options?.loadingTarget === 'scopeToken'
            ? t('monitorConfig.scopeTokenLoadFailed')
            : t('monitorConfig.addressLoadFailed'),
      onSuccess: (rows) => {
        setCache(monitorTreeCache, queryKey, rows)
        applyMonitorTreeRows(rows)
        if (options?.loadingTarget === 'address') {
          void fetchAddressHoldings({ silent: true })
        }
      },
      onError: (message) => {
        if (options?.loadingTarget === 'scope') {
          addressScopeErrorMessage.value = message
          pushConfigToast(message, 'error')
          return
        }
        if (options?.loadingTarget === 'scopeToken') {
          scopeTokenErrorMessage.value = message
          pushConfigToast(message, 'error')
          return
        }
        addressErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        if (options?.loadingTarget === 'address' && addressRequestController.value === controller) {
          addressRequestController.value = null
          loadingAddresses.value = false
        }
        if (options?.loadingTarget === 'scope' && addressScopeRequestController.value === controller) {
          addressScopeRequestController.value = null
          loadingAddressScopes.value = false
        }
        if (options?.loadingTarget === 'scopeToken' && scopeTokenRequestController.value === controller) {
          scopeTokenRequestController.value = null
          loadingScopeTokens.value = false
        }
      },
    })
  }

  function safeTimestamp(value: string) {
    const ts = new Date(value).getTime()
    return Number.isFinite(ts) ? ts : 0
  }

  function formatRawBalance(balanceRaw: string, decimals: number) {
    if (!/^-?\d+$/.test(balanceRaw.trim())) {
      return '--'
    }

    const normalizedDecimals = Number.isFinite(decimals) && decimals >= 0 ? Math.floor(decimals) : 0
    const negative = balanceRaw.startsWith('-')
    const digits = (negative ? balanceRaw.slice(1) : balanceRaw).replace(/^0+/, '') || '0'
    const padded = digits.padStart(normalizedDecimals + 1, '0')
    const integerPart = normalizedDecimals > 0 ? padded.slice(0, -normalizedDecimals) : padded
    const fractionSource = normalizedDecimals > 0 ? padded.slice(-normalizedDecimals).replace(/0+$/, '') : ''
    const fractionPart = fractionSource.slice(0, 6)
    const rendered = fractionPart ? `${integerPart}.${fractionPart}` : integerPart
    return negative ? `-${rendered}` : rendered
  }

  function getHoldingByAddress(item: Pick<MonitorAddress, 'chain' | 'address'>) {
    return holdingsByAddressKey.value[toHoldingKey(item.chain, item.address)] || null
  }

  function getHoldingByAddressToken(item: Pick<HoldingSnapshot, 'chain' | 'address' | 'tokenContract'>) {
    return (
      holdingsByAddressTokenKey.value[toHoldingTokenKey(item.chain, item.address, item.tokenContract)] || null
    )
  }

  function formatAddressHoldingBalance(item: Pick<MonitorAddress, 'chain' | 'address'>) {
    const holding = getHoldingByAddress(item)
    if (!holding) {
      return '--'
    }
    const amount = formatRawBalance(holding.balanceRaw, holding.decimals)
    if (amount === '--') {
      return '--'
    }
    return `${amount} ${holding.tokenSymbol}`.trim()
  }

  function formatAddressHoldingUpdatedAt(item: Pick<MonitorAddress, 'chain' | 'address'>) {
    const holding = getHoldingByAddress(item)
    if (!holding) {
      return '--'
    }
    return formatDateTime(holding.balanceUpdatedAt, {
      locale: locale.value,
      fallback: '--',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  }

  function formatTokenHoldingBalance(item: Pick<HoldingSnapshot, 'chain' | 'address' | 'tokenContract'>) {
    const holding = getHoldingByAddressToken(item)
    if (!holding) {
      return '--'
    }
    const amount = formatRawBalance(holding.balanceRaw, holding.decimals)
    if (amount === '--') {
      return '--'
    }
    return `${amount} ${holding.tokenSymbol}`.trim()
  }

  function formatTokenHoldingUpdatedAt(item: Pick<HoldingSnapshot, 'chain' | 'address' | 'tokenContract'>) {
    const holding = getHoldingByAddressToken(item)
    if (!holding) {
      return '--'
    }
    return formatDateTime(holding.balanceUpdatedAt, {
      locale: locale.value,
      fallback: '--',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  }

  async function fetchAddressHoldings(options?: { silent?: boolean }) {
    const silent = options?.silent ?? false
    const chainSet = new Set(
      addressScopes.value
        .map((item) => item.chain.trim().toUpperCase())
        .filter((item) => item.length > 0),
    )

    if (chainSet.size === 0) {
      holdingsByAddressKey.value = {}
      holdingsByAddressTokenKey.value = {}
      addressHoldingErrorMessage.value = ''
      return
    }

    if (!silent) {
      loadingAddressHoldings.value = true
    }
    addressHoldingErrorMessage.value = ''
    cancelHoldingsRequest()
    const controller = new AbortController()
    holdingsRequestController.value = controller

    await executeApi({
      request: async () => {
        const allRows = await Promise.all(
          Array.from(chainSet).map((chain) =>
            getHoldings(
              {
                chain,
                limit: HOLDINGS_API_LIMIT,
              },
              { signal: controller.signal },
            ),
          ),
        )
        return allRows.flat()
      },
      fallbackMessage: t('monitorConfig.addressHoldingLoadFailed'),
      onSuccess: (rows) => {
        const latestByAddress: Record<string, HoldingSnapshot> = {}
        const latestByAddressToken: Record<string, HoldingSnapshot> = {}
        for (const row of rows) {
          const addressKey = toHoldingKey(row.chain, row.address)
          const tokenKey = toHoldingTokenKey(row.chain, row.address, row.tokenContract)

          const existingAddress = latestByAddress[addressKey]
          if (!existingAddress) {
            latestByAddress[addressKey] = row
          } else {
            const rowIsNative = isNativeTokenContract(row.tokenContract)
            const existingIsNative = isNativeTokenContract(existingAddress.tokenContract)
            if (
              (rowIsNative && !existingIsNative) ||
              (rowIsNative === existingIsNative &&
                safeTimestamp(row.balanceUpdatedAt) >= safeTimestamp(existingAddress.balanceUpdatedAt))
            ) {
              latestByAddress[addressKey] = row
            }
          }

          const existingToken = latestByAddressToken[tokenKey]
          if (!existingToken || safeTimestamp(row.balanceUpdatedAt) >= safeTimestamp(existingToken.balanceUpdatedAt)) {
            latestByAddressToken[tokenKey] = row
          }
        }
        holdingsByAddressKey.value = latestByAddress
        holdingsByAddressTokenKey.value = latestByAddressToken
      },
      onError: (message) => {
        addressHoldingErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        if (holdingsRequestController.value === controller) {
          holdingsRequestController.value = null
          if (!silent) {
            loadingAddressHoldings.value = false
          }
        }
      },
    })
  }

  async function fetchAddresses(_useSearchEndpoint = false) {
    await fetchMonitorTree({ loadingTarget: 'address' })
  }

  async function fetchTokens() {
    const q = tokenFilters.value.q.trim() || undefined
    const chain = tokenFilters.value.chain.trim() || undefined
    const enabled = tokenFilters.value.enabled === '' ? undefined : tokenFilters.value.enabled === 'true'
    const limit = Number.parseInt(tokenFilters.value.limit, 10) || 50
    const queryKey = toCacheKey({ q, chain, enabled, limit })
    const cached = tokenCache.get(queryKey)
    if (cached) {
      tokens.value = cached
      tokenErrorMessage.value = ''
      return
    }

    loadingTokens.value = true
    tokenErrorMessage.value = ''
    cancelTokenRequest()
    const controller = new AbortController()
    tokenRequestController.value = controller

    await executeApi({
      request: async () => {
        const existing = tokenInFlight.get(queryKey)
        if (existing) {
          return existing
        }
        const requestPromise = getMonitorTokens(
          {
            q,
            chain,
            enabled,
            limit,
          },
          { signal: controller.signal },
        ).finally(() => {
          tokenInFlight.delete(queryKey)
        })
        tokenInFlight.set(queryKey, requestPromise)
        return requestPromise
      },
      fallbackMessage: t('monitorConfig.tokenLoadFailed'),
      onSuccess: (data) => {
        setCache(tokenCache, queryKey, data)
        tokens.value = data
      },
      onError: (message) => {
        tokenErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        if (tokenRequestController.value === controller) {
          tokenRequestController.value = null
          loadingTokens.value = false
        }
      },
    })
  }

  async function fetchAddressScopes() {
    await fetchMonitorTree({ loadingTarget: 'scope' })
  }

  async function fetchScopeTokens() {
    await fetchMonitorTree({ loadingTarget: 'scopeToken' })
  }

  async function submitAddress() {
    const address = addressForm.value.address.trim()
    const tag = addressForm.value.tag.trim()

    if (!address || !tag) {
      addressErrorMessage.value = t('monitorConfig.addressValidationRequired')
      addressSuccessMessage.value = ''
      return
    }

    creatingAddress.value = true
    addressErrorMessage.value = ''
    addressSuccessMessage.value = ''

    await executeApi({
      request: () =>
        editingAddressId.value !== null
          ? updateMonitorAddress({
              address,
              tag,
              enabled: addressForm.value.enabled,
            })
          : createMonitorAddress({
              address,
              tag,
              enabled: addressForm.value.enabled,
            }),
      fallbackMessage: editingAddressId.value !== null ? t('monitorConfig.addressUpdateFailed') : t('monitorConfig.addressCreateFailed'),
      onSuccess: async (data) => {
        if (editingAddressId.value !== null) {
          addressSuccessMessage.value = t('monitorConfig.addressUpdateSuccess')
        } else {
          latestCreatedAddress.value = data
          addressSuccessMessage.value = t('monitorConfig.addressCreateSuccess', { id: data.id })
        }
        pushConfigToast(addressSuccessMessage.value, 'success')
        addressForm.value.address = ''
        addressForm.value.tag = ''
        monitorTreeCache.clear()
        await fetchAddresses()
      },
      onError: (message) => {
        addressErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        creatingAddress.value = false
      },
    })
  }

  async function submitBatchAddress() {
    const address = batchAddressForm.value.address.trim()
    const tag = batchAddressForm.value.tag.trim()

    if (!address || !tag) {
      addressErrorMessage.value = t('monitorConfig.addressValidationRequired')
      addressSuccessMessage.value = ''
      return false
    }

    creatingAddress.value = true
    addressErrorMessage.value = ''
    addressSuccessMessage.value = ''

    return await executeApi({
      request: async () => {
        // 1. Create Address
        const createdAddress = await createMonitorAddress({
          address,
          tag,
          enabled: batchAddressForm.value.enabled,
        })
        latestCreatedAddress.value = createdAddress

        // 2. Create Scopes and Tokens
        for (const scope of batchAddressForm.value.scopes) {
          const createdScope = await createAddressScope({
            monitorAddressId: createdAddress.id,
            chain: scope.chain,
            network: scope.network,
            enabled: scope.enabled,
          })

          for (const token of scope.tokens) {
            await createScopeToken({
              monitorScopeId: createdScope.id,
              tokenContract: token.tokenContract,
              symbol: token.symbol || undefined,
              decimals: token.decimals ? Number.parseInt(token.decimals, 10) : undefined,
              enabled: token.enabled,
            })
          }
        }
        return true
      },
      fallbackMessage: t('monitorConfig.addressCreateFailed'),
      onSuccess: async () => {
        addressSuccessMessage.value = t('monitorConfig.batchAddressSuccess')
        pushConfigToast(addressSuccessMessage.value, 'success')
        monitorTreeCache.clear()
        await fetchAddresses()
        // Reset form
        batchAddressForm.value = {
          address: '',
          tag: '',
          enabled: true,
          scopes: [],
        }
      },
      onError: (message) => {
        addressErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        creatingAddress.value = false
      },
    })
  }

  async function submitToken() {
    const chain = tokenForm.value.chain.trim()
    const tokenContract = tokenForm.value.tokenContract.trim()
    const symbol = tokenForm.value.symbol.trim()

    if (!chain || !tokenContract || !symbol) {
      tokenErrorMessage.value = t('monitorConfig.tokenValidationRequired')
      tokenSuccessMessage.value = ''
      return
    }

    creatingToken.value = true
    tokenErrorMessage.value = ''
    tokenSuccessMessage.value = ''

    await executeApi({
      request: () =>
        createMonitorToken({
          chain,
          tokenContract,
          symbol,
          enabled: tokenForm.value.enabled,
        }),
      fallbackMessage: t('monitorConfig.tokenCreateFailed'),
      onSuccess: async (created) => {
        latestCreatedToken.value = created
        tokenForm.value.tokenContract = ''
        tokenForm.value.symbol = ''
        tokenSuccessMessage.value = t('monitorConfig.tokenCreateSuccess', { id: created.id })
        pushConfigToast(tokenSuccessMessage.value, 'success')
        tokenCache.clear()
        await fetchTokens()
      },
      onError: (message) => {
        tokenErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        creatingToken.value = false
      },
    })
  }

  async function submitAddressScope() {
    const monitorAddressId = Number.parseInt(addressScopeForm.value.monitorAddressId, 10)
    const chain = addressScopeForm.value.chain.trim()
    const network = addressScopeForm.value.network.trim()

    if (!Number.isFinite(monitorAddressId) || monitorAddressId < 1 || !chain || !network) {
      addressScopeErrorMessage.value = t('monitorConfig.scopeValidationRequired')
      addressScopeSuccessMessage.value = ''
      return
    }

    creatingAddressScope.value = true
    addressScopeErrorMessage.value = ''
    addressScopeSuccessMessage.value = ''

    await executeApi({
      request: () =>
        editingAddressScopeId.value !== null
          ? updateAddressScope({
              monitorAddressId,
              chain,
              network,
              enabled: addressScopeForm.value.enabled,
            })
          : createAddressScope({
              monitorAddressId,
              chain,
              network,
              enabled: addressScopeForm.value.enabled,
            }),
      fallbackMessage: editingAddressScopeId.value !== null ? t('monitorConfig.scopeUpdateFailed') : t('monitorConfig.scopeCreateFailed'),
      onSuccess: async (data) => {
        if (editingAddressScopeId.value !== null) {
          addressScopeSuccessMessage.value = t('monitorConfig.scopeUpdateSuccess')
        } else {
          latestCreatedAddressScope.value = data
          addressScopeSuccessMessage.value = t('monitorConfig.scopeCreateSuccess', { id: data.id })
        }
        pushConfigToast(addressScopeSuccessMessage.value, 'success')
        monitorTreeCache.clear()
        await fetchAddressScopes()
      },
      onError: (message) => {
        addressScopeErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        creatingAddressScope.value = false
      },
    })
  }

  async function submitScopeToken() {
    const monitorScopeId = Number.parseInt(scopeTokenForm.value.monitorScopeId, 10)
    const tokenContract = scopeTokenForm.value.tokenContract.trim()
    const symbol = scopeTokenForm.value.symbol.trim() || undefined
    const decimalsRaw = scopeTokenForm.value.decimals.trim()
    const decimalsParsed = decimalsRaw ? Number.parseInt(decimalsRaw, 10) : Number.NaN
    const decimals =
      Number.isFinite(decimalsParsed) && decimalsParsed >= 0
        ? decimalsParsed
        : undefined

    if (!Number.isFinite(monitorScopeId) || monitorScopeId < 1 || !tokenContract) {
      scopeTokenErrorMessage.value = t('monitorConfig.scopeTokenValidationRequired')
      scopeTokenSuccessMessage.value = ''
      return
    }

    creatingScopeToken.value = true
    scopeTokenErrorMessage.value = ''
    scopeTokenSuccessMessage.value = ''

    await executeApi({
      request: () =>
        editingScopeTokenId.value !== null
          ? updateScopeToken({
              monitorScopeId,
              tokenContract,
              symbol,
              decimals,
              enabled: scopeTokenForm.value.enabled,
            })
          : createScopeToken({
              monitorScopeId,
              tokenContract,
              symbol,
              decimals,
              enabled: scopeTokenForm.value.enabled,
            }),
      fallbackMessage: editingScopeTokenId.value !== null ? t('monitorConfig.scopeTokenUpdateFailed') : t('monitorConfig.scopeTokenCreateFailed'),
      onSuccess: async (data) => {
        if (editingScopeTokenId.value !== null) {
          scopeTokenSuccessMessage.value = t('monitorConfig.scopeTokenUpdateSuccess')
        } else {
          latestCreatedScopeToken.value = data
          scopeTokenSuccessMessage.value = t('monitorConfig.scopeTokenCreateSuccess', { id: data.id })
        }
        pushConfigToast(scopeTokenSuccessMessage.value, 'success')
        monitorTreeCache.clear()
        await fetchScopeTokens()
      },
      onError: (message) => {
        scopeTokenErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        creatingScopeToken.value = false
      },
    })
  }

  async function removeMonitorAddress(id: number) {
    if (!window.confirm(t('monitorConfig.addressDeleteConfirm'))) return

    await executeApi({
      request: () => deleteMonitorAddress(id),
      fallbackMessage: t('monitorConfig.addressDeleteFailed'),
      onSuccess: async () => {
        addressSuccessMessage.value = t('monitorConfig.addressDeleteSuccess')
        pushConfigToast(addressSuccessMessage.value, 'success')
        monitorTreeCache.clear()
        await fetchAddresses()
      },
      onError: (message) => {
        addressErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
    })
  }

  async function removeAddressScope(id: number) {
    if (!window.confirm(t('monitorConfig.scopeDeleteConfirm'))) return

    await executeApi({
      request: () => deleteAddressScope(id),
      fallbackMessage: t('monitorConfig.scopeDeleteFailed'),
      onSuccess: async () => {
        addressScopeSuccessMessage.value = t('monitorConfig.scopeDeleteSuccess')
        pushConfigToast(addressScopeSuccessMessage.value, 'success')
        monitorTreeCache.clear()
        await fetchAddressScopes()
      },
      onError: (message) => {
        addressScopeErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
    })
  }

  async function removeScopeToken(id: number) {
    if (!window.confirm(t('monitorConfig.scopeTokenDeleteConfirm'))) return

    await executeApi({
      request: () => deleteScopeToken(id),
      fallbackMessage: t('monitorConfig.scopeTokenDeleteFailed'),
      onSuccess: async () => {
        scopeTokenSuccessMessage.value = t('monitorConfig.scopeTokenDeleteSuccess')
        pushConfigToast(scopeTokenSuccessMessage.value, 'success')
        monitorTreeCache.clear()
        await fetchScopeTokens()
      },
      onError: (message) => {
        scopeTokenErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
    })
  }

  function applyChainFilter() {
    chainFilterApplied.value = {
      keyword: chainFilterDraft.value.keyword.trim(),
      enabled: chainFilterDraft.value.enabled,
    }
  }

  function resetChainFilter() {
    chainFilterDraft.value = {
      keyword: '',
      enabled: '',
    }
    chainFilterApplied.value = {
      keyword: '',
      enabled: '',
    }
  }

  async function fetchChains() {
    const queryKey = 'list'
    const cached = chainCache.get(queryKey)
    if (cached) {
      chains.value = cached
      chainErrorMessage.value = ''
      if (cached.length > 0 && !selectedChainKey.value) {
        selectedChainKey.value = `${cached[0].chain}::${cached[0].network}`
      }
      return
    }

    loadingChains.value = true
    chainErrorMessage.value = ''
    cancelChainRequest()
    const controller = new AbortController()
    chainRequestController.value = controller

    await executeApi({
      request: async () => {
        const existing = chainInFlight.get(queryKey)
        if (existing) {
          return existing
        }
        const requestPromise = getChains({ signal: controller.signal }).finally(() => {
          chainInFlight.delete(queryKey)
        })
        chainInFlight.set(queryKey, requestPromise)
        return requestPromise
      },
      fallbackMessage: t('monitorConfig.chainLoadFailed'),
      onSuccess: (data) => {
        setCache(chainCache, queryKey, data)
        chains.value = data

        if (data.length > 0 && !selectedChainKey.value) {
          selectedChainKey.value = `${data[0].chain}::${data[0].network}`
        }
      },
      onError: (message) => {
        chainErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        if (chainRequestController.value === controller) {
          chainRequestController.value = null
          loadingChains.value = false
        }
      },
    })
  }

  async function fetchPricePullTargets() {
    const q = pricePullTargetFilters.value.q.trim() || undefined
    const enabled =
      pricePullTargetFilters.value.enabled === ''
        ? undefined
        : pricePullTargetFilters.value.enabled === 'true'
    const providerConfigId = Number.parseInt(pricePullTargetFilters.value.chain, 10)
    const limit = Number.parseInt(pricePullTargetFilters.value.limit, 10) || 100
    const normalizedProviderConfigId = Number.isFinite(providerConfigId) ? providerConfigId : undefined
    const queryKey = toCacheKey({ q, enabled, providerConfigId: normalizedProviderConfigId, limit })
    const cached = priceTargetCache.get(queryKey)
    if (cached) {
      pricePullTargets.value = cached
      pricePullTargetErrorMessage.value = ''
      return
    }

    loadingPricePullTargets.value = true
    pricePullTargetErrorMessage.value = ''
    cancelPriceTargetRequest()
    const controller = new AbortController()
    priceTargetRequestController.value = controller

    await executeApi({
      request: async () => {
        const existing = priceTargetInFlight.get(queryKey)
        if (existing) {
          return existing
        }
        const requestPromise = getPricePullTargets(
          {
            q,
            enabled,
            providerConfigId: normalizedProviderConfigId,
            limit,
          },
          { signal: controller.signal },
        ).finally(() => {
          priceTargetInFlight.delete(queryKey)
        })
        priceTargetInFlight.set(queryKey, requestPromise)
        return requestPromise
      },
      fallbackMessage: t('monitorConfig.pricePullTargetLoadFailed'),
      onSuccess: (data) => {
        setCache(priceTargetCache, queryKey, data)
        pricePullTargets.value = data
      },
      onError: (message) => {
        pricePullTargetErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        if (priceTargetRequestController.value === controller) {
          priceTargetRequestController.value = null
          loadingPricePullTargets.value = false
        }
      },
    })
  }

  async function fetchPriceProviderConfigs() {
    const q = priceProviderFilters.value.q.trim() || undefined
    const enabled =
      priceProviderFilters.value.enabled === ''
        ? undefined
        : priceProviderFilters.value.enabled === 'true'
    const limit = Number.parseInt(priceProviderFilters.value.limit, 10) || 100
    const queryKey = toCacheKey({ q, enabled, limit })
    const cached = priceProviderCache.get(queryKey)
    if (cached) {
      priceProviderConfigs.value = cached
      priceProviderConfigErrorMessage.value = ''
      return
    }

    loadingPriceProviderConfigs.value = true
    priceProviderConfigErrorMessage.value = ''
    cancelPriceProviderRequest()
    const controller = new AbortController()
    priceProviderRequestController.value = controller

    await executeApi({
      request: async () => {
        const existing = priceProviderInFlight.get(queryKey)
        if (existing) {
          return existing
        }
        const requestPromise = getPriceProviderConfigs(
          {
            q,
            enabled,
            limit,
          },
          { signal: controller.signal },
        ).finally(() => {
          priceProviderInFlight.delete(queryKey)
        })
        priceProviderInFlight.set(queryKey, requestPromise)
        return requestPromise
      },
      fallbackMessage: t('monitorConfig.priceProviderLoadFailed'),
      onSuccess: (data) => {
        setCache(priceProviderCache, queryKey, data)
        priceProviderConfigs.value = data
      },
      onError: (message) => {
        priceProviderConfigErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        if (priceProviderRequestController.value === controller) {
          priceProviderRequestController.value = null
          loadingPriceProviderConfigs.value = false
        }
      },
    })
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

    await executeApi({
      request: () => getChainDetail(chain, network),
      fallbackMessage: t('monitorConfig.chainDetailLoadFailed'),
      onSuccess: (data) => {
        selectedChain.value = data
      },
      onError: (message) => {
        chainErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        loadingChainDetail.value = false
      },
    })
  }

  async function submitChain() {
    const chain = chainForm.value.chain.trim()
    const network = chainForm.value.network.trim()
    const rpcHttpUrl = chainForm.value.rpcHttpUrl.trim()
    const rpcWsUrl = chainForm.value.rpcWsUrl.trim()
    const balanceProtocol = chainForm.value.balanceProtocol.trim().toUpperCase()
    const confirmRequired = Number.parseInt(chainForm.value.confirmRequired, 10)
    const isHttpRpcValid = /^https?:\/\//i.test(rpcHttpUrl)
    const isWsRpcValid = rpcWsUrl === '' || /^wss?:\/\//i.test(rpcWsUrl)
    const isProtocolValid = balanceProtocol === 'HTTP' || balanceProtocol === 'WS'

    if (
      !chain ||
      !network ||
      !rpcHttpUrl ||
      !isHttpRpcValid ||
      !isWsRpcValid ||
      !isProtocolValid ||
      !Number.isFinite(confirmRequired) ||
      confirmRequired < 1
    ) {
      chainErrorMessage.value = t('monitorConfig.chainValidationRequired')
      chainSuccessMessage.value = ''
      return
    }

    creatingChain.value = true
    chainErrorMessage.value = ''
    chainSuccessMessage.value = ''

    await executeApi({
      request: () =>
        createChain({
          chain,
          network,
          rpcHttpUrl,
          rpcWsUrl: rpcWsUrl || undefined,
          balanceProtocol: balanceProtocol as 'HTTP' | 'WS',
          confirmRequired,
          enabled: chainForm.value.enabled,
          rpcUrl: rpcHttpUrl,
        }),
      fallbackMessage: t('monitorConfig.chainCreateFailed'),
      onSuccess: async (created) => {
        latestCreatedChain.value = created
        chainSuccessMessage.value = t('monitorConfig.chainCreateSuccess', { id: created.id })
        pushConfigToast(chainSuccessMessage.value, 'success')
        selectedChainKey.value = `${created.chain}::${created.network}`
        chainCache.clear()
        await fetchChains()
        await fetchChainDetail()
      },
      onError: (message) => {
        chainErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        creatingChain.value = false
      },
    })
  }

  async function submitPricePullTarget() {
    const assetId = Number.parseInt(pricePullTargetForm.value.assetId, 10)
    const providerConfigId = Number.parseInt(pricePullTargetForm.value.providerConfigId, 10)
    const instType = pricePullTargetForm.value.instType.trim()
    const instId = pricePullTargetForm.value.instId.trim()
    const quoteSymbol = pricePullTargetForm.value.quoteSymbol.trim()
    const pollIntervalMs = Number.parseInt(pricePullTargetForm.value.pollIntervalMs, 10)
    const priority = Number.parseInt(pricePullTargetForm.value.priority, 10)

    if (
      !Number.isFinite(assetId) ||
      assetId < 1 ||
      !Number.isFinite(providerConfigId) ||
      providerConfigId < 1 ||
      !instType ||
      !instId ||
      !quoteSymbol
    ) {
      pricePullTargetErrorMessage.value = t('monitorConfig.pricePullTargetValidationRequired')
      pricePullTargetSuccessMessage.value = ''
      return
    }

    creatingPricePullTarget.value = true
    pricePullTargetErrorMessage.value = ''
    pricePullTargetSuccessMessage.value = ''
    await executeApi({
      request: async () => {
      const payload = {
        assetId,
        providerConfigId,
        instType,
        instId,
        quoteSymbol,
        enabled: pricePullTargetForm.value.enabled,
        pollIntervalMs: Number.isFinite(pollIntervalMs) && pollIntervalMs > 0 ? pollIntervalMs : undefined,
        priority: Number.isFinite(priority) && priority >= 0 ? priority : undefined,
      }

      if (editingPricePullTargetId.value !== null) {
        const updated = await updatePricePullTarget(editingPricePullTargetId.value, payload)
        latestCreatedPricePullTarget.value = updated
        pricePullTargetSuccessMessage.value = t('monitorConfig.pricePullTargetUpdateSuccess', {
          id: updated.id,
        })
      } else {
        const created = await createPricePullTarget(payload)
        latestCreatedPricePullTarget.value = created
        pricePullTargetSuccessMessage.value = t('monitorConfig.pricePullTargetCreateSuccess', {
          id: created.id,
        })
      }

      pushConfigToast(pricePullTargetSuccessMessage.value, 'success')

      resetPricePullTargetForm()
      editingPricePullTargetId.value = null
      priceTargetCache.clear()
      await fetchPricePullTargets()
      },
      fallbackMessage:
        editingPricePullTargetId.value !== null
          ? t('monitorConfig.pricePullTargetUpdateFailed')
          : t('monitorConfig.pricePullTargetCreateFailed'),
      onError: (message) => {
        pricePullTargetErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        creatingPricePullTarget.value = false
      },
    })
  }

  async function submitPriceProviderConfig() {
    const providerName = priceProviderConfigForm.value.providerName.trim()
    const baseUrl = priceProviderConfigForm.value.baseUrl.trim()
    const priority = Number.parseInt(priceProviderConfigForm.value.priority, 10)
    const timeoutMs = Number.parseInt(priceProviderConfigForm.value.timeoutMs, 10)

    if (!providerName || !baseUrl) {
      priceProviderConfigErrorMessage.value = t('monitorConfig.priceProviderValidationRequired')
      priceProviderConfigSuccessMessage.value = ''
      return
    }

    creatingPriceProviderConfig.value = true
    priceProviderConfigErrorMessage.value = ''
    priceProviderConfigSuccessMessage.value = ''

    await executeApi({
      request: async () => {
        const payload = {
          providerName,
          baseUrl,
          enabled: priceProviderConfigForm.value.enabled,
          priority: Number.isFinite(priority) && priority >= 0 ? priority : undefined,
          timeoutMs: Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : undefined,
        }

        if (editingPriceProviderConfigId.value !== null) {
          const updated = await updatePriceProviderConfig(editingPriceProviderConfigId.value, payload)
          latestCreatedPriceProviderConfig.value = updated
          priceProviderConfigSuccessMessage.value = t('monitorConfig.priceProviderUpdateSuccess', {
            id: updated.id,
          })
        } else {
          const created = await createPriceProviderConfig(payload)
          latestCreatedPriceProviderConfig.value = created
          priceProviderConfigSuccessMessage.value = t('monitorConfig.priceProviderCreateSuccess', {
            id: created.id,
          })
        }

        pushConfigToast(priceProviderConfigSuccessMessage.value, 'success')

        resetPriceProviderConfigForm()
        editingPriceProviderConfigId.value = null
        priceProviderCache.clear()
        await fetchPriceProviderConfigs()
      },
      fallbackMessage:
        editingPriceProviderConfigId.value !== null
          ? t('monitorConfig.priceProviderUpdateFailed')
          : t('monitorConfig.priceProviderCreateFailed'),
      onError: (message) => {
        priceProviderConfigErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        creatingPriceProviderConfig.value = false
      },
    })
  }

  function startEditPricePullTarget(item: PricePullTarget) {
    editingPricePullTargetId.value = item.id
    pricePullTargetErrorMessage.value = ''
    pricePullTargetSuccessMessage.value = ''
    pricePullTargetForm.value = {
      assetId: String(item.assetId),
      providerConfigId: String(item.providerConfigId),
      instType: item.instType,
      instId: item.instId,
      quoteSymbol: item.quoteSymbol,
      enabled: item.enabled,
      pollIntervalMs: item.pollIntervalMs !== undefined ? String(item.pollIntervalMs) : '',
      priority: String(item.priority),
    }
  }

  function cancelEditPricePullTarget() {
    editingPricePullTargetId.value = null
    resetPricePullTargetForm()
  }

  function startEditPriceProviderConfig(item: PriceProviderConfig) {
    editingPriceProviderConfigId.value = item.id
    priceProviderConfigErrorMessage.value = ''
    priceProviderConfigSuccessMessage.value = ''
    priceProviderConfigForm.value = {
      providerName: item.providerName,
      baseUrl: item.baseUrl,
      enabled: item.enabled,
      priority: String(item.priority),
      timeoutMs: String(item.timeoutMs),
    }
  }

  function cancelEditPriceProviderConfig() {
    editingPriceProviderConfigId.value = null
    resetPriceProviderConfigForm()
  }

  async function toggleChainEnabled(item: ChainConfig) {
    chainActionKey.value = `${item.chain}::${item.network}`
    chainErrorMessage.value = ''

    await executeApi({
      request: async () => {
        if (item.enabled) {
          await disableChain(item.chain, item.network)
        } else {
          await enableChain(item.chain, item.network)
        }

        chainCache.clear()
        await fetchChains()
        if (selectedChainKey.value === `${item.chain}::${item.network}`) {
          await fetchChainDetail()
        }
      },
      fallbackMessage: t('monitorConfig.chainToggleFailed'),
      onSuccess: () => {
        pushConfigToast(
          item.enabled ? t('monitorConfig.chainDisabledSuccess') : t('monitorConfig.chainEnabledSuccess'),
          'success',
        )
      },
      onError: (message) => {
        chainErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        chainActionKey.value = ''
      },
    })
  }

  async function removeChain(item: ChainConfig) {
    if (!window.confirm(t('monitorConfig.chainDeleteConfirm'))) {
      return
    }

    chainActionKey.value = `${item.chain}::${item.network}`
    chainErrorMessage.value = ''

    await executeApi({
      request: async () => {
        await deleteChain(item.chain, item.network)
        if (selectedChainKey.value === `${item.chain}::${item.network}`) {
          selectedChainKey.value = ''
          selectedChain.value = null
        }
        chainCache.clear()
        await fetchChains()
      },
      fallbackMessage: t('monitorConfig.chainDeleteFailed'),
      onSuccess: () => {
        pushConfigToast(t('common.deleted'), 'success')
      },
      onError: (message) => {
        chainErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        chainActionKey.value = ''
      },
    })
  }

  async function removePricePullTarget(item: PricePullTarget) {
    if (!window.confirm(t('monitorConfig.pricePullTargetDeleteConfirm'))) {
      return
    }

    pricePullTargetActionKey.value = String(item.id)
    pricePullTargetErrorMessage.value = ''
    await executeApi({
      request: async () => {
        await deletePricePullTarget(item.id)
        if (editingPricePullTargetId.value === item.id) {
          cancelEditPricePullTarget()
        }
        priceTargetCache.clear()
        await fetchPricePullTargets()
      },
      fallbackMessage: t('monitorConfig.pricePullTargetDeleteFailed'),
      onSuccess: () => {
        pushConfigToast(t('common.deleted'), 'success')
      },
      onError: (message) => {
        pricePullTargetErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        pricePullTargetActionKey.value = ''
      },
    })
  }

  async function togglePriceProviderConfigEnabled(item: PriceProviderConfig) {
    priceProviderConfigActionKey.value = String(item.id)
    priceProviderConfigErrorMessage.value = ''

    await executeApi({
      request: async () => {
        if (item.enabled) {
          await disablePriceProviderConfig(item.id)
        } else {
          await enablePriceProviderConfig(item.id)
        }

        priceProviderCache.clear()
        await fetchPriceProviderConfigs()
      },
      fallbackMessage: t('monitorConfig.priceProviderToggleFailed'),
      onSuccess: () => {
        pushConfigToast(
          item.enabled
            ? t('monitorConfig.priceProviderDisabledSuccess')
            : t('monitorConfig.priceProviderEnabledSuccess'),
          'success',
        )
      },
      onError: (message) => {
        priceProviderConfigErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        priceProviderConfigActionKey.value = ''
      },
    })
  }

  async function removePriceProviderConfig(item: PriceProviderConfig) {
    if (!window.confirm(t('monitorConfig.priceProviderDeleteConfirm'))) {
      return
    }

    priceProviderConfigActionKey.value = String(item.id)
    priceProviderConfigErrorMessage.value = ''

    await executeApi({
      request: async () => {
        await deletePriceProviderConfig(item.id)
        if (editingPriceProviderConfigId.value === item.id) {
          cancelEditPriceProviderConfig()
        }
        priceProviderCache.clear()
        await fetchPriceProviderConfigs()
      },
      fallbackMessage: t('monitorConfig.priceProviderDeleteFailed'),
      onSuccess: () => {
        pushConfigToast(t('common.deleted'), 'success')
      },
      onError: (message) => {
        priceProviderConfigErrorMessage.value = message
        pushConfigToast(message, 'error')
      },
      onFinally: () => {
        priceProviderConfigActionKey.value = ''
      },
    })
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

  function onPricePullTargetEnabledModelChange(value: string) {
    pricePullTargetForm.value.enabled = value !== 'false'
  }

  function onPriceProviderConfigEnabledModelChange(value: string) {
    priceProviderConfigForm.value.enabled = value !== 'false'
  }

  function onSelectedChainModelChange(value: string) {
    selectedChainKey.value = value
    void fetchChainDetail()
  }

  function closeTreeConfigDrawers() {
    addressDrawerOpen.value = false
    addressScopeDrawerOpen.value = false
    scopeTokenDrawerOpen.value = false
  }

  function openAddressCreateDrawer() {
    closeTreeConfigDrawers()
    editingAddressId.value = null
    addressForm.value = { address: '', tag: '', enabled: true }
    addressDrawerOpen.value = true
  }

  function openAddressEditDrawer(address: MonitorAddress) {
    closeTreeConfigDrawers()
    editingAddressId.value = address.id
    addressForm.value = { address: address.address, tag: address.tag, enabled: address.enabled }
    addressDrawerOpen.value = true
  }

  function closeAddressDrawer() {
    addressDrawerOpen.value = false
  }

  function openAddressScopeCreateDrawer() {
    closeTreeConfigDrawers()
    editingAddressScopeId.value = null
    addressScopeForm.value = {
      monitorAddressId: addressScopeForm.value.monitorAddressId,
      chain: 'ETH',
      network: 'mainnet',
      enabled: true,
    }
    addressScopeDrawerOpen.value = true
  }

  function openAddressScopeCreateDrawerForAddress(addressId: number) {
    addressScopeForm.value.monitorAddressId = String(addressId)
    openAddressScopeCreateDrawer()
  }

  function openAddressScopeEditDrawer(scope: AddressScope) {
    closeTreeConfigDrawers()
    editingAddressScopeId.value = scope.id
    addressScopeForm.value = {
      monitorAddressId: String(scope.monitorAddressId),
      chain: scope.chain,
      network: scope.network,
      enabled: scope.enabled,
    }
    addressScopeDrawerOpen.value = true
  }

  function closeAddressScopeDrawer() {
    addressScopeDrawerOpen.value = false
  }

  function openScopeTokenCreateDrawer() {
    closeTreeConfigDrawers()
    editingScopeTokenId.value = null
    scopeTokenForm.value = {
      monitorScopeId: scopeTokenForm.value.monitorScopeId,
      tokenContract: 'NATIVE',
      symbol: 'ETH',
      decimals: '18',
      enabled: true,
    }
    scopeTokenDrawerOpen.value = true
  }

  function openScopeTokenCreateDrawerForScope(scopeId: number) {
    scopeTokenForm.value.monitorScopeId = String(scopeId)
    openScopeTokenCreateDrawer()
  }

  function openScopeTokenEditDrawer(token: ScopeToken) {
    closeTreeConfigDrawers()
    editingScopeTokenId.value = token.id
    scopeTokenForm.value = {
      monitorScopeId: String(token.monitorScopeId),
      tokenContract: token.tokenContract,
      symbol: token.symbol || '',
      decimals: String(token.decimals ?? 18),
      enabled: token.enabled,
    }
    scopeTokenDrawerOpen.value = true
  }

  function closeScopeTokenDrawer() {
    scopeTokenDrawerOpen.value = false
  }

  onMounted(() => {
    void Promise.all([
      fetchAddresses(),
      fetchAddressScopes(),
      fetchScopeTokens(),
      fetchTokens(),
      fetchChains(),
      fetchPricePullTargets(),
      fetchPriceProviderConfigs(),
    ])
    holdingsPollTimer.value = window.setInterval(() => {
      void fetchAddressHoldings({ silent: true })
    }, HOLDINGS_POLL_INTERVAL_MS)
  })

  onBeforeUnmount(() => {
    cancelAddressRequest()
    cancelHoldingsRequest()
    cancelAddressScopeRequest()
    cancelScopeTokenRequest()
    cancelTokenRequest()
    cancelChainRequest()
    cancelPriceTargetRequest()
    cancelPriceProviderRequest()
    monitorTreeInFlight.clear()
    tokenInFlight.clear()
    chainInFlight.clear()
    priceTargetInFlight.clear()
    priceProviderInFlight.clear()
    monitorTreeCache.clear()
    if (holdingsPollTimer.value) {
      window.clearInterval(holdingsPollTimer.value)
      holdingsPollTimer.value = null
    }
  })

  return {
    t,
    loadingAddresses,
    loadingAddressHoldings,
    loadingAddressScopes,
    loadingScopeTokens,
    loadingTokens,
    loadingChains,
    loadingPricePullTargets,
    loadingPriceProviderConfigs,
    loadingChainDetail,
    chainActionKey,
    pricePullTargetActionKey,
    priceProviderConfigActionKey,
    creatingAddress,
    creatingAddressScope,
    creatingScopeToken,
    creatingToken,
    creatingChain,
    creatingPricePullTarget,
    creatingPriceProviderConfig,
    addressErrorMessage,
    addressHoldingErrorMessage,
    addressSuccessMessage,
    addressScopeErrorMessage,
    addressScopeSuccessMessage,
    scopeTokenErrorMessage,
    scopeTokenSuccessMessage,
    tokenErrorMessage,
    tokenSuccessMessage,
    chainErrorMessage,
    chainSuccessMessage,
    pricePullTargetErrorMessage,
    pricePullTargetSuccessMessage,
    priceProviderConfigErrorMessage,
    priceProviderConfigSuccessMessage,
    addresses,
    addressScopes,
    scopeTokens,
    tokens,
    chains,
    pricePullTargets,
    priceProviderConfigs,
    selectedChain,
    selectedChainKey,
    editingAddressId,
    editingAddressScopeId,
    editingScopeTokenId,
    editingPricePullTargetId,
    editingPriceProviderConfigId,
    latestCreatedAddress,
    latestCreatedAddressScope,
    latestCreatedScopeToken,
    latestCreatedToken,
    latestCreatedChain,
    latestCreatedPricePullTarget,
    latestCreatedPriceProviderConfig,
    addressForm,
    addressScopeForm,
    scopeTokenForm,
    tokenForm,
    chainForm,
    pricePullTargetForm,
    priceProviderConfigForm,
    batchAddressForm,
    addressFilters,
    addressScopeFilters,
    scopeTokenFilters,
    tokenFilters,
    pricePullTargetFilters,
    priceProviderFilters,
    chainFilterDraft,
    chainFilterApplied,
    enabledOptions,
    enabledFilterOptions,
    addressOptions,
    addressScopeOptions,
    selectedChainOptions,
    filteredChains,
    cancelRequestsForTabSwitch,
    fetchAddresses,
    fetchAddressHoldings,
    formatAddressHoldingBalance,
    formatAddressHoldingUpdatedAt,
    formatTokenHoldingBalance,
    formatTokenHoldingUpdatedAt,
    fetchAddressScopes,
    fetchScopeTokens,
    fetchTokens,
    applyChainFilter,
    resetChainFilter,
    submitAddress,
    submitBatchAddress,
    submitAddressScope,
    submitScopeToken,
    submitToken,
    fetchChains,
    fetchPricePullTargets,
    fetchPriceProviderConfigs,
    fetchChainDetail,
    submitChain,
    submitPricePullTarget,
    submitPriceProviderConfig,
    startEditPricePullTarget,
    cancelEditPricePullTarget,
    startEditPriceProviderConfig,
    cancelEditPriceProviderConfig,
    toggleChainEnabled,
    removeChain,
    removePricePullTarget,
    togglePriceProviderConfigEnabled,
    removePriceProviderConfig,
    onAddressEnabledModelChange,
    onTokenEnabledModelChange,
    onChainEnabledModelChange,
    onPricePullTargetEnabledModelChange,
    onPriceProviderConfigEnabledModelChange,
    onSelectedChainModelChange,
    openAddressCreateDrawer,
    openAddressEditDrawer,
    closeAddressDrawer,
    openAddressScopeCreateDrawer,
    openAddressScopeCreateDrawerForAddress,
    openAddressScopeEditDrawer,
    closeAddressScopeDrawer,
    openScopeTokenCreateDrawer,
    openScopeTokenCreateDrawerForScope,
    openScopeTokenEditDrawer,
    closeScopeTokenDrawer,
    removeMonitorAddress,
    removeAddressScope,
    removeScopeToken,
    addressDrawerOpen,
    addressScopeDrawerOpen,
    scopeTokenDrawerOpen,
  }
}



