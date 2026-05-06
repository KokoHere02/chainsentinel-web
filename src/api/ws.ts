import { createWebSocketClient } from './core/websocket'

export interface PriceWsMessage {
  provider: string
  instId: string
  base: string
  quote: string
  price: number | string
  ts: number
}

export interface PriceMarketDepthWsMessage {
  type: 'depth_snapshot' | 'depth'
  data: {
    provider: string
    instId: string
    ts: number
    asks: Array<{
      price: number | string
      size: number | string
      orderCount?: number | null
    }>
    bids: Array<{
      price: number | string
      size: number | string
      orderCount?: number | null
    }>
  }
}

export interface PriceMarketTradeWsItem {
  provider: string
  instId: string
  tradeId: string
  price: number | string
  size: number | string
  side: 'buy' | 'sell' | string
  ts: number
}

export interface PriceMarketTradeWsMessage {
  type: 'trade_snapshot'
  data: PriceMarketTradeWsItem[]
}

export interface PriceMarketTradeSingleWsMessage {
  type: 'trade'
  data: PriceMarketTradeWsItem
}

export interface PriceMarketStatusWsMessage {
  type: 'subscribed' | 'unsubscribed' | 'error'
  instId?: string
  channels?: string[]
  message?: string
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

export function createPriceMarketWebSocketClient() {
  return createWebSocketClient({
    path: '/ws/price-market',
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
