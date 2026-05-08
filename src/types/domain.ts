import type { AlertSeverity, AlertRuleType, EventStatus, TokenType } from './enums'

export type AlertRuleSeverity = AlertSeverity
export type AlertRuleEnableState = boolean

export interface HealthStatus {
  name: string
  status: string
  time: string
  details?: Record<string, unknown>
}

export interface ChainConfig {
  id: number
  chain: string
  network: string
  rpcUrl: string
  rpcHttpUrl: string
  rpcWsUrl: string | null
  balanceProtocol: 'HTTP' | 'WS'
  confirmRequired: number
  enabled: boolean
}

export interface ChainConfigCreatePayload {
  chain: string
  network: string
  rpcHttpUrl?: string
  rpcWsUrl?: string
  balanceProtocol?: 'HTTP' | 'WS'
  confirmRequired?: number
  enabled?: boolean
  rpcUrl?: string
}

export interface MonitorAddress {
  id: number
  chain: string
  address: string
  tag: string
  enabled: boolean
}

export interface MonitorAddressCreatePayload {
  chain?: string
  address: string
  tag: string
  enabled: boolean
}

export interface MonitorAddressListParams {
  q?: string
  enabled?: boolean
  limit?: number
}

export interface MonitorAddressSearchParams {
  q?: string
  limit?: number
  enabledOnly?: boolean
}

export interface HoldingSnapshot {
  id: number
  monitorAddressId: number
  chain: string
  network: string
  address: string
  tokenContract: string
  tokenSymbol: string
  decimals: number
  balanceRaw: string
  balanceUpdatedAt: string
}

export interface HoldingListParams {
  chain?: string
  network?: string
  address?: string
  limit?: number
}

export interface AddressScope {
  id: number
  monitorAddressId: number
  chain: string
  network: string
  enabled: boolean
}

export interface AddressScopeCreatePayload {
  monitorAddressId: number
  chain: string
  network: string
  enabled?: boolean
}

export interface AddressScopeListParams {
  monitorAddressId?: number
  chain?: string
  network?: string
  enabled?: boolean
  limit?: number
}

export interface ScopeToken {
  id: number
  monitorScopeId: number
  tokenContract: string
  symbol?: string
  decimals?: number
  enabled: boolean
}

export interface ScopeTokenCreatePayload {
  monitorScopeId: number
  tokenContract: string
  symbol?: string
  decimals?: number
  enabled?: boolean
}

export interface ScopeTokenListParams {
  monitorScopeId?: number
  q?: string
  enabled?: boolean
  limit?: number
}

export interface MonitorTreeTokenNode {
  id: number
  tokenContract: string
  symbol?: string
  decimals?: number
  enabled: boolean
}

export interface MonitorTreeScopeNode {
  id: number
  chain: string
  network: string
  enabled: boolean
  tokens: MonitorTreeTokenNode[]
}

export interface MonitorTreeAddressNode {
  id: number
  address: string
  tag: string
  enabled: boolean
  scopes: MonitorTreeScopeNode[]
}

export interface MonitorTreeQueryParams {
  enabledOnly?: boolean
  limit?: number
}

export interface DashboardOverview {
  monitorAddressCount: number
  enabledRuleCount: number
  todayAlertCount: number
  todayHighSeverityAlertCount: number
  activeTradingPairCount: number
  runningBackfillCount: number
}

export interface DashboardPriceSummaryQueryParams {
  window?: string
  limit?: number
}

export interface DashboardPriceSummaryItem {
  instId: string
  latestPrice: string | number
  baselinePrice: string | number
  changePct: string | number
  latestQuoteTs: number
}

export interface DashboardPriceTrendQueryParams {
  instId: string
  from?: number
  to?: number
  bucketMs?: number
  limit?: number
}

export interface DashboardPriceTrendItem {
  bucketStartTs: number
  lastPrice: string | number
  minPrice: string | number
  maxPrice: string | number
  count: number
}

export interface DashboardBackfillSummaryQueryParams {
  from?: number
  to?: number
}

export interface DashboardBackfillSummary {
  total?: number
  queued?: number
  running?: number
  succeeded?: number
  failed?: number
  [key: string]: number | string | null | undefined
}

export interface DashboardBackfillSummaryBucket {
  status?: string
  key?: string
  total?: number
  count?: number
  value?: number
}

export type DashboardBackfillSummaryResponse =
  | DashboardBackfillSummary
  | DashboardBackfillSummaryBucket[]

export type DashboardBackfillTaskStatus = 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED'

export interface DashboardBackfillTasksQueryParams {
  page?: number
  size?: number
  status?: DashboardBackfillTaskStatus
  instId?: string
}

export interface DashboardBackfillTaskItem {
  taskId: string
  status: DashboardBackfillTaskStatus | string
  instId?: string
  fromTs?: number
  toTs?: number
  bar?: string
  pageLimit?: number
  maxRounds?: number
  sleepMs?: number
  submittedAt?: string
  startedAt?: string
  finishedAt?: string
  error?: string
  result?: unknown
}

export interface DashboardListResponse<T> {
  content?: T[]
  items?: T[]
  list?: T[]
  records?: T[]
  total?: number
  totalElements?: number
}

export type DashboardBackfillTasksResponse =
  | DashboardBackfillTaskItem[]
  | DashboardListResponse<DashboardBackfillTaskItem>

export interface DashboardAlertsSummaryTrendItem {
  bucketStartTs: number
  total: number
}

export interface DashboardAlertsSummarySeverityItem {
  severity: AlertSeverity
  total: number
}

export interface DashboardAlertsSummaryTopRuleItem {
  ruleId: number
  ruleName: string
  total: number
}

export interface DashboardAlertsSummary {
  trend: DashboardAlertsSummaryTrendItem[]
  severities: DashboardAlertsSummarySeverityItem[]
  topByRule: DashboardAlertsSummaryTopRuleItem[]
}

export interface DashboardAlertsRecentItem {
  id: number
  ruleId?: number
  severity?: AlertSeverity
  sendStatus?: string
  lastError?: string
  createdAt?: string
  sentAt?: string
}

export interface DashboardHealthSummary {
  totalProviders: number
  startedProviders: number
  connectedProviders: number
  providersWithRecentError: number
  runningBackfillCount: number
  tickIngest?: {
    enabled?: boolean
    batchSize?: number
    queueCapacity?: number
    flushIntervalMs?: number
    highWatermark?: number
    minPersistChangeRatio?: number
    queueFillRatio?: number
    queueSize?: number
    flushing?: boolean
  }
  tickIngestHealth?: {
    status?: string
    reasons?: string[]
  }
  wsProviders?: PriceStreamProviderStatus[]
}

export interface DashboardMonitoringTreeQueryParams {
  enabledOnly?: boolean
  limit?: number
}

export interface MonitorToken {
  id: number
  chain: string
  tokenContract: string
  symbol: string
  enabled: boolean
}

export interface MonitorTokenCreatePayload {
  chain: string
  tokenContract: string
  symbol: string
  enabled: boolean
}

export interface MonitorTokenListParams {
  q?: string
  chain?: string
  enabled?: boolean
  limit?: number
}

export interface PricePullTarget {
  id: number
  assetId: number
  providerConfigId: number
  instType: string
  instId: string
  quoteSymbol: string
  enabled: boolean
  pollIntervalMs?: number
  priority: number
}

export interface PricePullTargetRequest {
  assetId: number
  providerConfigId: number
  instType: string
  instId: string
  quoteSymbol: string
  enabled?: boolean
  pollIntervalMs?: number
  priority?: number
}

export interface PricePullTargetListParams {
  providerConfigId?: number
  enabled?: boolean
  q?: string
  limit?: number
}

export interface PriceProviderConfig {
  id: number
  providerName: string
  baseUrl: string
  enabled: boolean
  priority: number
  timeoutMs: number
}

export interface PriceProviderConfigRequest {
  providerName: string
  baseUrl: string
  enabled?: boolean
  priority?: number
  timeoutMs?: number
}

export interface PriceProviderConfigListParams {
  enabled?: boolean
  q?: string
  limit?: number
}

export interface AlertRuleConditionPayload {
  version: number
  type: string
  condition: Record<string, unknown>
}

export interface AlertRule {
  id: number
  name: string
  type: AlertRuleType
  conditionJson: string
  severity: AlertRuleSeverity
  enabled: boolean
}

export interface AlertRuleCreatePayload {
  name: string
  type: AlertRuleType
  condition: AlertRuleConditionPayload
  severity: AlertRuleSeverity
  enabled: boolean
}

export interface AlertRuleListParams {
  type?: AlertRuleType
  enabled?: boolean
  keyword?: string
}

export interface AlertRuleTemplate {
  key: string
  name: string
  description: string
  type: AlertRuleType
  condition: Record<string, unknown>
  severity: AlertRuleSeverity
  enabled: boolean
}

export interface CreateRuleFromTemplatePayload {
  templateKey: string
  name: string
  severity: AlertRuleSeverity
  enabled: boolean
  conditionOverrides?: Record<string, unknown>
}

export interface AlertRuleTestSample {
  currentPrice?: string
  chain?: string
  network?: string
  fromAddress?: string
  toAddress?: string
  amount?: string
}

export interface AlertRuleTestPayload {
  sample: AlertRuleTestSample
}

export interface AlertRuleTestBatchPayload {
  samples: AlertRuleTestSample[]
  onlyFailed?: boolean
}

export interface AlertRuleTestResult {
  matched: boolean
  reason?: string
  reasonDetail?: string
  passedConditions?: string[]
  failedCondition?: string
}

export interface AlertRuleTestBatchResult {
  results: AlertRuleTestResult[]
}

export interface AlertItem {
  id: number
  severity?: AlertSeverity
  ruleId?: number
  sendStatus?: string
  sentAt?: string
  [key: string]: unknown
}

export interface AlertListParams {
  sendStatus?: string
  severity?: AlertSeverity
  ruleId?: number
  sentAtFrom?: string
  sentAtTo?: string
  page?: number
  size?: number
}

export interface RetryAlertResponse {
  success: boolean
}

export interface EventItem {
  id: number
  chain: string
  network: string
  blockNumber: number
  txHash: string
  logIndex: number
  fromAddress: string
  toAddress: string
  tokenType: TokenType
  symbol: string
  amount: string
  status: EventStatus
  confirmations: number
  occurredAt: string
}

export interface EventListParams {
  chain?: string
  address?: string
  status?: EventStatus
  startTime?: string
  endTime?: string
  page?: number
  size?: number
}

export interface EventTransferListParams extends EventListParams {
  network?: string
  fromAddress?: string
  toAddress?: string
  symbol?: string
  txHash?: string
}

export interface PriceTick {
  id: number
  providerName: string
  instType: string
  instId: string
  baseSymbol: string
  quoteSymbol: string
  price: string
  quoteTs: number
  ingestedAt: string
}

export interface PriceTickQueryParams {
  provider?: string
  instId?: string
  from?: number
  to?: number
  limit?: number
}

export interface PriceTickAggregateItem {
  bucketStartTs: number
  last: string
  min: string
  max: string
  count: number
}

export interface PriceTickAggregateParams {
  provider?: string
  instId: string
  from?: number
  to?: number
  bucketMs?: number
  limit?: number
}

export interface PriceHistoryTick {
  id: number
  providerName: string
  instType: string
  instId: string
  baseSymbol: string
  quoteSymbol: string
  price: string | number
  quoteTs: number
  ingestedAt: string
}

export interface PriceHistoryQueryParams {
  provider?: string
  instId: string
  from?: number
  to?: number
  limit?: number
}

export interface PriceHistoryAggregateItem {
  bucketStartTs: number
  last: string | number
  min: string | number
  max: string | number
  count: number
}

export interface PriceHistoryAggregateParams {
  provider?: string
  instId: string
  from?: number
  to?: number
  bucketMs?: number
  limit?: number
}

export interface MarketDepthLevel {
  price: string | number
  size: string | number
  orderCount?: number | null
}

export interface MarketDepthQueryParams {
  instId: string
  provider?: string
  depth?: number
}

export interface MarketDepthSnapshot {
  provider: string
  instId: string
  ts: number
  asks: MarketDepthLevel[]
  bids: MarketDepthLevel[]
}

export interface MarketTradesQueryParams {
  instId: string
  provider?: string
  limit?: number
}

export interface MarketTradeItem {
  provider: string
  instId: string
  tradeId: string
  price: string | number
  size: string | number
  side: 'buy' | 'sell' | string
  ts: number
}

export interface AlertFailureSummary {
  [key: string]: unknown
}

export interface LastFailedAlert {
  [key: string]: unknown
}

export interface RefreshRuntimeConfigResult {
  refreshed: boolean
  refreshedAt: string
}

export interface PriceStreamProviderStatus {
  provider: string
  started: boolean
  connected: boolean
  reconnectScheduled: boolean
  reconnectAttempts: number
  lastReconnectReason?: string
  lastReconnectAt?: string
  lastErrorType?: string
  lastErrorMessage?: string
  lastErrorAt?: string
  lastResubscribeCount?: number
  lastResubscribeAt?: string
  cachedQueryCount?: number
}

export interface BatchRetryAlertsResult {
  total: number
  success: number
  failed: number
  skipped: number
  failedAlertIds: Array<number | string>
  retriedAt: string
}

export interface RuleHitStatItem {
  [key: string]: unknown
}

export interface RunScannerParams {
  times?: number
  full?: boolean
}

export interface RunScannerResult {
  insertedCount?: number
  createdCount?: number
  executedAt: string
}

export interface AuthAuditItem {
  action: string
  result: string
  reason?: string
  traceId?: string
  requestIp?: string
  requestPath?: string
  requestMethod?: string
  createdAt: string
}

export interface AuthAuditQueryParams {
  limit?: number
}

export interface AuthActiveSession {
  tokenId: string
  revokeTokenId: string
  issuedIp?: string
  issuedUa?: string
  createdAt?: string
  expiresAt?: string
}

export interface RevokeSessionResult {
  revokedCount: number
}

export interface AdminUser {
  id: number
  username: string
  enabled: boolean
  roles: string[]
}

export interface AdminUserCreatePayload {
  username: string
  password: string
  roles: string[]
  enabled?: boolean
}

export interface AdminUserPasswordPayload {
  password: string
}

export interface AdminUserRolesPayload {
  roles: string[]
}

export interface AdminUserStatusPayload {
  enabled: boolean
}

export type TradeProvider = 'OKX' | string
export type TradeAccountType = 'API_KEY' | string
export type TradeEnvType = 'SIMULATED' | 'LIVE' | string
export type TradeDataSource = 'WS' | 'HTTP' | 'HTTP_FALLBACK' | string
export type TradeOrderSide = 'BUY' | 'SELL' | string
export type TradeOrderType = 'MARKET' | 'LIMIT' | string
export type TradeOrderStatus =
  | 'PENDING_SUBMIT'
  | 'SUBMITTED'
  | 'PARTIALLY_FILLED'
  | 'FILLED'
  | 'CANCELED'
  | 'FAILED'
  | string

export interface TradeAccount {
  id: number
  name: string
  provider: TradeProvider
  accountType: TradeAccountType
  envType: TradeEnvType
  apiKeyMasked?: string
  hasApiSecret: boolean
  hasPassphrase: boolean
  enabled: boolean
  remark?: string
  createdBy?: number
  updatedBy?: number
}

export interface TradeAccountPayload {
  name: string
  provider: TradeProvider
  accountType: TradeAccountType
  envType: TradeEnvType
  apiKey: string
  apiSecret: string
  passphrase: string
  enabled?: boolean
  remark?: string
}

export interface TradeAccountListParams {
  enabled?: boolean
  provider?: string
  q?: string
  limit?: number
}

export interface TradeAccountConnectivityResult {
  accountId: number
  provider: TradeProvider
  success: boolean
  message: string
  checkedAt: string
}

export interface TradeAccountWsStatus {
  accountId: number
  provider: TradeProvider
  enabled: boolean
  connected: boolean
  loggedIn: boolean
  orderSubscribed: boolean
  assetSubscribed: boolean
  lastMessageAt?: string | null
  lastOrderMessageAt?: string | null
  lastAssetMessageAt?: string | null
  lastErrorType?: string | null
  lastErrorMessage?: string | null
}

export interface TradeAssetSyncResult {
  accountId: number
  balanceCount: number
  positionCount: number
  snapshotTime: string
}

export interface TradeBalanceSnapshot {
  id: number
  accountId: number
  asset: string
  available: string | number
  frozen: string | number
  total: string | number
  source: TradeDataSource
  snapshotTime: string
}

export interface TradePositionSnapshot {
  id: number
  accountId: number
  symbol: string
  baseAsset: string
  quoteAsset: string
  quantity: string | number
  avgCost: string | number
  marketPrice: string | number
  marketValue: string | number
  unrealizedPnl: string | number
  unrealizedPnlRatio: string | number
  source: TradeDataSource
  snapshotTime: string
}

export interface TradeOrder {
  id: number
  accountId: number
  clientOrderId?: string | null
  provider: TradeProvider
  marketType?: string
  symbol: string
  side: TradeOrderSide
  orderType: TradeOrderType
  price?: string | number | null
  quantity?: string | number | null
  quoteAmount?: string | number | null
  status: TradeOrderStatus
  providerOrderId?: string | null
  avgFillPrice?: string | number | null
  filledQuantity?: string | number | null
  filledAmount?: string | number | null
  errorCode?: string | null
  errorMessage?: string | null
  createdBy?: number
  createdAt?: string
  updatedAt?: string
}

export interface TradeOrderPayload {
  accountId: number
  symbol: string
  side: TradeOrderSide
  orderType: TradeOrderType
  price?: string | number | null
  quantity?: string | number | null
  quoteAmount?: string | number | null
  clientOrderId?: string | null
}

export interface TradeOrderListParams {
  accountId?: number
  status?: string
  symbol?: string
  limit?: number
}

export interface TradeOrderCancelResult {
  orderId: number
  status: TradeOrderStatus
  message?: string
  canceledAt?: string
}

export interface TradeOrderFill {
  id: number
  orderId: number
  providerFillId?: string
  symbol: string
  side: TradeOrderSide
  price: string | number
  quantity: string | number
  fee?: string | number | null
  feeCurrency?: string | null
  filledAt: string
}

export type TradeAuditResult = 'SUCCESS' | 'FAIL' | string

export interface TradeAuditOrderCreateItem {
  id: number
  action: string
  result: TradeAuditResult
  userId?: number | null
  username?: string | null
  rejectCode?: string | null
  accountId?: number | null
  orderId?: number | null
  symbol?: string | null
  orderStatus?: string | null
  reason?: string | null
  traceId?: string | null
  requestIp?: string | null
  createdAt: string
}

export interface TradeAuditOrderCreateQueryParams {
  result?: TradeAuditResult
  username?: string
  rejectCode?: string
  from?: string
  to?: string
  page?: number
  size?: number
}

export interface TradeAuditSummaryQueryParams {
  username?: string
  rejectCode?: string
  from?: string
  to?: string
  top?: number
}

export interface TradeAuditTopRejectCodeItem {
  rejectCode: string
  total: number
}

export interface TradeAuditOrderCreateSummary {
  totalCount: number
  successCount: number
  rejectCount: number
  rejectRate: number | string
  topRejectCodes: TradeAuditTopRejectCodeItem[]
}

export interface TradeAuditTrendQueryParams {
  username?: string
  from?: string
  to?: string
  bucketSec?: number
}

export interface TradeAuditOrderCreateTrendItem {
  bucketStartTs: number
  totalCount: number
  successCount: number
  rejectCount: number
  rejectRate: number | string
}
