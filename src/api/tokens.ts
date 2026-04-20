import { apiGet, apiPost } from './core/http'

import type {
  MonitorToken,
  MonitorTokenCreatePayload,
  MonitorTokenListParams,
} from '../types/domain'

export async function createMonitorToken(payload: MonitorTokenCreatePayload) {
  return apiPost<MonitorToken>('/api/tokens', payload)
}

export async function getMonitorTokens(
  params?: MonitorTokenListParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<MonitorToken[]>('/api/tokens', { params, signal: options?.signal })
}
