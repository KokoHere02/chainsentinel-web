export const API_BASE_URL =
import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8080'

function toWebSocketBaseUrl(value: string) {
  if (value.startsWith('https://')) {
    return value.replace(/^https:\/\//, 'wss://')
  }

  if (value.startsWith('http://')) {
    return value.replace(/^http:\/\//, 'ws://')
  }

  return value
}

export const WS_BASE_URL =
  import.meta.env.VITE_WS_BASE_URL?.trim() || toWebSocketBaseUrl(API_BASE_URL)
