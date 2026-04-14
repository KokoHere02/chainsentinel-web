import axios from 'axios'

import { API_BASE_URL } from './config'

import type { ApiErrorResponse } from '../../types/api'
import type { AxiosError, InternalAxiosRequestConfig } from 'axios'

type HttpError = AxiosError & {
  apiMessage?: string
  apiCode?: string
  apiDetails?: string[]
}

type RetryConfig = InternalAxiosRequestConfig & {
  __retryCount?: number
  retry?: {
    enabled?: boolean
    retries?: number
    baseDelayMs?: number
  }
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
  const isRetryableStatus = status ? RETRYABLE_STATUS_CODES.has(status) : false

  if (!enabled || method !== 'GET') {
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

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
})

http.interceptors.response.use((response) => response, async (error: AxiosError<ApiErrorResponse>) => {
  const config = (error.config || {}) as RetryConfig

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
