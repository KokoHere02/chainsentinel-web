import { http } from './core/http'
import { adaptSpringPage } from './core/pagination'

import type { EventItem, EventListParams } from '../types/domain'

export async function getEvents(params?: EventListParams) {
  const { data } = await http.get('/api/events', { params })
  return adaptSpringPage<EventItem>(data)
}
