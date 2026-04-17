import { http } from './core/http'

import type {
  PriceHistoryAggregateItem,
  PriceHistoryAggregateParams,
  PriceHistoryQueryParams,
  PriceHistoryTick,
} from '../types/domain'

export async function getPriceHistory(params: PriceHistoryQueryParams) {
  const { data } = await http.get<PriceHistoryTick[]>('/api/prices/history', { params })
  return data
}

export async function getPriceHistoryAggregate(params: PriceHistoryAggregateParams) {
  const { data } = await http.get<PriceHistoryAggregateItem[]>('/api/prices/history/aggregate', { params })
  return data
}
