export type I18nTableLayout = {
  columnsClass: string
  rowClass: string
  headerKeys: string[]
}

export type EventsColumnRenderType =
  | 'status'
  | 'chainNetwork'
  | 'address'
  | 'tokenType'
  | 'amount'
  | 'confirmations'
  | 'hash'
  | 'dateTime'

export type EventsColumnConfig = {
  key: string
  headerKey: string
  renderType: EventsColumnRenderType
  alignClass?: string
  copyLabelKey?: string
}

export type MonitorConfigColumnConfig = {
  key: string
  headerKey: string
  alignClass?: string
}

export const eventsTableLayout: I18nTableLayout = {
  columnsClass:
    'grid min-w-[1360px] grid-cols-[110px_150px_minmax(180px,1fr)_minmax(180px,1fr)_130px_minmax(180px,1fr)_110px_220px_230px] gap-4',
  rowClass:
    'grid min-w-[1360px] grid-cols-[110px_150px_minmax(180px,1fr)_minmax(180px,1fr)_130px_minmax(180px,1fr)_110px_220px_230px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0 transition-colors duration-200 hover:bg-surface-muted/70',
  headerKeys: [
    'events.status',
    'events.chainNetwork',
    'events.fromAddress',
    'events.toAddress',
    'events.tokenType',
    'events.amount',
    'events.confirmations',
    'events.txHash',
    'events.occurredAt',
  ],
}

export const eventsTableColumns: EventsColumnConfig[] = [
  { key: 'status', headerKey: 'events.status', renderType: 'status' },
  { key: 'chainNetwork', headerKey: 'events.chainNetwork', renderType: 'chainNetwork' },
  { key: 'fromAddress', headerKey: 'events.fromAddress', renderType: 'address', copyLabelKey: 'events.fromAddress' },
  { key: 'toAddress', headerKey: 'events.toAddress', renderType: 'address', copyLabelKey: 'events.toAddress' },
  { key: 'tokenType', headerKey: 'events.tokenType', renderType: 'tokenType' },
  { key: 'amount', headerKey: 'events.amount', renderType: 'amount', alignClass: 'text-right', copyLabelKey: 'events.amount' },
  { key: 'confirmations', headerKey: 'events.confirmations', renderType: 'confirmations', alignClass: 'text-right' },
  { key: 'txHash', headerKey: 'events.txHash', renderType: 'hash', copyLabelKey: 'events.txHash' },
  { key: 'occurredAt', headerKey: 'events.occurredAt', renderType: 'dateTime', alignClass: 'text-right' },
]

export const monitorConfigAddressTableLayout: I18nTableLayout = {
  columnsClass: 'grid min-w-[980px] grid-cols-[90px_minmax(250px,1fr)_130px_150px_190px_90px] gap-4',
  rowClass:
    'grid min-w-[980px] grid-cols-[90px_minmax(250px,1fr)_130px_150px_190px_90px] items-center gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0',
  headerKeys: [
    'monitorConfig.chainName',
    'monitorConfig.addressValue',
    'monitorConfig.addressTag',
    'monitorConfig.addressBalance',
    'monitorConfig.addressBalanceUpdatedAt',
    'monitorConfig.chainEnabled',
  ],
}

export const monitorConfigAddressColumns: MonitorConfigColumnConfig[] = [
  { key: 'chain', headerKey: 'monitorConfig.chainName' },
  { key: 'address', headerKey: 'monitorConfig.addressValue' },
  { key: 'tag', headerKey: 'monitorConfig.addressTag' },
  { key: 'balance', headerKey: 'monitorConfig.addressBalance', alignClass: 'text-right' },
  { key: 'balanceUpdatedAt', headerKey: 'monitorConfig.addressBalanceUpdatedAt' },
  { key: 'enabled', headerKey: 'monitorConfig.chainEnabled' },
]

export const monitorConfigTokenTableLayout: I18nTableLayout = {
  columnsClass: 'grid min-w-[620px] grid-cols-[100px_minmax(260px,1fr)_120px_100px]',
  rowClass:
    'grid min-w-[620px] grid-cols-[100px_minmax(260px,1fr)_120px_100px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0',
  headerKeys: [
    'monitorConfig.chainName',
    'monitorConfig.tokenContract',
    'monitorConfig.tokenSymbol',
    'monitorConfig.chainEnabled',
  ],
}

export const monitorConfigTokenColumns: MonitorConfigColumnConfig[] = [
  { key: 'chain', headerKey: 'monitorConfig.chainName' },
  { key: 'tokenContract', headerKey: 'monitorConfig.tokenContract' },
  { key: 'symbol', headerKey: 'monitorConfig.tokenSymbol' },
  { key: 'enabled', headerKey: 'monitorConfig.chainEnabled' },
]

export const monitorConfigAddressScopeTableLayout: I18nTableLayout = {
  columnsClass: 'grid min-w-[760px] grid-cols-[140px_120px_140px_100px] gap-4',
  rowClass:
    'grid min-w-[760px] grid-cols-[140px_120px_140px_100px] items-center gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0',
  headerKeys: [
    'monitorConfig.scopeMonitorAddressId',
    'monitorConfig.scopeChain',
    'monitorConfig.scopeNetwork',
    'monitorConfig.chainEnabled',
  ],
}

export const monitorConfigAddressScopeColumns: MonitorConfigColumnConfig[] = [
  { key: 'monitorAddressId', headerKey: 'monitorConfig.scopeMonitorAddressId', alignClass: 'text-right' },
  { key: 'chain', headerKey: 'monitorConfig.scopeChain' },
  { key: 'network', headerKey: 'monitorConfig.scopeNetwork' },
  { key: 'enabled', headerKey: 'monitorConfig.chainEnabled' },
]

export const monitorConfigScopeTokenTableLayout: I18nTableLayout = {
  columnsClass: 'grid min-w-[900px] grid-cols-[140px_minmax(300px,1fr)_120px_120px_100px] gap-4',
  rowClass:
    'grid min-w-[900px] grid-cols-[140px_minmax(300px,1fr)_120px_120px_100px] items-center gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0',
  headerKeys: [
    'monitorConfig.scopeTokenMonitorScopeId',
    'monitorConfig.scopeTokenContract',
    'monitorConfig.scopeTokenSymbol',
    'monitorConfig.scopeTokenDecimals',
    'monitorConfig.chainEnabled',
  ],
}

export const monitorConfigScopeTokenColumns: MonitorConfigColumnConfig[] = [
  { key: 'monitorScopeId', headerKey: 'monitorConfig.scopeTokenMonitorScopeId', alignClass: 'text-right' },
  { key: 'tokenContract', headerKey: 'monitorConfig.scopeTokenContract' },
  { key: 'symbol', headerKey: 'monitorConfig.scopeTokenSymbol' },
  { key: 'decimals', headerKey: 'monitorConfig.scopeTokenDecimals', alignClass: 'text-right' },
  { key: 'enabled', headerKey: 'monitorConfig.chainEnabled' },
]

export const monitorConfigPricePullTargetTableLayout: I18nTableLayout = {
  columnsClass: 'grid min-w-[980px] grid-cols-[80px_110px_140px_120px_160px_110px_90px_190px]',
  rowClass:
    'grid min-w-[980px] grid-cols-[80px_110px_140px_120px_160px_110px_90px_190px] items-center gap-4 border-b border-border/60 px-5 py-4 text-sm transition-colors hover:bg-surface-muted/40 last:border-b-0',
  headerKeys: [
    'common.id',
    'monitorConfig.pricePullTargetAssetId',
    'monitorConfig.pricePullTargetProviderConfigId',
    'monitorConfig.pricePullTargetInstType',
    'monitorConfig.pricePullTargetInstId',
    'monitorConfig.pricePullTargetQuoteSymbol',
    'monitorConfig.chainEnabled',
    'alerts.action',
  ],
}

export const monitorConfigPricePullTargetColumns: MonitorConfigColumnConfig[] = [
  { key: 'id', headerKey: 'common.id', alignClass: 'text-right' },
  { key: 'assetId', headerKey: 'monitorConfig.pricePullTargetAssetId', alignClass: 'text-right' },
  { key: 'providerConfigId', headerKey: 'monitorConfig.pricePullTargetProviderConfigId', alignClass: 'text-right' },
  { key: 'instType', headerKey: 'monitorConfig.pricePullTargetInstType' },
  { key: 'instId', headerKey: 'monitorConfig.pricePullTargetInstId' },
  { key: 'quoteSymbol', headerKey: 'monitorConfig.pricePullTargetQuoteSymbol' },
  { key: 'enabled', headerKey: 'monitorConfig.chainEnabled' },
  { key: 'actions', headerKey: 'alerts.action' },
]

export const monitorConfigChainTableLayout: I18nTableLayout = {
  columnsClass:
    'grid min-w-[1180px] grid-cols-[100px_120px_minmax(260px,1fr)_120px_120px_100px_220px]',
  rowClass:
    'grid min-w-[1180px] grid-cols-[100px_120px_minmax(260px,1fr)_120px_120px_100px_220px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0',
  headerKeys: [
    'monitorConfig.chainName',
    'monitorConfig.chainNetwork',
    'monitorConfig.chainRpcHttpUrl',
    'monitorConfig.chainBalanceProtocol',
    'monitorConfig.chainConfirmRequired',
    'monitorConfig.chainEnabled',
    'alerts.action',
  ],
}

export const monitorConfigChainColumns: MonitorConfigColumnConfig[] = [
  { key: 'chain', headerKey: 'monitorConfig.chainName' },
  { key: 'network', headerKey: 'monitorConfig.chainNetwork' },
  { key: 'rpcHttpUrl', headerKey: 'monitorConfig.chainRpcHttpUrl' },
  { key: 'balanceProtocol', headerKey: 'monitorConfig.chainBalanceProtocol' },
  { key: 'confirmRequired', headerKey: 'monitorConfig.chainConfirmRequired', alignClass: 'text-right' },
  { key: 'enabled', headerKey: 'monitorConfig.chainEnabled' },
  { key: 'actions', headerKey: 'alerts.action' },
]

export const monitorConfigPriceProviderTableLayout: I18nTableLayout = {
  columnsClass:
    'grid min-w-[940px] grid-cols-[72px_minmax(140px,1fr)_minmax(260px,2fr)_96px_110px_90px_220px]',
  rowClass:
    'grid min-w-[940px] grid-cols-[72px_minmax(140px,1fr)_minmax(260px,2fr)_96px_110px_90px_220px] items-center gap-3 border-b border-border/60 px-5 py-3.5 text-sm transition-colors hover:bg-surface-muted/40 last:border-b-0',
  headerKeys: [
    'common.id',
    'monitorConfig.priceProviderName',
    'monitorConfig.priceProviderBaseUrl',
    'monitorConfig.priceProviderPriority',
    'monitorConfig.priceProviderTimeoutMs',
    'monitorConfig.chainEnabled',
    'alerts.action',
  ],
}

export const monitorConfigPriceProviderColumns: MonitorConfigColumnConfig[] = [
  { key: 'id', headerKey: 'common.id', alignClass: 'text-right' },
  { key: 'providerName', headerKey: 'monitorConfig.priceProviderName' },
  { key: 'baseUrl', headerKey: 'monitorConfig.priceProviderBaseUrl' },
  { key: 'priority', headerKey: 'monitorConfig.priceProviderPriority', alignClass: 'text-right' },
  { key: 'timeoutMs', headerKey: 'monitorConfig.priceProviderTimeoutMs', alignClass: 'text-right' },
  { key: 'enabled', headerKey: 'monitorConfig.chainEnabled' },
  { key: 'actions', headerKey: 'alerts.action' },
]

export const healthScannerPanelColumnOrder: Record<'ticks' | 'aggregate' | 'ws', string[]> = {
  ticks: ['providerName', 'instId', 'price', 'quoteTs', 'ingestedAt', 'baseSymbol', 'quoteSymbol', 'instType', 'id'],
  aggregate: ['bucketStartTs', 'last', 'min', 'max', 'count'],
  ws: [
    'provider',
    'started',
    'connected',
    'reconnectScheduled',
    'reconnectAttempts',
    'cachedQueryCount',
    'lastReconnectReason',
    'lastReconnectAt',
    'lastErrorType',
    'lastErrorMessage',
    'lastErrorAt',
    'lastResubscribeCount',
    'lastResubscribeAt',
  ],
}
