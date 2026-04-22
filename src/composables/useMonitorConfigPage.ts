import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createChain,
  createMonitorAddress,
  createMonitorToken,
  createPricePullTarget,
  createPriceProviderConfig,
  deleteChain,
  deletePricePullTarget,
  deletePriceProviderConfig,
  disableChain,
  disablePriceProviderConfig,
  enableChain,
  enablePriceProviderConfig,
  executeApi,
  getChainDetail,
  getChains,
  getMonitorAddresses,
  getMonitorTokens,
  getPricePullTargets,
  getPriceProviderConfigs,
  searchMonitorAddresses,
  updatePricePullTarget,
  updatePriceProviderConfig,
} from '../api'

import type {
  ChainConfig,
  MonitorAddress,
  MonitorToken,
  PriceProviderConfig,
  PricePullTarget,
} from '../types'

export function useMonitorConfigPage() {
  const { t } = useI18n()

  const loadingAddresses = ref(false)
  const loadingTokens = ref(false)
  const loadingChains = ref(false)
  const loadingPricePullTargets = ref(false)
  const loadingPriceProviderConfigs = ref(false)
  const loadingChainDetail = ref(false)
  const chainActionKey = ref('')
  const pricePullTargetActionKey = ref('')
  const priceProviderConfigActionKey = ref('')

  const creatingAddress = ref(false)
  const creatingToken = ref(false)
  const creatingChain = ref(false)
  const creatingPricePullTarget = ref(false)
  const creatingPriceProviderConfig = ref(false)

  const addressErrorMessage = ref('')
  const addressSuccessMessage = ref('')
  const tokenErrorMessage = ref('')
  const tokenSuccessMessage = ref('')
  const chainErrorMessage = ref('')
  const chainSuccessMessage = ref('')
  const pricePullTargetErrorMessage = ref('')
  const pricePullTargetSuccessMessage = ref('')
  const priceProviderConfigErrorMessage = ref('')
  const priceProviderConfigSuccessMessage = ref('')

  const addresses = ref<MonitorAddress[]>([])
  const tokens = ref<MonitorToken[]>([])
  const chains = ref<ChainConfig[]>([])
  const selectedChain = ref<ChainConfig | null>(null)
  const pricePullTargets = ref<PricePullTarget[]>([])
  const priceProviderConfigs = ref<PriceProviderConfig[]>([])
  const selectedChainKey = ref('')
  const editingPricePullTargetId = ref<number | null>(null)
  const editingPriceProviderConfigId = ref<number | null>(null)
  const addressRequestController = ref<AbortController | null>(null)
  const tokenRequestController = ref<AbortController | null>(null)
  const chainRequestController = ref<AbortController | null>(null)
  const priceTargetRequestController = ref<AbortController | null>(null)
  const priceProviderRequestController = ref<AbortController | null>(null)

  const addressCache = new Map<string, MonitorAddress[]>()
  const tokenCache = new Map<string, MonitorToken[]>()
  const chainCache = new Map<string, ChainConfig[]>()
  const priceTargetCache = new Map<string, PricePullTarget[]>()
  const priceProviderCache = new Map<string, PriceProviderConfig[]>()
  const addressInFlight = new Map<string, Promise<MonitorAddress[]>>()
  const tokenInFlight = new Map<string, Promise<MonitorToken[]>>()
  const chainInFlight = new Map<string, Promise<ChainConfig[]>>()
  const priceTargetInFlight = new Map<string, Promise<PricePullTarget[]>>()
  const priceProviderInFlight = new Map<string, Promise<PriceProviderConfig[]>>()

  const latestCreatedAddress = ref<MonitorAddress | null>(null)
  const latestCreatedToken = ref<MonitorToken | null>(null)
  const latestCreatedChain = ref<ChainConfig | null>(null)
  const latestCreatedPricePullTarget = ref<PricePullTarget | null>(null)
  const latestCreatedPriceProviderConfig = ref<PriceProviderConfig | null>(null)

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

  const addressFilters = ref({
    q: '',
    chain: '',
    enabled: '',
    limit: '50',
  })
  const tokenFilters = ref({
    q: '',
    chain: '',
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
        item.rpcUrl.toLowerCase().includes(keyword)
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

  function cancelAddressRequest() {
    addressRequestController.value?.abort()
    addressRequestController.value = null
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

  function cancelRequestsForTabSwitch(activeTab: 'address' | 'token' | 'price' | 'provider' | 'chain') {
    if (activeTab !== 'address') cancelAddressRequest()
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

  async function fetchAddresses(useSearchEndpoint = false) {
    const q = addressFilters.value.q.trim() || undefined
    const chain = addressFilters.value.chain.trim() || undefined
    const enabled = addressFilters.value.enabled === '' ? undefined : addressFilters.value.enabled === 'true'
    const limit = Number.parseInt(addressFilters.value.limit, 10) || 50
    const queryKey = toCacheKey({ endpoint: useSearchEndpoint ? 'search' : 'list', q, chain, enabled, limit })
    const cached = addressCache.get(queryKey)
    if (cached) {
      addresses.value = cached
      addressErrorMessage.value = ''
      return
    }

    loadingAddresses.value = true
    addressErrorMessage.value = ''
    cancelAddressRequest()
    const controller = new AbortController()
    addressRequestController.value = controller

    await executeApi({
      request: async () => {
        const existing = addressInFlight.get(queryKey)
        if (existing) {
          return existing
        }
        const requestPromise = (
          useSearchEndpoint
            ? searchMonitorAddresses(
                {
                  q,
                  chain,
                  limit,
                  enabledOnly: enabled === true ? true : undefined,
                },
                { signal: controller.signal },
              )
            : getMonitorAddresses(
                {
                  q,
                  chain,
                  enabled,
                  limit,
                },
                { signal: controller.signal },
              )
        ).finally(() => {
          addressInFlight.delete(queryKey)
        })
        addressInFlight.set(queryKey, requestPromise)
        return requestPromise
      },
      fallbackMessage: t('monitorConfig.addressLoadFailed'),
      onSuccess: (data) => {
        setCache(addressCache, queryKey, data)
        addresses.value = data
      },
      onError: (message) => {
        addressErrorMessage.value = message
      },
      onFinally: () => {
        if (addressRequestController.value === controller) {
          addressRequestController.value = null
          loadingAddresses.value = false
        }
      },
    })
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
      },
      onFinally: () => {
        if (tokenRequestController.value === controller) {
          tokenRequestController.value = null
          loadingTokens.value = false
        }
      },
    })
  }

  async function submitAddress() {
    const chain = addressForm.value.chain.trim()
    const address = addressForm.value.address.trim()
    const tag = addressForm.value.tag.trim()

    if (!chain || !address || !tag) {
      addressErrorMessage.value = t('monitorConfig.addressValidationRequired')
      addressSuccessMessage.value = ''
      return
    }

    creatingAddress.value = true
    addressErrorMessage.value = ''
    addressSuccessMessage.value = ''

    await executeApi({
      request: () =>
        createMonitorAddress({
          chain,
          address,
          tag,
          enabled: addressForm.value.enabled,
        }),
      fallbackMessage: t('monitorConfig.addressCreateFailed'),
      onSuccess: async (created) => {
        latestCreatedAddress.value = created
        addressForm.value.address = ''
        addressForm.value.tag = ''
        addressSuccessMessage.value = t('monitorConfig.addressCreateSuccess', { id: created.id })
        addressCache.clear()
        await fetchAddresses()
      },
      onError: (message) => {
        addressErrorMessage.value = message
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
        tokenCache.clear()
        await fetchTokens()
      },
      onError: (message) => {
        tokenErrorMessage.value = message
      },
      onFinally: () => {
        creatingToken.value = false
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
      },
      onFinally: () => {
        loadingChainDetail.value = false
      },
    })
  }

  async function submitChain() {
    const chain = chainForm.value.chain.trim()
    const network = chainForm.value.network.trim()
    const rpcUrl = chainForm.value.rpcUrl.trim()
    const confirmRequired = Number.parseInt(chainForm.value.confirmRequired, 10)

    if (!chain || !network || !rpcUrl || !Number.isFinite(confirmRequired) || confirmRequired < 0) {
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
          rpcUrl,
          confirmRequired,
          enabled: chainForm.value.enabled,
        }),
      fallbackMessage: t('monitorConfig.chainCreateFailed'),
      onSuccess: async (created) => {
        latestCreatedChain.value = created
        chainSuccessMessage.value = t('monitorConfig.chainCreateSuccess', { id: created.id })
        selectedChainKey.value = `${created.chain}::${created.network}`
        chainCache.clear()
        await fetchChains()
        await fetchChainDetail()
      },
      onError: (message) => {
        chainErrorMessage.value = message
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
      onError: (message) => {
        chainErrorMessage.value = message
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
      onError: (message) => {
        chainErrorMessage.value = message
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
      onError: (message) => {
        pricePullTargetErrorMessage.value = message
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
      onError: (message) => {
        priceProviderConfigErrorMessage.value = message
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
      onError: (message) => {
        priceProviderConfigErrorMessage.value = message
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

  onMounted(() => {
    void Promise.all([
      fetchAddresses(),
      fetchTokens(),
      fetchChains(),
      fetchPricePullTargets(),
      fetchPriceProviderConfigs(),
    ])
  })

  onBeforeUnmount(() => {
    cancelAddressRequest()
    cancelTokenRequest()
    cancelChainRequest()
    cancelPriceTargetRequest()
    cancelPriceProviderRequest()
    addressInFlight.clear()
    tokenInFlight.clear()
    chainInFlight.clear()
    priceTargetInFlight.clear()
    priceProviderInFlight.clear()
  })

  return {
    t,
    loadingAddresses,
    loadingTokens,
    loadingChains,
    loadingPricePullTargets,
    loadingPriceProviderConfigs,
    loadingChainDetail,
    chainActionKey,
    pricePullTargetActionKey,
    priceProviderConfigActionKey,
    creatingAddress,
    creatingToken,
    creatingChain,
    creatingPricePullTarget,
    creatingPriceProviderConfig,
    addressErrorMessage,
    addressSuccessMessage,
    tokenErrorMessage,
    tokenSuccessMessage,
    chainErrorMessage,
    chainSuccessMessage,
    pricePullTargetErrorMessage,
    pricePullTargetSuccessMessage,
    priceProviderConfigErrorMessage,
    priceProviderConfigSuccessMessage,
    addresses,
    tokens,
    chains,
    pricePullTargets,
    priceProviderConfigs,
    selectedChain,
    selectedChainKey,
    editingPricePullTargetId,
    editingPriceProviderConfigId,
    latestCreatedAddress,
    latestCreatedToken,
    latestCreatedChain,
    latestCreatedPricePullTarget,
    latestCreatedPriceProviderConfig,
    addressForm,
    tokenForm,
    chainForm,
    pricePullTargetForm,
    priceProviderConfigForm,
    addressFilters,
    tokenFilters,
    pricePullTargetFilters,
    priceProviderFilters,
    chainFilterDraft,
    chainFilterApplied,
    enabledOptions,
    enabledFilterOptions,
    selectedChainOptions,
    filteredChains,
    cancelRequestsForTabSwitch,
    fetchAddresses,
    fetchTokens,
    applyChainFilter,
    resetChainFilter,
    submitAddress,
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
  }
}



