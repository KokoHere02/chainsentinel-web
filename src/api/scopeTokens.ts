import { apiDelete, apiGet, apiPost } from './core/http'

import type {
  ScopeToken,
  ScopeTokenCreatePayload,
  ScopeTokenListParams,
} from '../types/domain'

export async function createScopeToken(payload: ScopeTokenCreatePayload) {
  return apiPost<ScopeToken>('/api/scope-tokens', payload)
}

export async function updateScopeToken(payload: Partial<ScopeTokenCreatePayload>) {
  return apiPost<ScopeToken>('/api/scope-tokens', payload)
}

export async function deleteScopeToken(id: number) {
  return apiDelete<void>(`/api/scope-tokens/${id}`)
}

export async function getScopeTokens(
  params?: ScopeTokenListParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<ScopeToken[]>('/api/scope-tokens', { params, signal: options?.signal })
}
