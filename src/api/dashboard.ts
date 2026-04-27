import { apiGet } from './core/http'

import type {
  DashboardAlertsRecentItem,
  DashboardAlertsSummary,
  DashboardBackfillSummaryQueryParams,
  DashboardBackfillSummaryResponse,
  DashboardBackfillTasksQueryParams,
  DashboardBackfillTasksResponse,
  DashboardHealthSummary,
  DashboardMonitoringTreeQueryParams,
  DashboardOverview,
  DashboardPriceSummaryItem,
  DashboardPriceSummaryQueryParams,
  DashboardPriceTrendItem,
  DashboardPriceTrendQueryParams,
  MonitorTreeAddressNode,
} from '../types/domain'

export async function getDashboardOverview() {
  return apiGet<DashboardOverview>('/api/dashboard/overview')
}

export async function getDashboardPriceSummary(params?: DashboardPriceSummaryQueryParams) {
  return apiGet<DashboardPriceSummaryItem[]>('/api/dashboard/price/summary', { params })
}

export async function getDashboardPriceTrend(params: DashboardPriceTrendQueryParams) {
  return apiGet<DashboardPriceTrendItem[]>('/api/dashboard/price/trend', { params })
}

export async function getDashboardBackfillSummary(params?: DashboardBackfillSummaryQueryParams) {
  return apiGet<DashboardBackfillSummaryResponse>('/api/dashboard/backfill/summary', { params })
}

export async function getDashboardBackfillTasks(params?: DashboardBackfillTasksQueryParams) {
  return apiGet<DashboardBackfillTasksResponse>('/api/dashboard/backfill/tasks', { params })
}

export async function getDashboardAlertsSummary(params?: {
  from?: number
  to?: number
  bucketSec?: number
  topRules?: number
}) {
  return apiGet<DashboardAlertsSummary>('/api/dashboard/alerts/summary', { params })
}

export async function getDashboardAlertsRecent(params?: { limit?: number }) {
  return apiGet<DashboardAlertsRecentItem[]>('/api/dashboard/alerts/recent', { params })
}

export async function getDashboardHealth() {
  return apiGet<DashboardHealthSummary>('/api/dashboard/health')
}

export async function getDashboardMonitoringTree(params?: DashboardMonitoringTreeQueryParams) {
  return apiGet<MonitorTreeAddressNode[]>('/api/dashboard/monitoring/tree', { params })
}
