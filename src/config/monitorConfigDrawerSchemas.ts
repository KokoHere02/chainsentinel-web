export type DrawerSchemaFieldConfig = {
  key: string
  type: 'text' | 'number' | 'boolean'
  placeholderKey: string
  min?: number
  step?: number
  span?: 1 | 2
}

export const addressDrawerSchemaConfig: DrawerSchemaFieldConfig[] = [
  { key: 'address', type: 'text', placeholderKey: 'monitorConfig.addressValue', span: 2 },
  { key: 'tag', type: 'text', placeholderKey: 'monitorConfig.addressTag', span: 2 },
  { key: 'enabled', type: 'boolean', placeholderKey: 'common.enabled' },
]

export const tokenDrawerSchemaConfig: DrawerSchemaFieldConfig[] = [
  { key: 'chain', type: 'text', placeholderKey: 'monitorConfig.tokenChain' },
  { key: 'symbol', type: 'text', placeholderKey: 'monitorConfig.tokenSymbol' },
  { key: 'tokenContract', type: 'text', placeholderKey: 'monitorConfig.tokenContract', span: 2 },
  { key: 'enabled', type: 'boolean', placeholderKey: 'common.enabled' },
]

export const pricePullTargetDrawerSchemaConfig: DrawerSchemaFieldConfig[] = [
  { key: 'assetId', type: 'number', min: 1, placeholderKey: 'monitorConfig.pricePullTargetAssetId' },
  {
    key: 'providerConfigId',
    type: 'number',
    min: 1,
    placeholderKey: 'monitorConfig.pricePullTargetProviderConfigId',
  },
  { key: 'instType', type: 'text', placeholderKey: 'monitorConfig.pricePullTargetInstType' },
  { key: 'instId', type: 'text', placeholderKey: 'monitorConfig.pricePullTargetInstId' },
  { key: 'quoteSymbol', type: 'text', placeholderKey: 'monitorConfig.pricePullTargetQuoteSymbol' },
  { key: 'pollIntervalMs', type: 'number', min: 1, placeholderKey: 'monitorConfig.pricePullTargetPollIntervalMs' },
  { key: 'priority', type: 'number', min: 0, placeholderKey: 'monitorConfig.pricePullTargetPriority' },
  { key: 'enabled', type: 'boolean', placeholderKey: 'common.enabled' },
]

export const chainDrawerSchemaConfig: DrawerSchemaFieldConfig[] = [
  { key: 'chain', type: 'text', placeholderKey: 'monitorConfig.chainName' },
  { key: 'network', type: 'text', placeholderKey: 'monitorConfig.chainNetwork' },
  { key: 'rpcHttpUrl', type: 'text', placeholderKey: 'monitorConfig.chainRpcHttpUrl', span: 2 },
  { key: 'rpcWsUrl', type: 'text', placeholderKey: 'monitorConfig.chainRpcWsUrl', span: 2 },
  { key: 'balanceProtocol', type: 'text', placeholderKey: 'monitorConfig.chainBalanceProtocol' },
  { key: 'confirmRequired', type: 'number', min: 1, placeholderKey: 'monitorConfig.chainConfirmRequired' },
  { key: 'enabled', type: 'boolean', placeholderKey: 'common.enabled' },
]

export const priceProviderDrawerSchemaConfig: DrawerSchemaFieldConfig[] = [
  { key: 'providerName', type: 'text', placeholderKey: 'monitorConfig.priceProviderName' },
  { key: 'baseUrl', type: 'text', placeholderKey: 'monitorConfig.priceProviderBaseUrl', span: 2 },
  { key: 'priority', type: 'number', min: 0, placeholderKey: 'monitorConfig.priceProviderPriority' },
  { key: 'timeoutMs', type: 'number', min: 1, placeholderKey: 'monitorConfig.priceProviderTimeoutMs' },
  { key: 'enabled', type: 'boolean', placeholderKey: 'common.enabled' },
]

export const addressScopeDrawerSchemaConfig: DrawerSchemaFieldConfig[] = [
  { key: 'monitorAddressId', type: 'number', min: 1, placeholderKey: 'monitorConfig.scopeMonitorAddressId' },
  { key: 'chain', type: 'text', placeholderKey: 'monitorConfig.scopeChain' },
  { key: 'network', type: 'text', placeholderKey: 'monitorConfig.scopeNetwork' },
  { key: 'enabled', type: 'boolean', placeholderKey: 'common.enabled' },
]

export const scopeTokenDrawerSchemaConfig: DrawerSchemaFieldConfig[] = [
  { key: 'monitorScopeId', type: 'number', min: 1, placeholderKey: 'monitorConfig.scopeTokenMonitorScopeId' },
  { key: 'tokenContract', type: 'text', placeholderKey: 'monitorConfig.scopeTokenContract', span: 2 },
  { key: 'symbol', type: 'text', placeholderKey: 'monitorConfig.scopeTokenSymbol' },
  { key: 'decimals', type: 'number', min: 0, placeholderKey: 'monitorConfig.scopeTokenDecimals' },
  { key: 'enabled', type: 'boolean', placeholderKey: 'common.enabled' },
]
