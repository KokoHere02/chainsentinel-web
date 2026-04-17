import { http } from './core/http'
import { adaptSpringPage } from './core/pagination'

import type { EventItem, EventListParams, EventTransferListParams } from '../types/domain'

export async function getEvents(params?: EventListParams) {
  const { data } = await http.get('/api/events', { params })
  return adaptSpringPage<EventItem>(data)
}

export async function getEventTransfers(params?: EventTransferListParams) {
  const { data } = await http.get('/api/events/transfers', { params })
  return adaptSpringPage<EventItem>(data)
}
