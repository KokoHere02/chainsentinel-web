import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createChain,
  createMonitorAddress,
  createMonitorToken,
  deleteChain,
  disableChain,
  enableChain,
  getApiErrorMessage,
  getChainDetail,
  getChains,
  getMonitorAddresses,
  getMonitorTokens,
  searchMonitorAddresses,
} from '../api'

import type { ChainConfig, MonitorAddress, MonitorToken } from '../types'

export function useMonitorConfigPage() {
  const { t } = useI18n()

  const loadingAddresses = ref(false)
  const loadingTokens = ref(false)
  const loadingChains = ref(false)
  const loadingChainDetail = ref(false)
  const chainActionKey = ref('')

  const creatingAddress = ref(false)
  const creatingToken = ref(false)
  const creatingChain = ref(false)

  const addressErrorMessage = ref('')
  const addressSuccessMessage = ref('')
  const tokenErrorMessage = ref('')
  const tokenSuccessMessage = ref('')
  const chainErrorMessage = ref('')
  const chainSuccessMessage = ref('')

  const addresses = ref<MonitorAddress[]>([])
  const tokens = ref<MonitorToken[]>([])
  const chains = ref<ChainConfig[]>([])
  const selectedChain = ref<ChainConfig | null>(null)
  const selectedChainKey = ref('')

  const latestCreatedAddress = ref<MonitorAddress | null>(null)
  const latestCreatedToken = ref<MonitorToken | null>(null)
  const latestCreatedChain = ref<ChainConfig | null>(null)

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

  async function fetchAddresses(useSearchEndpoint = false) {
    loadingAddresses.value = true
    addressErrorMessage.value = ''

    try {
      const q = addressFilters.value.q.trim() || undefined
      const chain = addressFilters.value.chain.trim() || undefined
      const enabled = addressFilters.value.enabled === '' ? undefined : addressFilters.value.enabled === 'true'
      const limit = Number.parseInt(addressFilters.value.limit, 10) || 50

      addresses.value = useSearchEndpoint
        ? await searchMonitorAddresses({
            q,
            chain,
            limit,
            enabledOnly: enabled === true ? true : undefined,
          })
        : await getMonitorAddresses({
            q,
            chain,
            enabled,
            limit,
          })
    } catch (error) {
      addressErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.addressLoadFailed'))
    } finally {
      loadingAddresses.value = false
    }
  }

  async function fetchTokens() {
    loadingTokens.value = true
    tokenErrorMessage.value = ''

    try {
      const q = tokenFilters.value.q.trim() || undefined
      const chain = tokenFilters.value.chain.trim() || undefined
      const enabled = tokenFilters.value.enabled === '' ? undefined : tokenFilters.value.enabled === 'true'
      const limit = Number.parseInt(tokenFilters.value.limit, 10) || 50

      tokens.value = await getMonitorTokens({
        q,
        chain,
        enabled,
        limit,
      })
    } catch (error) {
      tokenErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.tokenLoadFailed'))
    } finally {
      loadingTokens.value = false
    }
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
      addressSuccessMessage.value = t('monitorConfig.addressCreateSuccess', { id: created.id })
      await fetchAddresses()
    } catch (error) {
      addressErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.addressCreateFailed'))
    } finally {
      creatingAddress.value = false
    }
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
      tokenSuccessMessage.value = t('monitorConfig.tokenCreateSuccess', { id: created.id })
      await fetchTokens()
    } catch (error) {
      tokenErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.tokenCreateFailed'))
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
        selectedChainKey.value = `${data[0].chain}::${data[0].network}`
      }
    } catch (error) {
      chainErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.chainLoadFailed'))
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
      chainErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.chainDetailLoadFailed'))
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
      chainErrorMessage.value = t('monitorConfig.chainValidationRequired')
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
      chainSuccessMessage.value = t('monitorConfig.chainCreateSuccess', { id: created.id })
      selectedChainKey.value = `${created.chain}::${created.network}`
      await fetchChains()
      await fetchChainDetail()
    } catch (error) {
      chainErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.chainCreateFailed'))
    } finally {
      creatingChain.value = false
    }
  }

  async function toggleChainEnabled(item: ChainConfig) {
    chainActionKey.value = `${item.chain}::${item.network}`
    chainErrorMessage.value = ''

    try {
      if (item.enabled) {
        await disableChain(item.chain, item.network)
      } else {
        await enableChain(item.chain, item.network)
      }

      await fetchChains()
      if (selectedChainKey.value === `${item.chain}::${item.network}`) {
        await fetchChainDetail()
      }
    } catch (error) {
      chainErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.chainToggleFailed'))
    } finally {
      chainActionKey.value = ''
    }
  }

  async function removeChain(item: ChainConfig) {
    if (!window.confirm(t('monitorConfig.chainDeleteConfirm'))) {
      return
    }

    chainActionKey.value = `${item.chain}::${item.network}`
    chainErrorMessage.value = ''

    try {
      await deleteChain(item.chain, item.network)
      if (selectedChainKey.value === `${item.chain}::${item.network}`) {
        selectedChainKey.value = ''
        selectedChain.value = null
      }
      await fetchChains()
    } catch (error) {
      chainErrorMessage.value = getApiErrorMessage(error, t('monitorConfig.chainDeleteFailed'))
    } finally {
      chainActionKey.value = ''
    }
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

  onMounted(() => {
    void Promise.all([fetchAddresses(), fetchTokens(), fetchChains()])
  })

  return {
    t,
    loadingAddresses,
    loadingTokens,
    loadingChains,
    loadingChainDetail,
    chainActionKey,
    creatingAddress,
    creatingToken,
    creatingChain,
    addressErrorMessage,
    addressSuccessMessage,
    tokenErrorMessage,
    tokenSuccessMessage,
    chainErrorMessage,
    chainSuccessMessage,
    addresses,
    tokens,
    chains,
    selectedChain,
    selectedChainKey,
    latestCreatedAddress,
    latestCreatedToken,
    latestCreatedChain,
    addressForm,
    tokenForm,
    chainForm,
    addressFilters,
    tokenFilters,
    enabledOptions,
    enabledFilterOptions,
    selectedChainOptions,
    fetchAddresses,
    fetchTokens,
    submitAddress,
    submitToken,
    fetchChains,
    fetchChainDetail,
    submitChain,
    toggleChainEnabled,
    removeChain,
    onAddressEnabledModelChange,
    onTokenEnabledModelChange,
    onChainEnabledModelChange,
    onSelectedChainModelChange,
  }
}

