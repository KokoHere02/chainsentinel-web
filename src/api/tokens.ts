import { http } from './core/http'

import type {
  MonitorToken,
  MonitorTokenCreatePayload,
  MonitorTokenListParams,
} from '../types/domain'

export async function createMonitorToken(payload: MonitorTokenCreatePayload) {
  const { data } = await http.post<MonitorToken>('/api/tokens', payload)
  return data
}

export async function getMonitorTokens(params?: MonitorTokenListParams) {
  const { data } = await http.get<MonitorToken[]>('/api/tokens', { params })
  return data
}
