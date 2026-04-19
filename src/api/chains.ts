import { apiDelete, apiGet, apiPatch, apiPost } from './core/http'

import type { ChainConfig, ChainConfigCreatePayload } from '../types/domain'

export async function getChains() {
  return apiGet<ChainConfig[]>('/api/chains')
}

export async function getChainDetail(chain: string, network: string) {
  return apiGet<ChainConfig>(`/api/chains/${chain}/${network}`)
}

export async function createChain(payload: ChainConfigCreatePayload) {
  return apiPost<ChainConfig>('/api/chains', payload)
}

export async function deleteChain(chain: string, network: string) {
  return apiDelete<unknown>(`/api/chains/${chain}/${network}`)
}

export async function enableChain(chain: string, network: string) {
  return apiPatch<ChainConfig>(`/api/chains/${chain}/${network}/enable`)
}

export async function disableChain(chain: string, network: string) {
  return apiPatch<ChainConfig>(`/api/chains/${chain}/${network}/disable`)
}
