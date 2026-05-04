import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './core/http'

import type {
  TradeAccount,
  TradeAccountConnectivityResult,
  TradeAccountListParams,
  TradeAccountPayload,
  TradeAccountWsStatus,
  TradeAssetSyncResult,
  TradeBalanceSnapshot,
  TradeOrder,
  TradeOrderCancelResult,
  TradeOrderFill,
  TradeOrderListParams,
  TradeOrderPayload,
  TradePositionSnapshot,
} from '../types/domain'

export function getTradeAccounts(params?: TradeAccountListParams) {
  return apiGet<TradeAccount[]>('/api/trade/accounts', { params })
}

export function getTradeAccountById(id: number) {
  return apiGet<TradeAccount>(`/api/trade/accounts/${id}`)
}

export function createTradeAccount(payload: TradeAccountPayload) {
  return apiPost<TradeAccount>('/api/trade/accounts', payload)
}

export function updateTradeAccount(id: number, payload: TradeAccountPayload) {
  return apiPut<TradeAccount>(`/api/trade/accounts/${id}`, payload)
}

export function deleteTradeAccount(id: number) {
  return apiDelete<void>(`/api/trade/accounts/${id}`)
}

export function enableTradeAccount(id: number) {
  return apiPatch<TradeAccount>(`/api/trade/accounts/${id}/enable`)
}

export function disableTradeAccount(id: number) {
  return apiPatch<TradeAccount>(`/api/trade/accounts/${id}/disable`)
}

export function testTradeAccountConnectivity(id: number) {
  return apiPost<TradeAccountConnectivityResult>(`/api/trade/accounts/${id}/test-connectivity`)
}

export function getTradeAccountsWsStatus() {
  return apiGet<TradeAccountWsStatus[]>('/api/trade/accounts/ws-status')
}

export function getTradeAccountWsStatus(id: number) {
  return apiGet<TradeAccountWsStatus>(`/api/trade/accounts/${id}/ws-status`)
}

export function syncTradeAccountAssets(id: number) {
  return apiPost<TradeAssetSyncResult>(`/api/trade/accounts/${id}/sync-assets`)
}

export function getTradeAccountBalances(id: number) {
  return apiGet<TradeBalanceSnapshot[]>(`/api/trade/accounts/${id}/balances`)
}

export function getTradeAccountPositions(id: number) {
  return apiGet<TradePositionSnapshot[]>(`/api/trade/accounts/${id}/positions`)
}

export function createTradeOrder(payload: TradeOrderPayload) {
  return apiPost<TradeOrder>('/api/orders', payload)
}

export function getTradeOrders(params?: TradeOrderListParams) {
  return apiGet<TradeOrder[]>('/api/orders', { params })
}

export function getTradeOrderById(id: number) {
  return apiGet<TradeOrder>(`/api/orders/${id}`)
}

export function cancelTradeOrder(id: number) {
  return apiPost<TradeOrderCancelResult>(`/api/orders/${id}/cancel`)
}

export function refreshTradeOrder(id: number) {
  return apiPost<TradeOrder>(`/api/orders/${id}/refresh`)
}

export function getTradeOrderFills(id: number) {
  return apiGet<TradeOrderFill[]>(`/api/orders/${id}/fills`)
}
