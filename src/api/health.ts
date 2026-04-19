import { apiGet } from './core/http'

import type { HealthStatus } from '../types/domain'

export async function getHealthStatus() {
  return apiGet<HealthStatus>('/api/health')
}
