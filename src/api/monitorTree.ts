import { apiGet } from './core/http'

import type { MonitorTreeAddressNode, MonitorTreeQueryParams } from '../types/domain'

export async function getMonitorTree(
  params?: MonitorTreeQueryParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<MonitorTreeAddressNode[]>('/api/monitor-tree', { params, signal: options?.signal })
}
