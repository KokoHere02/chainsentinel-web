import { ref } from 'vue'

import {
  createPricePullTarget,
  createPriceProviderConfig,
  deletePricePullTarget,
  deletePriceProviderConfig,
  disablePriceProviderConfig,
  enablePriceProviderConfig,
  executeApi,
  getPricePullTargets,
  getPriceProviderConfigs,
  updatePricePullTarget,
  updatePriceProviderConfig,
} from '../api'
import {
  buildPriceProviderConfigPayload,
  buildPricePullTargetPayload,
  createDefaultPriceProviderConfigForm,
  createDefaultPricePullTargetForm,
  setBoundedCache,
  toCacheKey,
} from './monitorConfigHelpers'

import type { PriceProviderConfig, PricePullTarget } from '../types'

type Translate = (key: string, params?: Record<string, unknown>) => string
type PushConfigToast = (message: string, tone?: 'success' | 'error' | 'info') => void

export function useMonitorPriceConfig(options: {
  t: Translate
  pushConfigToast: PushConfigToast
}) {
  const { t, pushConfigToast } = options

  const loadingPricePullTargets = ref(false)
  const loadingPriceProviderConfigs = ref(false)
  const pricePullTargetActionKey = ref('')
  const priceProviderConfigActionKey = ref('')
  const creatingPricePullTarget = ref(false)
  const creatingPriceProviderConfig = ref(false)
  const pricePullTargetErrorMessage = ref('')
  const pricePullTargetSuccessMessage = ref('')
  const priceProviderConfigErrorMessage = ref('')
  const priceProviderConfigSuccessMessage = ref('')
  const pricePullTargets = ref<PricePullTarget[]>([])
  const priceProviderConfigs = ref<PriceProviderConfig[]>([])
  const editingPricePullTargetId = ref<number | null>(null)
  const editingPriceProviderConfigId = ref<number | null>(null)
  const latestCreatedPricePullTarget = ref<PricePullTarget | null>(null)
  const latestCreatedPriceProviderConfig = ref<PriceProviderConfig | null>(null)
  const pricePullTargetForm = ref(createDefaultPricePullTargetForm())
  const priceProviderConfigForm = ref(createDefaultPriceProviderConfigForm())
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

  const priceTargetRequestController = ref<AbortController | null>(null)
  const priceProviderRequestController = ref<AbortController | null>(null)
  const priceTargetCache = new Map<string, PricePullTarget[]>()
  const priceProviderCache = new Map<string, PriceProviderConfig[]>()
  const priceTargetInFlight = new Map<string, Promise<PricePullTarget[]>>()
  const priceProviderInFlight = new Map<string, Promise<PriceProviderConfig[]>>()

  function cancelPriceTargetRequest() {
    priceTargetRequestController.value?.abort()
    priceTargetRequestController.value = null
  }

  function cancelPriceProviderRequest() {
    priceProviderRequestController.value?.abort()
    priceProviderRequestController.value = null
  }

  function resetPricePullTargetForm() {
    pricePullTargetForm.value = createDefaultPricePullTargetForm()
  }

  function resetPriceProviderConfigForm() {
    priceProviderConfigForm.value = createDefaultPriceProviderConfigForm()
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
        setBoundedCache(priceTargetCache, queryKey, data)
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
        setBoundedCache(priceProviderCache, queryKey, data)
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

  async function submitPricePullTarget() {
    const payload = buildPricePullTargetPayload(pricePullTargetForm.value)

    if (!payload) {
      pricePullTargetErrorMessage.value = t('monitorConfig.pricePullTargetValidationRequired')
      pricePullTargetSuccessMessage.value = ''
      return
    }

    creatingPricePullTarget.value = true
    pricePullTargetErrorMessage.value = ''
    pricePullTargetSuccessMessage.value = ''
    await executeApi({
      request: async () => {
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
    const payload = buildPriceProviderConfigPayload(priceProviderConfigForm.value)

    if (!payload) {
      priceProviderConfigErrorMessage.value = t('monitorConfig.priceProviderValidationRequired')
      priceProviderConfigSuccessMessage.value = ''
      return
    }

    creatingPriceProviderConfig.value = true
    priceProviderConfigErrorMessage.value = ''
    priceProviderConfigSuccessMessage.value = ''

    await executeApi({
      request: async () => {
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

  function onPricePullTargetEnabledModelChange(value: string) {
    pricePullTargetForm.value.enabled = value !== 'false'
  }

  function onPriceProviderConfigEnabledModelChange(value: string) {
    priceProviderConfigForm.value.enabled = value !== 'false'
  }

  function disposePriceConfig() {
    cancelPriceTargetRequest()
    cancelPriceProviderRequest()
    priceTargetInFlight.clear()
    priceProviderInFlight.clear()
    priceTargetCache.clear()
    priceProviderCache.clear()
  }

  return {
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
  }
}
