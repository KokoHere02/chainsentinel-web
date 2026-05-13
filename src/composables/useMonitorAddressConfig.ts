import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createAddressScope,
  createMonitorAddress,
  createScopeToken,
  deleteAddressScope,
  deleteMonitorAddress,
  deleteScopeToken,
  executeApi,
  getHoldings,
  getMonitorTree,
  updateAddressScope,
  updateMonitorAddress,
  updateScopeToken,
} from '../api'
import {
  HOLDINGS_API_LIMIT,
  HOLDINGS_POLL_INTERVAL_MS,
  MONITOR_TREE_LIMIT,
  buildMonitorTreeRows,
  createDefaultAddressForm,
  createDefaultAddressScopeForm,
  createDefaultScopeTokenForm,
  filterMonitorAddresses,
  formatRawBalance,
  isNativeTokenContract,
  safeTimestamp,
  setBoundedCache,
  toCacheKey,
  toHoldingKey,
  toHoldingTokenKey,
} from './monitorConfigHelpers'

import type {
  AddressScope,
  HoldingSnapshot,
  MonitorAddress,
  MonitorTreeAddressNode,
  ScopeToken,
} from '../types'
import { formatDateTime } from '../utils/formatters'

type Translate = (key: string, params?: Record<string, unknown>) => string
type PushConfigToast = (message: string, tone?: 'success' | 'error' | 'info') => void

function createDefaultBatchAddressForm() {
  return {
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
  }
}

export function useMonitorAddressConfig(options: {
  t: Translate
  pushConfigToast: PushConfigToast
}) {
  const { t, pushConfigToast } = options
  const { locale } = useI18n()

  const loadingAddresses = ref(false)
  const loadingAddressHoldings = ref(false)
  const loadingAddressScopes = ref(false)
  const loadingScopeTokens = ref(false)
  const creatingAddress = ref(false)
  const creatingAddressScope = ref(false)
  const creatingScopeToken = ref(false)
  const addressErrorMessage = ref('')
  const addressHoldingErrorMessage = ref('')
  const addressSuccessMessage = ref('')
  const addressScopeErrorMessage = ref('')
  const addressScopeSuccessMessage = ref('')
  const scopeTokenErrorMessage = ref('')
  const scopeTokenSuccessMessage = ref('')
  const addresses = ref<MonitorAddress[]>([])
  const addressScopes = ref<AddressScope[]>([])
  const scopeTokens = ref<ScopeToken[]>([])
  const holdingsByAddressKey = ref<Record<string, HoldingSnapshot>>({})
  const holdingsByAddressTokenKey = ref<Record<string, HoldingSnapshot>>({})
  const editingAddressId = ref<number | null>(null)
  const editingAddressScopeId = ref<number | null>(null)
  const editingScopeTokenId = ref<number | null>(null)
  const addressDrawerOpen = ref(false)
  const addressScopeDrawerOpen = ref(false)
  const scopeTokenDrawerOpen = ref(false)
  const latestCreatedAddress = ref<MonitorAddress | null>(null)
  const latestCreatedAddressScope = ref<AddressScope | null>(null)
  const latestCreatedScopeToken = ref<ScopeToken | null>(null)
  const addressForm = ref(createDefaultAddressForm())
  const addressScopeForm = ref(createDefaultAddressScopeForm())
  const scopeTokenForm = ref(createDefaultScopeTokenForm())
  const batchAddressForm = ref(createDefaultBatchAddressForm())
  const addressFilters = ref({
    q: '',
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

  const addressRequestController = ref<AbortController | null>(null)
  const holdingsRequestController = ref<AbortController | null>(null)
  const holdingsPollTimer = ref<ReturnType<typeof window.setInterval> | null>(null)
  const addressScopeRequestController = ref<AbortController | null>(null)
  const scopeTokenRequestController = ref<AbortController | null>(null)
  const monitorTreeCache = new Map<string, MonitorTreeAddressNode[]>()
  const monitorTreeInFlight = new Map<string, Promise<MonitorTreeAddressNode[]>>()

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

  function applyAddressFilters(data: MonitorAddress[]) {
    return filterMonitorAddresses(data, addressFilters.value)
  }

  function applyMonitorTreeRows(rows: MonitorTreeAddressNode[]) {
    const flattenedRows = buildMonitorTreeRows(rows)
    addresses.value = applyAddressFilters(flattenedRows.addresses)
    addressScopes.value = flattenedRows.addressScopes
    scopeTokens.value = flattenedRows.scopeTokens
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
        setBoundedCache(monitorTreeCache, queryKey, rows)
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
        const createdAddress = await createMonitorAddress({
          address,
          tag,
          enabled: batchAddressForm.value.enabled,
        })
        latestCreatedAddress.value = createdAddress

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
        batchAddressForm.value = createDefaultBatchAddressForm()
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

  function onAddressEnabledModelChange(value: string) {
    addressForm.value.enabled = value !== 'false'
  }

  function closeTreeConfigDrawers() {
    addressDrawerOpen.value = false
    addressScopeDrawerOpen.value = false
    scopeTokenDrawerOpen.value = false
  }

  function openAddressCreateDrawer() {
    closeTreeConfigDrawers()
    editingAddressId.value = null
    addressForm.value = createDefaultAddressForm()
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
    addressScopeForm.value = createDefaultAddressScopeForm(addressScopeForm.value.monitorAddressId)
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
    scopeTokenForm.value = createDefaultScopeTokenForm(scopeTokenForm.value.monitorScopeId)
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

  function disposeAddressConfig() {
    cancelAddressRequest()
    cancelHoldingsRequest()
    cancelAddressScopeRequest()
    cancelScopeTokenRequest()
    monitorTreeInFlight.clear()
    monitorTreeCache.clear()
    if (holdingsPollTimer.value) {
      window.clearInterval(holdingsPollTimer.value)
      holdingsPollTimer.value = null
    }
  }

  onMounted(() => {
    void Promise.all([
      fetchAddresses(),
      fetchAddressScopes(),
      fetchScopeTokens(),
    ])
    holdingsPollTimer.value = window.setInterval(() => {
      void fetchAddressHoldings({ silent: true })
    }, HOLDINGS_POLL_INTERVAL_MS)
  })

  onBeforeUnmount(() => {
    disposeAddressConfig()
  })

  return {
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
    cancelHoldingsRequest,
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
    disposeAddressConfig,
  }
}
