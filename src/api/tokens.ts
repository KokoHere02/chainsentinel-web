import { http } from './core/http'

import type { MonitorToken, MonitorTokenCreatePayload } from '../types/domain'

export async function createMonitorToken(payload: MonitorTokenCreatePayload) {
  const { data } = await http.post<MonitorToken>('/api/tokens', payload)
  return data
}
