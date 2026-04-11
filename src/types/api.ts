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
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

export interface TablePageResult<T> {
  list: T[]
  page: number
  size: number
  total: number
  totalPages: number
  first: boolean
  last: boolean
}
