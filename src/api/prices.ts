import { apiGet } from './core/http'

import type {
  MarketDepthQueryParams,
  MarketDepthSnapshot,
  MarketTradeItem,
  MarketTradesQueryParams,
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

export async function getMarketDepth(params: MarketDepthQueryParams) {
  return apiGet<MarketDepthSnapshot>('/api/prices/market/depth', { params })
}

export async function getMarketTrades(params: MarketTradesQueryParams) {
  return apiGet<MarketTradeItem[]>('/api/prices/market/trades', { params })
}
