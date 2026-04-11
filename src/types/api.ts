export interface ApiErrorResponse {
  timestamp: string
  status: number
  error: string
  code: string
  message: string
  path: string
  details: string[]
}

export interface PageResponse<T> {
  content: T[]
  page: {
    number: number
    size: number
    totalElements: number
    totalPages: number
  }
}

export interface TablePageResult<T> {
  list: T[]
  page: number
  size: number
  total: number
  totalPages: number
}
