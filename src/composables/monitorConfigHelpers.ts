import type {
  AddressScope,
  ChainConfig,
  ChainConfigCreatePayload,
  MonitorAddress,
  MonitorTreeAddressNode,
  PriceProviderConfigRequest,
  PricePullTargetRequest,
  ScopeToken,
} from '../types'

export const HOLDINGS_POLL_INTERVAL_MS = 45_000
export const HOLDINGS_API_LIMIT = 200
export const MONITOR_TREE_LIMIT = 200
export const MONITOR_CONFIG_CACHE_LIMIT = 40

export type AddressFilters = {
  q: string
  enabled: string
  limit: string
}

export type ChainFilterState = {
  keyword: string
  enabled: string
}

export function createDefaultAddressForm() {
  return {
    address: '',
    tag: '',
    enabled: true,
  }
}

export function createDefaultAddressScopeForm(monitorAddressId = '') {
  return {
    monitorAddressId,
    chain: 'ETH',
    network: 'mainnet',
    enabled: true,
  }
}

export function createDefaultScopeTokenForm(monitorScopeId = '') {
  return {
    monitorScopeId,
    tokenContract: 'NATIVE',
    symbol: 'ETH',
    decimals: '18',
    enabled: true,
  }
}

export function createDefaultTokenForm() {
  return {
    chain: 'ETH',
    tokenContract: '',
    symbol: '',
    enabled: true,
  }
}

export function createDefaultChainForm() {
  return {
    chain: 'ETH',
    network: 'sepolia',
    rpcHttpUrl: '',
    rpcWsUrl: '',
    balanceProtocol: 'HTTP',
    confirmRequired: '12',
    enabled: true,
  }
}

export function createDefaultPricePullTargetForm() {
  return {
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

export function createDefaultPriceProviderConfigForm() {
  return {
    providerName: 'okx',
    baseUrl: '',
    enabled: true,
    priority: '1',
    timeoutMs: '1500',
  }
}

export function createEmptyChainFilter(): ChainFilterState {
  return {
    keyword: '',
    enabled: '',
  }
}

export function toCacheKey(value: unknown) {
  return JSON.stringify(value)
}

export function setBoundedCache<T>(
  cache: Map<string, T>,
  key: string,
  value: T,
  limit = MONITOR_CONFIG_CACHE_LIMIT,
) {
  cache.set(key, value)
  if (cache.size > limit) {
    const firstKey = cache.keys().next().value
    if (firstKey) {
      cache.delete(firstKey)
    }
  }
}

export function filterChains(data: ChainConfig[], filters: ChainFilterState) {
  const keyword = filters.keyword.toLowerCase()
  const enabled = filters.enabled === '' ? null : filters.enabled === 'true'

  return data.filter((item) => {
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
}

export function buildChainCreatePayload(form: ReturnType<typeof createDefaultChainForm>) {
  const chain = form.chain.trim()
  const network = form.network.trim()
  const rpcHttpUrl = form.rpcHttpUrl.trim()
  const rpcWsUrl = form.rpcWsUrl.trim()
  const balanceProtocol = form.balanceProtocol.trim().toUpperCase()
  const confirmRequired = Number.parseInt(form.confirmRequired, 10)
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
    return null
  }

  return {
    chain,
    network,
    rpcHttpUrl,
    rpcWsUrl: rpcWsUrl || undefined,
    balanceProtocol: balanceProtocol as 'HTTP' | 'WS',
    confirmRequired,
    enabled: form.enabled,
    rpcUrl: rpcHttpUrl,
  } satisfies ChainConfigCreatePayload
}

export function buildPricePullTargetPayload(form: ReturnType<typeof createDefaultPricePullTargetForm>) {
  const assetId = Number.parseInt(form.assetId, 10)
  const providerConfigId = Number.parseInt(form.providerConfigId, 10)
  const instType = form.instType.trim()
  const instId = form.instId.trim()
  const quoteSymbol = form.quoteSymbol.trim()
  const pollIntervalMs = Number.parseInt(form.pollIntervalMs, 10)
  const priority = Number.parseInt(form.priority, 10)

  if (
    !Number.isFinite(assetId) ||
    assetId < 1 ||
    !Number.isFinite(providerConfigId) ||
    providerConfigId < 1 ||
    !instType ||
    !instId ||
    !quoteSymbol
  ) {
    return null
  }

  return {
    assetId,
    providerConfigId,
    instType,
    instId,
    quoteSymbol,
    enabled: form.enabled,
    pollIntervalMs: Number.isFinite(pollIntervalMs) && pollIntervalMs > 0 ? pollIntervalMs : undefined,
    priority: Number.isFinite(priority) && priority >= 0 ? priority : undefined,
  } satisfies PricePullTargetRequest
}

export function buildPriceProviderConfigPayload(
  form: ReturnType<typeof createDefaultPriceProviderConfigForm>,
) {
  const providerName = form.providerName.trim()
  const baseUrl = form.baseUrl.trim()
  const priority = Number.parseInt(form.priority, 10)
  const timeoutMs = Number.parseInt(form.timeoutMs, 10)

  if (!providerName || !baseUrl) {
    return null
  }

  return {
    providerName,
    baseUrl,
    enabled: form.enabled,
    priority: Number.isFinite(priority) && priority >= 0 ? priority : undefined,
    timeoutMs: Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : undefined,
  } satisfies PriceProviderConfigRequest
}

export function toHoldingKey(chain: string, address: string) {
  return `${chain.trim().toUpperCase()}::${address.trim().toLowerCase()}`
}

export function toHoldingTokenKey(chain: string, address: string, tokenContract: string) {
  return `${toHoldingKey(chain, address)}::${tokenContract.trim().toUpperCase()}`
}

export function isNativeTokenContract(tokenContract: string) {
  const normalized = tokenContract.trim().toUpperCase()
  return (
    normalized === 'NATIVE' ||
    normalized === 'NATIVE_TOKEN' ||
    normalized === 'NATIVE_COIN' ||
    normalized === 'NATIVECOIN'
  )
}

export function normalizeAddress(value: string) {
  return value.trim().toLowerCase()
}

export function filterMonitorAddresses(data: MonitorAddress[], filters: AddressFilters) {
  const q = filters.q.trim().toLowerCase()
  const enabled = filters.enabled === '' ? null : filters.enabled === 'true'
  const limit = Math.max(1, Number.parseInt(filters.limit, 10) || 50)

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

export function buildMonitorTreeRows(rows: MonitorTreeAddressNode[]) {
  const addresses: MonitorAddress[] = []
  const addressScopes: AddressScope[] = []
  const scopeTokens: ScopeToken[] = []

  for (const addressNode of rows) {
    const firstScopeChain = addressNode.scopes[0]?.chain || 'GLOBAL'
    addresses.push({
      id: addressNode.id,
      chain: firstScopeChain,
      address: normalizeAddress(addressNode.address),
      tag: addressNode.tag || '',
      enabled: Boolean(addressNode.enabled),
    })

    for (const scope of addressNode.scopes || []) {
      addressScopes.push({
        id: scope.id,
        monitorAddressId: addressNode.id,
        chain: scope.chain,
        network: scope.network,
        enabled: Boolean(scope.enabled),
      })

      for (const token of scope.tokens || []) {
        scopeTokens.push({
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

  return {
    addresses,
    addressScopes,
    scopeTokens,
  }
}

export function safeTimestamp(value: string) {
  const ts = new Date(value).getTime()
  return Number.isFinite(ts) ? ts : 0
}

export function formatRawBalance(balanceRaw: string, decimals: number) {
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
