import { WS_BASE_URL } from './config'

type Nullable<T> = T | null
type Timer = ReturnType<typeof window.setTimeout>

export interface WebSocketClientOptions {
  path?: string
  url?: string
  protocols?: string | string[]
  parseJson?: boolean
  reconnect?: {
    enabled?: boolean
    retries?: number
    baseDelayMs?: number
    maxDelayMs?: number
  }
  heartbeat?: {
    enabled?: boolean
    intervalMs?: number
    payload?: string
  }
}

type WebSocketEventName = 'open' | 'close' | 'error' | 'message'

type WebSocketEventPayload = {
  open: Event
  close: CloseEvent
  error: Event
  message: unknown
}

type EventHandler<K extends WebSocketEventName> = (payload: WebSocketEventPayload[K]) => void

const DEFAULT_RECONNECT_RETRIES = Infinity
const DEFAULT_RECONNECT_BASE_DELAY_MS = 1000
const DEFAULT_RECONNECT_MAX_DELAY_MS = 10000
const DEFAULT_HEARTBEAT_INTERVAL_MS = 30000
const DEFAULT_HEARTBEAT_PAYLOAD = '{"type":"ping"}'

function normalizePath(path?: string) {
  if (!path) {
    return ''
  }

  return path.startsWith('/') ? path : `/${path}`
}

function computeSocketUrl(options: WebSocketClientOptions) {
  if (options.url?.trim()) {
    return options.url.trim()
  }

  return `${WS_BASE_URL}${normalizePath(options.path)}`
}

export function createWebSocketClient(options: WebSocketClientOptions = {}) {
  let socket: Nullable<WebSocket> = null
  let manualDisconnect = false
  let reconnectAttempt = 0
  let reconnectTimer: Nullable<Timer> = null
  let heartbeatTimer: Nullable<Timer> = null
  const handlers: {
    [K in WebSocketEventName]: Set<EventHandler<K>>
  } = {
    open: new Set(),
    close: new Set(),
    error: new Set(),
    message: new Set(),
  }

  const parseJson = options.parseJson ?? true
  const reconnectEnabled = options.reconnect?.enabled ?? true
  const reconnectRetries = options.reconnect?.retries ?? DEFAULT_RECONNECT_RETRIES
  const reconnectBaseDelayMs = options.reconnect?.baseDelayMs ?? DEFAULT_RECONNECT_BASE_DELAY_MS
  const reconnectMaxDelayMs = options.reconnect?.maxDelayMs ?? DEFAULT_RECONNECT_MAX_DELAY_MS
  const heartbeatEnabled = options.heartbeat?.enabled ?? false
  const heartbeatIntervalMs = options.heartbeat?.intervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS
  const heartbeatPayload = options.heartbeat?.payload ?? DEFAULT_HEARTBEAT_PAYLOAD

  function clearReconnectTimer() {
    if (reconnectTimer) {
      window.clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
  }

  function clearHeartbeatTimer() {
    if (heartbeatTimer) {
      window.clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
  }

  function emit<K extends WebSocketEventName>(eventName: K, payload: WebSocketEventPayload[K]) {
    handlers[eventName].forEach((handler) => {
      handler(payload)
    })
  }

  function startHeartbeat() {
    if (!heartbeatEnabled) {
      return
    }

    clearHeartbeatTimer()
    heartbeatTimer = window.setInterval(() => {
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        return
      }
      socket.send(heartbeatPayload)
    }, heartbeatIntervalMs)
  }

  function scheduleReconnect() {
    if (!reconnectEnabled || manualDisconnect) {
      return
    }

    if (reconnectAttempt >= reconnectRetries) {
      return
    }

    reconnectAttempt += 1
    const delay = Math.min(reconnectBaseDelayMs * 2 ** (reconnectAttempt - 1), reconnectMaxDelayMs)
    clearReconnectTimer()
    reconnectTimer = window.setTimeout(() => {
      connect()
    }, delay)
  }

  function connect() {
    clearReconnectTimer()
    clearHeartbeatTimer()
    manualDisconnect = false

    const url = computeSocketUrl(options)
    socket = new WebSocket(url, options.protocols)

    socket.addEventListener('open', (event) => {
      reconnectAttempt = 0
      startHeartbeat()
      emit('open', event)
    })

    socket.addEventListener('close', (event) => {
      clearHeartbeatTimer()
      emit('close', event)
      scheduleReconnect()
    })

    socket.addEventListener('error', (event) => {
      emit('error', event)
    })

    socket.addEventListener('message', (event) => {
      if (!parseJson) {
        emit('message', event.data)
        return
      }

      try {
        const parsed = JSON.parse(String(event.data))
        emit('message', parsed)
      } catch {
        emit('message', event.data)
      }
    })
  }

  function disconnect(code?: number, reason?: string) {
    manualDisconnect = true
    clearReconnectTimer()
    clearHeartbeatTimer()

    if (socket && socket.readyState !== WebSocket.CLOSED) {
      socket.close(code, reason)
    }
  }

  function sendRaw(payload: string) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return false
    }
    socket.send(payload)
    return true
  }

  function sendJson(payload: unknown) {
    return sendRaw(JSON.stringify(payload))
  }

  function on<K extends WebSocketEventName>(eventName: K, handler: EventHandler<K>) {
    handlers[eventName].add(handler)
    return () => {
      handlers[eventName].delete(handler)
    }
  }

  function getReadyState() {
    return socket?.readyState ?? WebSocket.CLOSED
  }

  return {
    connect,
    disconnect,
    sendRaw,
    sendJson,
    on,
    getReadyState,
  }
}
