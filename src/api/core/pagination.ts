import type { PageResponse, TablePageResult } from '../../types/api'

export function adaptSpringPage<T>(page: PageResponse<T>): TablePageResult<T> {
  return {
    list: page.content,
    page: page.number,
    size: page.size,
    total: page.totalElements,
    totalPages: page.totalPages,
    first: page.first,
    last: page.last,
  }
}
