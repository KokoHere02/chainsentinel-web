import { http } from './core/http'

import type { MonitorAddress, MonitorAddressCreatePayload } from '../types/domain'

export async function createMonitorAddress(payload: MonitorAddressCreatePayload) {
  const { data } = await http.post<MonitorAddress>('/api/addresses', payload)
  return data
}
