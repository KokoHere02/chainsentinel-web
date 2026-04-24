import { apiGet } from './core/http'

import type { HoldingListParams, HoldingSnapshot } from '../types/domain'

export async function getHoldings(
  params?: HoldingListParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<HoldingSnapshot[]>('/api/holdings', { params, signal: options?.signal })
}
