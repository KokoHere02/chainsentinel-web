import axios from 'axios'

import { API_BASE_URL } from './config'

import type { ApiErrorResponse } from '../../types/api'

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const responseData = error.response?.data as ApiErrorResponse | undefined
    const fallbackMessage = error.message || 'Request failed'

    return Promise.reject({
      ...error,
      apiMessage: responseData?.message || fallbackMessage,
      apiCode: responseData?.code,
      apiDetails: responseData?.details || [],
    })
  },
)
