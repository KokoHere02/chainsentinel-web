import { apiGet, apiPost } from './core/http'
import { adaptSpringPage } from './core/pagination'

import type { AlertItem, AlertListParams, RetryAlertResponse } from '../types/domain'
import type { PageResponse } from '../types/api'

export async function getAlerts(params?: AlertListParams) {
  const page = await apiGet<PageResponse<AlertItem>>('/api/alerts', { params })
  return adaptSpringPage<AlertItem>(page)
}

export async function retryAlert(id: number | string) {
  return apiPost<RetryAlertResponse>(`/api/alerts/retry/${id}`)
}
