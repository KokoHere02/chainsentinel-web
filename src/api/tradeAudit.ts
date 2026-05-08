import { apiGet } from './core/http'
import { adaptSpringPage } from './core/pagination'

import type {
  TradeAuditOrderCreateItem,
  TradeAuditOrderCreateQueryParams,
  TradeAuditOrderCreateSummary,
  TradeAuditOrderCreateTrendItem,
  TradeAuditSummaryQueryParams,
  TradeAuditTopRejectCodeItem,
  TradeAuditTrendQueryParams,
} from '../types/domain'
import type { PageResponse, TablePageResult } from '../types/api'

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function isPageResponse<T>(value: unknown): value is PageResponse<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'content' in value &&
    Array.isArray((value as { content?: unknown }).content) &&
    'page' in value
  )
}

function normalizeTradeAuditPage(
  payload: PageResponse<TradeAuditOrderCreateItem> | TradeAuditOrderCreateItem[],
  requestPage = 0,
  requestSize = 100,
): TablePageResult<TradeAuditOrderCreateItem> {
  if (Array.isArray(payload)) {
    return {
      list: payload,
      page: requestPage,
      size: requestSize,
      total: payload.length,
      totalPages: payload.length < requestSize ? requestPage + 1 : requestPage + 2,
    }
  }

  return adaptSpringPage(payload)
}

function normalizeTopRejectCodes(value: unknown): TradeAuditTopRejectCodeItem[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .map((item) => {
      if (typeof item !== 'object' || item === null) {
        return null
      }

      const rejectCodeValue =
        'rejectCode' in item && typeof item.rejectCode === 'string'
          ? item.rejectCode
          : 'code' in item && typeof item.code === 'string'
            ? item.code
            : ''

      const totalValue =
        'total' in item
          ? Number(item.total)
          : 'count' in item
            ? Number(item.count)
            : 0

      if (!rejectCodeValue) {
        return null
      }

      return {
        rejectCode: rejectCodeValue,
        total: Number.isFinite(totalValue) ? totalValue : 0,
      }
    })
    .filter((item): item is TradeAuditTopRejectCodeItem => Boolean(item))
}

export async function getTradeAuditOrderCreate(params?: TradeAuditOrderCreateQueryParams) {
  const normalizedParams = {
    ...params,
    page: clamp(Number(params?.page) || 0, 0, Number.MAX_SAFE_INTEGER),
    size: clamp(Number(params?.size) || 100, 1, 100),
  }

  const payload = await apiGet<PageResponse<TradeAuditOrderCreateItem> | TradeAuditOrderCreateItem[]>(
    '/api/admin/trade-audit/order-create',
    {
      params: normalizedParams,
      retry: { enabled: false },
    },
  )

  return normalizeTradeAuditPage(payload, normalizedParams.page, normalizedParams.size)
}

export async function getTradeAuditOrderCreateSummary(params?: TradeAuditSummaryQueryParams) {
  const normalizedParams = {
    ...params,
    top: clamp(Number(params?.top) || 10, 1, 20),
  }

  const payload = await apiGet<TradeAuditOrderCreateSummary | Record<string, unknown>>(
    '/api/admin/trade-audit/order-create/summary',
    {
      params: normalizedParams,
      retry: { enabled: false },
    },
  )

  const record = (typeof payload === 'object' && payload !== null ? payload : {}) as Record<string, unknown>

  return {
    totalCount: Number(record.totalCount) || 0,
    successCount: Number(record.successCount) || 0,
    rejectCount: Number(record.rejectCount) || 0,
    rejectRate: Number(record.rejectRate) || 0,
    topRejectCodes: normalizeTopRejectCodes(record.topRejectCodes),
  } satisfies TradeAuditOrderCreateSummary
}

export async function getTradeAuditOrderCreateTrend(params?: TradeAuditTrendQueryParams) {
  const normalizedParams = {
    ...params,
    bucketSec: clamp(Number(params?.bucketSec) || 3600, 60, 86400),
  }

  const payload = await apiGet<TradeAuditOrderCreateTrendItem[] | Record<string, unknown>>(
    '/api/admin/trade-audit/order-create/trend',
    {
      params: normalizedParams,
      retry: { enabled: false },
    },
  )

  if (Array.isArray(payload)) {
    return payload.map((item) => ({
      bucketStartTs: Number(item.bucketStartTs) || 0,
      totalCount: Number(item.totalCount) || 0,
      successCount: Number(item.successCount) || 0,
      rejectCount: Number(item.rejectCount) || 0,
      rejectRate: Number(item.rejectRate) || 0,
    }))
  }

  if (isPageResponse<TradeAuditOrderCreateTrendItem>(payload)) {
    return payload.content.map((item) => ({
      bucketStartTs: Number(item.bucketStartTs) || 0,
      totalCount: Number(item.totalCount) || 0,
      successCount: Number(item.successCount) || 0,
      rejectCount: Number(item.rejectCount) || 0,
      rejectRate: Number(item.rejectRate) || 0,
    }))
  }

  const record = payload as Record<string, unknown>
  const listCandidate = Array.isArray(record.items)
    ? record.items
    : Array.isArray(record.list)
      ? record.list
      : Array.isArray(record.records)
        ? record.records
        : []

  return listCandidate.map((item) => {
    const value = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>
    return {
      bucketStartTs: Number(value.bucketStartTs) || 0,
      totalCount: Number(value.totalCount) || 0,
      successCount: Number(value.successCount) || 0,
      rejectCount: Number(value.rejectCount) || 0,
      rejectRate: Number(value.rejectRate) || 0,
    }
  })
}
