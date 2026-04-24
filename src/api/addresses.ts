import { apiDelete, apiGet, apiPost } from './core/http'

import type {
  MonitorAddress,
  MonitorAddressCreatePayload,
  MonitorAddressListParams,
  MonitorAddressSearchParams,
} from '../types/domain'

export async function createMonitorAddress(payload: MonitorAddressCreatePayload) {
  return apiPost<MonitorAddress>('/api/addresses', payload)
}

export async function updateMonitorAddress(payload: Partial<MonitorAddressCreatePayload>) {
  return apiPost<MonitorAddress>('/api/addresses', payload)
}

export async function deleteMonitorAddress(id: number) {
  return apiDelete<void>(`/api/addresses/${id}`)
}

export async function getMonitorAddresses(
  params?: MonitorAddressListParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<MonitorAddress[]>('/api/addresses', { params, signal: options?.signal })
}

export async function searchMonitorAddresses(
  params?: MonitorAddressSearchParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<MonitorAddress[]>('/api/addresses/search', { params, signal: options?.signal })
}
