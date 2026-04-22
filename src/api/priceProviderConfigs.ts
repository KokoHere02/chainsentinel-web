import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './core/http'

import type {
  PriceProviderConfig,
  PriceProviderConfigListParams,
  PriceProviderConfigRequest,
} from '../types/domain'

export async function getPriceProviderConfigs(
  params?: PriceProviderConfigListParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<PriceProviderConfig[]>('/api/price-provider-configs', {
    params,
    signal: options?.signal,
  })
}

export async function getPriceProviderConfigById(id: number | string) {
  return apiGet<PriceProviderConfig>(`/api/price-provider-configs/${id}`)
}

export async function createPriceProviderConfig(payload: PriceProviderConfigRequest) {
  return apiPost<PriceProviderConfig>('/api/price-provider-configs', payload)
}

export async function updatePriceProviderConfig(
  id: number | string,
  payload: PriceProviderConfigRequest,
) {
  return apiPut<PriceProviderConfig>(`/api/price-provider-configs/${id}`, payload)
}

export async function deletePriceProviderConfig(id: number | string) {
  return apiDelete<unknown>(`/api/price-provider-configs/${id}`)
}

export async function enablePriceProviderConfig(id: number | string) {
  return apiPatch<PriceProviderConfig>(`/api/price-provider-configs/${id}/enable`)
}

export async function disablePriceProviderConfig(id: number | string) {
  return apiPatch<PriceProviderConfig>(`/api/price-provider-configs/${id}/disable`)
}
