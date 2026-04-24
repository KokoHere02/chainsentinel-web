import { apiDelete, apiGet, apiPost } from './core/http'

import type {
  AddressScope,
  AddressScopeCreatePayload,
  AddressScopeListParams,
} from '../types/domain'

export async function createAddressScope(payload: AddressScopeCreatePayload) {
  return apiPost<AddressScope>('/api/address-scopes', payload)
}

export async function updateAddressScope(payload: Partial<AddressScopeCreatePayload>) {
  return apiPost<AddressScope>('/api/address-scopes', payload)
}

export async function deleteAddressScope(id: number) {
  return apiDelete<void>(`/api/address-scopes/${id}`)
}

export async function getAddressScopes(
  params?: AddressScopeListParams,
  options?: { signal?: AbortSignal },
) {
  return apiGet<AddressScope[]>('/api/address-scopes', { params, signal: options?.signal })
}
