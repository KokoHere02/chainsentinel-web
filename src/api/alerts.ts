import { http } from './core/http'
import { adaptSpringPage } from './core/pagination'

import type { AlertItem, AlertListParams, RetryAlertResponse } from '../types/domain'

export async function getAlerts(params?: AlertListParams) {
  const { data } = await http.get('/api/alerts', { params })
  console.log('getAlerts', data)
  return adaptSpringPage<AlertItem>(data)
}

export async function retryAlert(id: number | string) {
  const { data } = await http.post<RetryAlertResponse>(`/api/alerts/retry/${id}`)
  return data
}
