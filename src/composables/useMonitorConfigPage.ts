import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createMonitorToken,
  executeApi,
  getMonitorTokens,
} from '../api'
import { useAppStore } from '../stores/app'
import {
  createDefaultTokenForm,
  setBoundedCache,
  toCacheKey,
} from './monitorConfigHelpers'
import { useMonitorAddressConfig } from './useMonitorAddressConfig'
import { useMonitorChainConfig } from './useMonitorChainConfig'
import { useMonitorPriceConfig } from './useMonitorPriceConfig'

import type { MonitorToken } from '../types'

export function useMonitorConfigPage() {
  const { t } = useI18n()
  const appStore = useAppStore()

  const loadingTokens = ref(false)
  const creatingToken = ref(false)
  const tokenErrorMessage = ref('')
  const tokenSuccessMessage = ref('')
  const tokens = ref<MonitorToken[]>([])
  const latestCreatedToken = ref<MonitorToken | null>(null)
  const tokenForm = ref(createDefaultTokenForm())
  const tokenFilters = ref({
    q: '',
    chain: '',
    enabled: '',
    limit: '50',
  })
  const tokenRequestController = ref<AbortController | null>(null)
  const tokenCache = new Map<string, MonitorToken[]>()
  const tokenInFlight = new Map<string, Promise<MonitorToken[]>>()

  const enabledOptions = computed(() => [
    { label: t('common.enabled'), value: 'true' },
    { label: t('common.disabled'), value: 'false' },
  ])
  const enabledFilterOptions = computed(() => [
    { label: t('monitorConfig.allStatus'), value: '' },
    ...enabledOptions.value,
  ])

  function pushConfigToast(message: string, tone: 'success' | 'error' | 'info' = 'info') {
    if (!message.trim()) {
      return
    }

    appStore.pushToast(message, tone, 3200, t('toastSources.monitorConfig'))
  }

  const {
    loadingAddresses,
    loadingAddressHoldings,
    loadingAddressScopes,
    loadingScopeTokens,
    creatingAddress,
    creatingAddressScope,
    creatingScopeToken,
    addressErrorMessage,
    addressHoldingErrorMessage,
    addressSuccessMessage,
    addressScopeErrorMessage,
    addressScopeSuccessMessage,
    scopeTokenErrorMessage,
    scopeTokenSuccessMessage,
    addresses,
    addressScopes,
    scopeTokens,
    editingAddressId,
    editingAddressScopeId,
    editingScopeTokenId,
    latestCreatedAddress,
    latestCreatedAddressScope,
    latestCreatedScopeToken,
    addressForm,
    addressScopeForm,
    scopeTokenForm,
    batchAddressForm,
    addressFilters,
    addressScopeFilters,
    scopeTokenFilters,
    addressOptions,
    addressScopeOptions,
    addressDrawerOpen,
    addressScopeDrawerOpen,
    scopeTokenDrawerOpen,
    cancelAddressRequest,
    cancelAddressScopeRequest,
    cancelScopeTokenRequest,
    fetchAddresses,
    fetchAddressHoldings,
    formatAddressHoldingBalance,
    formatAddressHoldingUpdatedAt,
    formatTokenHoldingBalance,
    formatTokenHoldingUpdatedAt,
    fetchAddressScopes,
    fetchScopeTokens,
    submitAddress,
    submitBatchAddress,
    submitAddressScope,
    submitScopeToken,
    onAddressEnabledModelChange,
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
  } = useMonitorAddressConfig({ t, pushConfigToast })

  const {
    loadingChains,
    loadingChainDetail,
    chainActionKey,
    creatingChain,
    chainErrorMessage,
    chainSuccessMessage,
    chains,
    selectedChain,
    selectedChainKey,
    latestCreatedChain,
    chainForm,
    chainFilterDraft,
    chainFilterApplied,
    selectedChainOptions,
    filteredChains,
    cancelChainRequest,
    applyChainFilter,
    resetChainFilter,
    fetchChains,
    fetchChainDetail,
    submitChain,
    toggleChainEnabled,
    removeChain,
    onChainEnabledModelChange,
    onSelectedChainModelChange,
    disposeChainConfig,
  } = useMonitorChainConfig({ t, pushConfigToast })

  const {
    loadingPricePullTargets,
    loadingPriceProviderConfigs,
    pricePullTargetActionKey,
    priceProviderConfigActionKey,
    creatingPricePullTarget,
    creatingPriceProviderConfig,
    pricePullTargetErrorMessage,
    pricePullTargetSuccessMessage,
    priceProviderConfigErrorMessage,
    priceProviderConfigSuccessMessage,
    pricePullTargets,
    priceProviderConfigs,
    editingPricePullTargetId,
    editingPriceProviderConfigId,
    latestCreatedPricePullTarget,
    latestCreatedPriceProviderConfig,
    pricePullTargetForm,
    priceProviderConfigForm,
    pricePullTargetFilters,
    priceProviderFilters,
    cancelPriceTargetRequest,
    cancelPriceProviderRequest,
    fetchPricePullTargets,
    fetchPriceProviderConfigs,
    submitPricePullTarget,
    submitPriceProviderConfig,
    startEditPricePullTarget,
    cancelEditPricePullTarget,
    startEditPriceProviderConfig,
    cancelEditPriceProviderConfig,
    removePricePullTarget,
    togglePriceProviderConfigEnabled,
    removePriceProviderConfig,
    onPricePullTargetEnabledModelChange,
    onPriceProviderConfigEnabledModelChange,
    disposePriceConfig,
  } = useMonitorPriceConfig({ t, pushConfigToast })

  function cancelTokenRequest() {
    tokenRequestController.value?.abort()
    tokenRequestController.value = null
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
        setBoundedCache(tokenCache, queryKey, data)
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

  function onTokenEnabledModelChange(value: string) {
    tokenForm.value.enabled = value !== 'false'
  }

  onMounted(() => {
    void Promise.all([
      fetchChains(),
      fetchPricePullTargets(),
      fetchPriceProviderConfigs(),
    ])
  })

  onBeforeUnmount(() => {
    cancelTokenRequest()
    tokenInFlight.clear()
    tokenCache.clear()
    disposeChainConfig()
    disposePriceConfig()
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
