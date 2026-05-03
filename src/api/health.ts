import { http, unwrapResponseData } from './core/http'

import type { HealthStatus } from '../types/domain'
import type { HttpRequestConfig } from './core/http'

const HEALTH_STATUS_REQUEST_CONFIG: HttpRequestConfig = {
  validateStatus: (status) => status === 200 || status === 503,
  retry: { enabled: false },
}

export async function getHealthStatus() {
  const response = await http.get('/api/health', HEALTH_STATUS_REQUEST_CONFIG)

  return unwrapResponseData<HealthStatus>(response.data)
}

export async function getHealthReadiness() {
  const response = await http.get('/api/health/readiness', HEALTH_STATUS_REQUEST_CONFIG)

  return unwrapResponseData<HealthStatus>(response.data)
}

export async function getHealthLiveness() {
  const response = await http.get('/api/health/liveness', HEALTH_STATUS_REQUEST_CONFIG)

  return unwrapResponseData<HealthStatus>(response.data)
}
