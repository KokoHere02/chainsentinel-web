import { http } from './core/http'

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
  const { data } = await http.post<RefreshRuntimeConfigResult>(
    '/api/internal/runtime-config/price/refresh',
  )
  return data
}

export async function refreshPriceWsRuntimeConfig() {
  const { data } = await http.post<RefreshRuntimeConfigResult>(
    '/api/internal/runtime-config/price-ws/refresh',
  )
  return data
}

export async function getAlertFailureSummary() {
  const { data } = await http.get<AlertFailureSummary>('/api/internal/alerts/failure-summary')
  return data
}

export async function getLastFailedAlert() {
  const { data } = await http.get<LastFailedAlert>('/api/internal/alerts/last-failure')
  return data
}

export async function retryInternalAlert(id: number | string) {
  const { data } = await http.post(`/api/internal/alerts/${id}/retry`)
  return data
}

export async function retryFailedAlerts(limit = 100) {
  const { data } = await http.post<BatchRetryAlertsResult>(
    '/api/internal/alerts/retry-failed',
    undefined,
    { params: { limit } },
  )
  return data
}

export async function evaluatePriceRules() {
  const { data } = await http.post<RunScannerResult>('/api/internal/rules/price/evaluate')
  return data
}

export async function getRuleHitStats(enabledOnly = true) {
  const { data } = await http.get<RuleHitStatItem[]>('/api/internal/rules/hit-stats', {
    params: { enabledOnly },
  })
  return data
}

export async function getPriceTicks(params?: PriceTickQueryParams) {
  const { data } = await http.get<PriceTick[]>('/api/internal/price-ticks', { params })
  return data
}

export async function getPriceTickAggregate(params: PriceTickAggregateParams) {
  const { data } = await http.get<PriceTickAggregateItem[]>(
    '/api/internal/price-ticks/aggregate',
    { params },
  )
  return data
}

export async function getPriceWsStatus() {
  const { data } = await http.get<PriceStreamProviderStatus[]>('/api/internal/price-ws/status')
  return data
}
