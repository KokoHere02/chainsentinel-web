import { apiGet } from './core/http'

import type {
  PriceHistoryAggregateItem,
  PriceHistoryAggregateParams,
  PriceHistoryQueryParams,
  PriceHistoryTick,
} from '../types/domain'

export async function getPriceHistory(params: PriceHistoryQueryParams) {
  return apiGet<PriceHistoryTick[]>('/api/prices/history', { params })
}

export async function getPriceHistoryAggregate(params: PriceHistoryAggregateParams) {
  return apiGet<PriceHistoryAggregateItem[]>('/api/prices/history/aggregate', { params })
}
