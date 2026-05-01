import axios from 'axios'

import { API_BASE_URL } from './config'
import {
  clearStoredAuthSession,
  getStoredAccessToken,
  readStoredAuthSessionWithMode,
  writeStoredAuthSession,
} from '../../utils/authSession'

import type { ApiErrorResponse } from '../../types/api'
import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios'

type HttpError = AxiosError & {
  apiMessage?: string
  apiCode?: string
  apiDetails?: string[]
}

type RetryConfig = InternalAxiosRequestConfig & {
  __retryCount?: number
  __isAuthRefreshRequest?: boolean
  __skipAuthRefresh?: boolean
  __hasRetriedAfterRefresh?: boolean
  retry?: {
    enabled?: boolean
    retries?: number
    baseDelayMs?: number
  }
}

export type HttpRequestConfig = AxiosRequestConfig & {
  __isAuthRefreshRequest?: boolean
  __skipAuthRefresh?: boolean
  __hasRetriedAfterRefresh?: boolean
  __retryCount?: number
  retry?: {
    enabled?: boolean
    retries?: number
    baseDelayMs?: number
  }
}

type RefreshResponse = {
  accessToken: string
  refreshToken: string
  tokenType: string
  userId: number
  username: string
  roles: string[]
}

type ApiResponseEnvelope<T> = {
  success?: boolean
  error?: boolean | string
  message?: string
  data?: T
}

const DEFAULT_TIMEOUT_MS = 15000
const DEFAULT_RETRY_COUNT = 2
const DEFAULT_RETRY_BASE_DELAY_MS = 300
const RETRYABLE_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504])

function sleep(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function normalizeHttpErrorMessage(error: AxiosError<ApiErrorResponse>) {
  const data = error.response?.data
  const status = error.response?.status

  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message
  }

  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please try again.'
  }

  if (!error.response) {
    return 'Network connection failed. Please check your network and retry.'
  }

  if (status === 429) {
    return 'Too many requests. Please retry later.'
  }

  if (status && status >= 500) {
    return 'Server is temporarily unavailable. Please retry shortly.'
  }

  return error.message || 'Request failed'
}

function shouldRetry(error: AxiosError<ApiErrorResponse>) {
  const config = (error.config || {}) as RetryConfig
  const retryConfig = config.retry
  const enabled = retryConfig?.enabled ?? true
  const retries = retryConfig?.retries ?? DEFAULT_RETRY_COUNT
  const method = config.method?.toUpperCase()
  const retryCount = config.__retryCount ?? 0
  const status = error.response?.status
  const isNetworkError = !error.response
  const isTimeout = error.code === 'ECONNABORTED'
  const isCanceled = error.code === 'ERR_CANCELED'
  const isRetryableStatus = status ? RETRYABLE_STATUS_CODES.has(status) : false

  if (!enabled || method !== 'GET') {
    return false
  }

  if (isCanceled) {
    return false
  }

  if (retryCount >= retries) {
    return false
  }

  return isNetworkError || isTimeout || isRetryableStatus
}

function getRetryDelayMs(config: RetryConfig) {
  const retryCount = config.__retryCount ?? 0
  const baseDelayMs = config.retry?.baseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS
  return baseDelayMs * 2 ** retryCount
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isApiResponseEnvelope<T>(value: unknown): value is ApiResponseEnvelope<T> {
  if (!isPlainObject(value)) {
    return false
  }

  return (
    'success' in value ||
    'error' in value ||
    ('data' in value && ('message' in value || 'code' in value || 'status' in value))
  )
}

function getEnvelopeMessage(envelope: ApiResponseEnvelope<unknown>) {
  if (typeof envelope.message === 'string' && envelope.message.trim()) {
    return envelope.message
  }

  if (typeof envelope.error === 'string' && envelope.error.trim()) {
    return envelope.error
  }

  return ''
}

export function unwrapResponseData<T>(payload: unknown): T {
  if (!isApiResponseEnvelope<T>(payload)) {
    return payload as T
  }

  const isFailed = payload.success === false || payload.error === true || typeof payload.error === 'string'
  if (isFailed) {
    throw new Error(getEnvelopeMessage(payload) || 'Request failed')
  }

  if ('data' in payload) {
    return payload.data as T
  }

  return payload as T
}

async function requestAndUnwrap<T>(request: () => Promise<{ data: unknown }>) {
  const response = await request()
  return unwrapResponseData<T>(response.data)
}

export function apiGet<T>(url: string, config?: HttpRequestConfig) {
  return requestAndUnwrap<T>(() => http.get(url, config))
}

export function apiPost<T>(
  url: string,
  payload?: unknown,
  config?: HttpRequestConfig,
) {
  return requestAndUnwrap<T>(() => http.post(url, payload, config))
}

export function apiPut<T>(
  url: string,
  payload?: unknown,
  config?: HttpRequestConfig,
) {
  return requestAndUnwrap<T>(() => http.put(url, payload, config))
}

export function apiPatch<T>(
  url: string,
  payload?: unknown,
  config?: HttpRequestConfig,
) {
  return requestAndUnwrap<T>(() => http.patch(url, payload, config))
}

export function apiDelete<T>(url: string, config?: HttpRequestConfig) {
  return requestAndUnwrap<T>(() => http.delete(url, config))
}

export function getApiErrorMessage(error: unknown, fallbackMessage: string) {
  if (typeof error === 'object' && error !== null && 'apiMessage' in error) {
    const apiMessage = (error as { apiMessage?: unknown }).apiMessage
    if (typeof apiMessage === 'string' && apiMessage.trim()) {
      return apiMessage
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message
  }

  return fallbackMessage
}

export function isAbortError(error: unknown) {
  if (!error || typeof error !== 'object') {
    return false
  }

  const code = (error as { code?: unknown }).code
  return code === 'ERR_CANCELED'
}

type ExecuteApiOptions<T> = {
  request: () => Promise<T>
  fallbackMessage: string
  onSuccess?: (data: T) => void | Promise<void>
  onError?: (message: string, error: unknown) => void | Promise<void>
  onFinally?: () => void | Promise<void>
}

export async function executeApi<T>(options: ExecuteApiOptions<T>) {
  try {
    const data = await options.request()
    await options.onSuccess?.(data)
    return data
  } catch (error) {
    if (isAbortError(error)) {
      return null
    }
    const message = getApiErrorMessage(error, options.fallbackMessage)
    await options.onError?.(message, error)
    return null
  } finally {
    await options.onFinally?.()
  }
}

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
})

let refreshSessionPromise: Promise<RefreshResponse | null> | null = null

function isAuthRequest(url?: string) {
  return Boolean(url?.includes('/api/auth/'))
}

async function refreshAccessToken() {
  const currentSessionRecord = readStoredAuthSessionWithMode()
  const currentSession = currentSessionRecord?.session || null
  const refreshToken = currentSession?.refreshToken || ''
  if (!currentSession || !refreshToken) {
    clearStoredAuthSession()
    return null
  }

  if (!refreshSessionPromise) {
    refreshSessionPromise = http
      .post(
        '/api/auth/refresh',
        { refreshToken },
        {
          retry: { enabled: false },
          __isAuthRefreshRequest: true,
          __skipAuthRefresh: true,
        } as RetryConfig,
      )
      .then((response) => {
        const nextSession = unwrapResponseData<RefreshResponse>(response.data)
        writeStoredAuthSession(nextSession, currentSessionRecord?.mode !== 'session')
        return nextSession
      })
      .catch(() => {
        clearStoredAuthSession()
        return null
      })
      .finally(() => {
        refreshSessionPromise = null
      })
  }

  return refreshSessionPromise
}

http.interceptors.request.use((config) => {
  const accessToken = getStoredAccessToken()
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  } else {
    config.headers.delete?.('Authorization')
  }

  return config
})

http.interceptors.response.use((response) => response, async (error: AxiosError<ApiErrorResponse>) => {
  const config = (error.config || {}) as RetryConfig

  if (
    error.response?.status === 401 &&
    !config.__skipAuthRefresh &&
    !config.__isAuthRefreshRequest &&
    !config.__hasRetriedAfterRefresh &&
    !isAuthRequest(config.url)
  ) {
    const nextSession = await refreshAccessToken()

    if (nextSession) {
      config.__hasRetriedAfterRefresh = true
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${nextSession.accessToken}`
      return http.request(config)
    }
  }

  if (shouldRetry(error)) {
    config.__retryCount = (config.__retryCount ?? 0) + 1
    const delay = getRetryDelayMs(config)
    await sleep(delay)
    return http.request(config)
  }

  const responseData = error.response?.data
  const normalizedError = error as HttpError

  normalizedError.apiMessage = normalizeHttpErrorMessage(error)
  normalizedError.apiCode = responseData?.code
  normalizedError.apiDetails = responseData?.details || []
  normalizedError.message = normalizedError.apiMessage

  return Promise.reject(normalizedError)
})
