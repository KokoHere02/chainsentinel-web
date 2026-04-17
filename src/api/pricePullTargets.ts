import { http } from './core/http'

import type {
  PricePullTarget,
  PricePullTargetListParams,
  PricePullTargetRequest,
} from '../types/domain'

export async function getPricePullTargets(params?: PricePullTargetListParams) {
  const { data } = await http.get<PricePullTarget[]>('/api/price-pull-targets', { params })
  return data
}

export async function getPricePullTargetById(id: number | string) {
  const { data } = await http.get<PricePullTarget>(`/api/price-pull-targets/${id}`)
  return data
}

export async function createPricePullTarget(payload: PricePullTargetRequest) {
  const { data } = await http.post<PricePullTarget>('/api/price-pull-targets', payload)
  return data
}

export async function updatePricePullTarget(id: number | string, payload: PricePullTargetRequest) {
  const { data } = await http.put<PricePullTarget>(`/api/price-pull-targets/${id}`, payload)
  return data
}

export async function deletePricePullTarget(id: number | string) {
  const { data } = await http.delete(`/api/price-pull-targets/${id}`)
  return data
}
