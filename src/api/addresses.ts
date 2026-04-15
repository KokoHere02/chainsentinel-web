import { http } from './core/http'

import type {
  MonitorAddress,
  MonitorAddressCreatePayload,
  MonitorAddressListParams,
  MonitorAddressSearchParams,
} from '../types/domain'

export async function createMonitorAddress(payload: MonitorAddressCreatePayload) {
  const { data } = await http.post<MonitorAddress>('/api/addresses', payload)
  return data
}

export async function getMonitorAddresses(params?: MonitorAddressListParams) {
  const { data } = await http.get<MonitorAddress[]>('/api/addresses', { params })
  return data
}

export async function searchMonitorAddresses(params?: MonitorAddressSearchParams) {
  const { data } = await http.get<MonitorAddress[]>('/api/addresses/search', { params })
  return data
}
