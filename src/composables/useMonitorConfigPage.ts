import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createChain,
  createMonitorAddress,
  createMonitorToken,
  createPricePullTarget,
  deleteChain,
  deletePricePullTarget,
  disableChain,
  enableChain,
  executeApi,
  getChainDetail,
  getChains,
  getMonitorAddresses,
  getMonitorTokens,
  getPricePullTargets,
  searchMonitorAddresses,
  updatePricePullTarget,
} from '../api'

import type { ChainConfig, MonitorAddress, MonitorToken, PricePullTarget } from '../types'

export function useMonitorConfigPage() {
  const { t } = useI18n()

  const loadingAddresses = ref(false)
  const loadingTokens = ref(false)
  const loadingChains = ref(false)
  const loadingPricePullTargets = ref(false)
  const loadingChainDetail = ref(false)
  const chainActionKey = ref('')
  const pricePullTargetActionKey = ref('')

  const creatingAddress = ref(false)
  const creatingToken = ref(false)
  const creatingChain = ref(false)
  const creatingPricePullTarget = ref(false)

  const addressErrorMessage = ref('')
  const addressSuccessMessage = ref('')
  const tokenErrorMessage = ref('')
  const tokenSuccessMessage = ref('')
  const chainErrorMessage = ref('')
  const chainSuccessMessage = ref('')
  const pricePullTargetErrorMessage = ref('')
  const pricePullTargetSuccessMessage = ref('')

  const addresses = ref<MonitorAddress[]>([])
  const tokens = ref<MonitorToken[]>([])
  const chains = ref<ChainConfig[]>([])
  const selectedChain = ref<ChainConfig | null>(null)
  const pricePullTargets = ref<PricePullTarget[]>([])
  const selectedChainKey = ref('')
  const editingPricePullTargetId = ref<number | null>(null)

  const latestCreatedAddress = ref<MonitorAddress | null>(null)
  const latestCreatedToken = ref<MonitorToken | null>(null)
  const latestCreatedChain = ref<ChainConfig | null>(null)
  const latestCreatedPricePullTarget = ref<PricePullTarget | null>(null)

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

  async function fetchAddresses(useSearchEndpoint = false) {
    loadingAddresses.value = true
    addressErrorMessage.value = ''

    const q = addressFilters.value.q.trim() || undefined
    const chain = addressFilters.value.chain.trim() || undefined
    const enabled = addressFilters.value.enabled === '' ? undefined : addressFilters.value.enabled === 'true'
    const limit = Number.parseInt(addressFilters.value.limit, 10) || 50

    await executeApi({
      request: () =>
        useSearchEndpoint
          ? searchMonitorAddresses({
              q,
              chain,
              limit,
              enabledOnly: enabled === true ? true : undefined,
            })
          : getMonitorAddresses({
              q,
              chain,
              enabled,
              limit,
            }),
      fallbackMessage: t('monitorConfig.addressLoadFailed'),
      onSuccess: (data) => {
        addresses.value = data
      },
      onError: (message) => {
        addressErrorMessage.value = message
      },
      onFinally: () => {
        loadingAddresses.value = false
      },
    })
  }

  async function fetchTokens() {
    loadingTokens.value = true
    tokenErrorMessage.value = ''

    const q = tokenFilters.value.q.trim() || undefined
    const chain = tokenFilters.value.chain.trim() || undefined
    const enabled = tokenFilters.value.enabled === '' ? undefined : tokenFilters.value.enabled === 'true'
    const limit = Number.parseInt(tokenFilters.value.limit, 10) || 50

    await executeApi({
      request: () =>
        getMonitorTokens({
          q,
          chain,
          enabled,
          limit,
        }),
      fallbackMessage: t('monitorConfig.tokenLoadFailed'),
      onSuccess: (data) => {
        tokens.value = data
      },
      onError: (message) => {
        tokenErrorMessage.value = message
      },
      onFinally: () => {
        loadingTokens.value = false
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
    loadingChains.value = true
    chainErrorMessage.value = ''

    await executeApi({
      request: () => getChains(),
      fallbackMessage: t('monitorConfig.chainLoadFailed'),
      onSuccess: (data) => {
        chains.value = data

        if (data.length > 0 && !selectedChainKey.value) {
          selectedChainKey.value = `${data[0].chain}::${data[0].network}`
        }
      },
      onError: (message) => {
        chainErrorMessage.value = message
      },
      onFinally: () => {
        loadingChains.value = false
      },
    })
  }

  async function fetchPricePullTargets() {
    loadingPricePullTargets.value = true
    pricePullTargetErrorMessage.value = ''

    const q = pricePullTargetFilters.value.q.trim() || undefined
    const enabled =
      pricePullTargetFilters.value.enabled === ''
        ? undefined
        : pricePullTargetFilters.value.enabled === 'true'
    const providerConfigId = Number.parseInt(pricePullTargetFilters.value.chain, 10)
    const limit = Number.parseInt(pricePullTargetFilters.value.limit, 10) || 100

    await executeApi({
      request: () =>
        getPricePullTargets({
          q,
          enabled,
          providerConfigId: Number.isFinite(providerConfigId) ? providerConfigId : undefined,
          limit,
        }),
      fallbackMessage: t('monitorConfig.pricePullTargetLoadFailed'),
      onSuccess: (data) => {
        pricePullTargets.value = data
      },
      onError: (message) => {
        pricePullTargetErrorMessage.value = message
      },
      onFinally: () => {
        loadingPricePullTargets.value = false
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

  function onSelectedChainModelChange(value: string) {
    selectedChainKey.value = value
    void fetchChainDetail()
  }

  onMounted(() => {
    void Promise.all([fetchAddresses(), fetchTokens(), fetchChains(), fetchPricePullTargets()])
  })

  return {
    t,
    loadingAddresses,
    loadingTokens,
    loadingChains,
    loadingPricePullTargets,
    loadingChainDetail,
    chainActionKey,
    pricePullTargetActionKey,
    creatingAddress,
    creatingToken,
    creatingChain,
    creatingPricePullTarget,
    addressErrorMessage,
    addressSuccessMessage,
    tokenErrorMessage,
    tokenSuccessMessage,
    chainErrorMessage,
    chainSuccessMessage,
    pricePullTargetErrorMessage,
    pricePullTargetSuccessMessage,
    addresses,
    tokens,
    chains,
    pricePullTargets,
    selectedChain,
    selectedChainKey,
    editingPricePullTargetId,
    latestCreatedAddress,
    latestCreatedToken,
    latestCreatedChain,
    latestCreatedPricePullTarget,
    addressForm,
    tokenForm,
    chainForm,
    pricePullTargetForm,
    addressFilters,
    tokenFilters,
    pricePullTargetFilters,
    chainFilterDraft,
    chainFilterApplied,
    enabledOptions,
    enabledFilterOptions,
    selectedChainOptions,
    filteredChains,
    fetchAddresses,
    fetchTokens,
    applyChainFilter,
    resetChainFilter,
    submitAddress,
    submitToken,
    fetchChains,
    fetchPricePullTargets,
    fetchChainDetail,
    submitChain,
    submitPricePullTarget,
    startEditPricePullTarget,
    cancelEditPricePullTarget,
    toggleChainEnabled,
    removeChain,
    removePricePullTarget,
    onAddressEnabledModelChange,
    onTokenEnabledModelChange,
    onChainEnabledModelChange,
    onPricePullTargetEnabledModelChange,
    onSelectedChainModelChange,
  }
}

