import { apiGet } from './core/http'
import { adaptSpringPage } from './core/pagination'

import type { EventItem, EventListParams, EventTransferListParams } from '../types/domain'
import type { PageResponse } from '../types/api'

export async function getEvents(params?: EventListParams) {
  const page = await apiGet<PageResponse<EventItem>>('/api/events', { params })
  return adaptSpringPage<EventItem>(page)
}

export async function getEventTransfers(
  params?: EventTransferListParams,
  options?: { signal?: AbortSignal },
) {
  const page = await apiGet<PageResponse<EventItem>>('/api/events/transfers', { params, signal: options?.signal })
  return adaptSpringPage<EventItem>(page)
}
