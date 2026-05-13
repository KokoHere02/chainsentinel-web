import { computed, ref } from 'vue'

import {
  createChain,
  deleteChain,
  disableChain,
  enableChain,
  executeApi,
  getChainDetail,
  getChains,
} from '../api'
import {
  buildChainCreatePayload,
  createDefaultChainForm,
  createEmptyChainFilter,
  filterChains,
  setBoundedCache,
} from './monitorConfigHelpers'

import type { ChainConfig } from '../types'

type Translate = (key: string, params?: Record<string, unknown>) => string
type PushConfigToast = (message: string, tone?: 'success' | 'error' | 'info') => void

export function useMonitorChainConfig(options: {
  t: Translate
  pushConfigToast: PushConfigToast
}) {
  const { t, pushConfigToast } = options

  const loadingChains = ref(false)
  const loadingChainDetail = ref(false)
  const chainActionKey = ref('')
  const creatingChain = ref(false)
  const chainErrorMessage = ref('')
  const chainSuccessMessage = ref('')
  const chains = ref<ChainConfig[]>([])
  const selectedChain = ref<ChainConfig | null>(null)
  const selectedChainKey = ref('')
  const latestCreatedChain = ref<ChainConfig | null>(null)
  const chainForm = ref(createDefaultChainForm())
  const chainFilterDraft = ref(createEmptyChainFilter())
  const chainFilterApplied = ref(createEmptyChainFilter())
  const chainRequestController = ref<AbortController | null>(null)
  const chainCache = new Map<string, ChainConfig[]>()
  const chainInFlight = new Map<string, Promise<ChainConfig[]>>()

  const selectedChainOptions = computed(() =>
    chains.value.map((item) => ({
      label: `${item.chain} / ${item.network}`,
      value: `${item.chain}::${item.network}`,
    })),
  )
  const filteredChains = computed(() => filterChains(chains.value, chainFilterApplied.value))

  function cancelChainRequest() {
    chainRequestController.value?.abort()
    chainRequestController.value = null
  }

  function applyChainFilter() {
    chainFilterApplied.value = {
      keyword: chainFilterDraft.value.keyword.trim(),
      enabled: chainFilterDraft.value.enabled,
    }
  }

  function resetChainFilter() {
    chainFilterDraft.value = createEmptyChainFilter()
    chainFilterApplied.value = createEmptyChainFilter()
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
        setBoundedCache(chainCache, queryKey, data)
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
    const payload = buildChainCreatePayload(chainForm.value)

    if (!payload) {
      chainErrorMessage.value = t('monitorConfig.chainValidationRequired')
      chainSuccessMessage.value = ''
      return
    }

    creatingChain.value = true
    chainErrorMessage.value = ''
    chainSuccessMessage.value = ''

    await executeApi({
      request: () => createChain(payload),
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

  function onChainEnabledModelChange(value: string) {
    chainForm.value.enabled = value !== 'false'
  }

  function onSelectedChainModelChange(value: string) {
    selectedChainKey.value = value
    void fetchChainDetail()
  }

  function disposeChainConfig() {
    cancelChainRequest()
    chainInFlight.clear()
    chainCache.clear()
  }

  return {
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
  }
}
