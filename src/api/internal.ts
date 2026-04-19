import { apiGet, apiPost } from './core/http'

import type {
  AlertFailureSummary,
  BatchRetryAlertsResult,
  LastFailedAlert,
  PriceTick,
  PriceTickAggregateItem,
  PriceTickAggregateParams,
  PriceStreamProviderStatus,
  PriceTickQueryParams,
  RefreshRuntimeConfigResult,
  RuleHitStatItem,
  RunScannerResult,
} from '../types/domain'

export async function refreshPriceRuntimeConfig() {
  return apiPost<RefreshRuntimeConfigResult>(
    '/api/internal/runtime-config/price/refresh',
  )
}

export async function refreshPriceWsRuntimeConfig() {
  return apiPost<RefreshRuntimeConfigResult>(
    '/api/internal/runtime-config/price-ws/refresh',
  )
}

export async function getAlertFailureSummary() {
  return apiGet<AlertFailureSummary>('/api/internal/alerts/failure-summary')
}

export async function getLastFailedAlert() {
  return apiGet<LastFailedAlert>('/api/internal/alerts/last-failure')
}

export async function retryInternalAlert(id: number | string) {
  return apiPost<unknown>(`/api/internal/alerts/${id}/retry`)
}

export async function retryFailedAlerts(limit = 100) {
  return apiPost<BatchRetryAlertsResult>(
    '/api/internal/alerts/retry-failed',
    undefined,
    { params: { limit } },
  )
}

export async function evaluatePriceRules() {
  return apiPost<RunScannerResult>('/api/internal/rules/price/evaluate')
}

export async function getRuleHitStats(enabledOnly = true) {
  return apiGet<RuleHitStatItem[]>('/api/internal/rules/hit-stats', {
    params: { enabledOnly },
  })
}

export async function getPriceTicks(params?: PriceTickQueryParams) {
  return apiGet<PriceTick[]>('/api/internal/price-ticks', { params })
}

export async function getPriceTickAggregate(params: PriceTickAggregateParams) {
  return apiGet<PriceTickAggregateItem[]>(
    '/api/internal/price-ticks/aggregate',
    { params },
  )
}

export async function getPriceWsStatus() {
  return apiGet<PriceStreamProviderStatus[]>('/api/internal/price-ws/status')
}
