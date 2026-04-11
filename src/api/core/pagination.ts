import type { PageResponse, TablePageResult } from '../../types/api'

export function adaptSpringPage<T>(page: PageResponse<T>): TablePageResult<T> {
  return {
    list: page.content,
    page: page.page.number,
    size: page.page.size,
    total: page.page.totalElements,
    totalPages: page.page.totalPages,
  }
}
