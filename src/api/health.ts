import { http } from './core/http'

import type { HealthStatus } from '../types/domain'

export async function getHealthStatus() {
  const { data } = await http.get<HealthStatus>('/api/health')
  return data
}
