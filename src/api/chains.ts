import { http } from './core/http'

import type { ChainConfig, ChainConfigCreatePayload } from '../types/domain'

export async function getChains() {
  const { data } = await http.get<ChainConfig[]>('/api/chains')
  return data
}

export async function getChainDetail(chain: string, network: string) {
  const { data } = await http.get<ChainConfig>(`/api/chains/${chain}/${network}`)
  return data
}

export async function createChain(payload: ChainConfigCreatePayload) {
  const { data } = await http.post<ChainConfig>('/api/chains', payload)
  return data
}

export async function deleteChain(chain: string, network: string) {
  const { data } = await http.delete(`/api/chains/${chain}/${network}`)
  return data
}

export async function enableChain(chain: string, network: string) {
  const { data } = await http.patch<ChainConfig>(`/api/chains/${chain}/${network}/enable`)
  return data
}

export async function disableChain(chain: string, network: string) {
  const { data } = await http.patch<ChainConfig>(`/api/chains/${chain}/${network}/disable`)
  return data
}
