import { apiDelete, apiGet, apiPost, apiPut } from './core/http'

import type {
  PricePullTarget,
  PricePullTargetListParams,
  PricePullTargetRequest,
} from '../types/domain'

export async function getPricePullTargets(
  params?: PricePullTargetListParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<PricePullTarget[]>('/api/price-pull-targets', { params, signal: options?.signal })
}

export async function getPricePullTargetById(id: number | string) {
  return apiGet<PricePullTarget>(`/api/price-pull-targets/${id}`)
}

export async function createPricePullTarget(payload: PricePullTargetRequest) {
  return apiPost<PricePullTarget>('/api/price-pull-targets', payload)
}

export async function updatePricePullTarget(id: number | string, payload: PricePullTargetRequest) {
  return apiPut<PricePullTarget>(`/api/price-pull-targets/${id}`, payload)
}

export async function deletePricePullTarget(id: number | string) {
  return apiDelete<unknown>(`/api/price-pull-targets/${id}`)
}
