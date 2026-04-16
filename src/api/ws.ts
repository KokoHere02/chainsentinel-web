import { createWebSocketClient } from './core/websocket'

export interface PriceWsMessage {
  provider: string
  instId: string
  base: string
  quote: string
  price: number | string
  ts: number
}

export function createPriceWebSocketClient() {
  return createWebSocketClient({
    path: '/ws/price',
    parseJson: true,
    reconnect: {
      enabled: true,
      retries: Infinity,
      baseDelayMs: 1000,
      maxDelayMs: 10000,
    },
    heartbeat: {
      enabled: true,
      intervalMs: 30000,
      payload: '{"type":"ping"}',
    },
  })
}
