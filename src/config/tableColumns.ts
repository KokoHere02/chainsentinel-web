export type I18nTableLayout = {
  columnsClass: string
  rowClass: string
  headerKeys: string[]
}

export const eventsTableLayout: I18nTableLayout = {
  columnsClass: 'grid grid-cols-[110px_150px_minmax(180px,1fr)_minmax(180px,1fr)_130px_minmax(180px,1fr)_110px_220px_230px] gap-4',
  rowClass:
    'grid grid-cols-[110px_150px_minmax(180px,1fr)_minmax(180px,1fr)_130px_minmax(180px,1fr)_110px_220px_230px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0 transition-colors duration-200 hover:bg-surface-muted/70',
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

export const monitorConfigAddressTableLayout: I18nTableLayout = {
  columnsClass: 'grid min-w-[620px] grid-cols-[100px_minmax(260px,1fr)_140px_100px]',
  rowClass:
    'grid min-w-[620px] grid-cols-[100px_minmax(260px,1fr)_140px_100px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0',
  headerKeys: [
    'monitorConfig.chainName',
    'monitorConfig.addressValue',
    'monitorConfig.addressTag',
    'monitorConfig.chainEnabled',
  ],
}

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

export const monitorConfigPricePullTargetTableLayout: I18nTableLayout = {
  columnsClass: 'grid min-w-[930px] grid-cols-[70px_90px_100px_120px_160px_110px_90px_190px]',
  rowClass:
    'grid min-w-[930px] grid-cols-[70px_90px_100px_120px_160px_110px_90px_190px] items-center gap-4 border-b border-border/60 px-5 py-4 text-sm transition-colors hover:bg-surface-muted/40 last:border-b-0',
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

export const monitorConfigChainTableLayout: I18nTableLayout = {
  columnsClass: 'grid min-w-[920px] grid-cols-[100px_120px_minmax(220px,1fr)_120px_100px_220px]',
  rowClass:
    'grid min-w-[920px] grid-cols-[100px_120px_minmax(220px,1fr)_120px_100px_220px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0',
  headerKeys: [
    'monitorConfig.chainName',
    'monitorConfig.chainNetwork',
    'monitorConfig.chainRpcUrl',
    'monitorConfig.chainConfirmRequired',
    'monitorConfig.chainEnabled',
    'alerts.action',
  ],
}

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
