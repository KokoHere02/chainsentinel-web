export type DashboardTrendPoint = {
  hour: string
  alerts: number
  critical: number
}

export type DashboardChannelStatus = {
  label: string
  value: string
  hint: string
  tone: string
  dot: string
}

export type DashboardRecentEvent = {
  time: string
  title: string
  detail: string
  tone: string
  toneLabel: string
}

export type DashboardRuleCoverage = {
  label: string
  value: number
  tone: string
}

export const dashboardTrendPoints: DashboardTrendPoint[] = [
  { hour: '00:00', alerts: 18, critical: 2 },
  { hour: '03:00', alerts: 26, critical: 3 },
  { hour: '06:00', alerts: 22, critical: 2 },
  { hour: '09:00', alerts: 41, critical: 6 },
  { hour: '12:00', alerts: 58, critical: 7 },
  { hour: '15:00', alerts: 49, critical: 5 },
  { hour: '18:00', alerts: 63, critical: 8 },
  { hour: '21:00', alerts: 37, critical: 4 },
]

export const dashboardChannelStatuses: DashboardChannelStatus[] = [
  {
    label: 'dashboard.channelWebhook',
    value: 'dashboard.channelWebhookValue',
    hint: 'dashboard.channelWebhookHint',
    tone: 'text-emerald-600',
    dot: 'bg-emerald-500',
  },
  {
    label: 'dashboard.channelScanner',
    value: 'dashboard.channelScannerValue',
    hint: 'dashboard.channelScannerHint',
    tone: 'text-sky-600',
    dot: 'bg-sky-500',
  },
  {
    label: 'dashboard.channelQueue',
    value: 'dashboard.channelQueueValue',
    hint: 'dashboard.channelQueueHint',
    tone: 'text-amber-600',
    dot: 'bg-amber-500',
  },
  {
    label: 'dashboard.channelRpc',
    value: 'dashboard.channelRpcValue',
    hint: 'dashboard.channelRpcHint',
    tone: 'text-teal-600',
    dot: 'bg-teal-500',
  },
]

export const dashboardRecentEvents: DashboardRecentEvent[] = [
  {
    time: '09:42',
    title: 'dashboard.eventSpikeTitle',
    detail: 'dashboard.eventSpikeDetail',
    tone: 'border-rose-500/20 bg-rose-500/10 text-rose-600',
    toneLabel: 'dashboard.eventToneCritical',
  },
  {
    time: '09:18',
    title: 'dashboard.eventTemplateTitle',
    detail: 'dashboard.eventTemplateDetail',
    tone: 'border-sky-500/20 bg-sky-500/10 text-sky-600',
    toneLabel: 'dashboard.eventToneInfo',
  },
  {
    time: '08:53',
    title: 'dashboard.eventRetryTitle',
    detail: 'dashboard.eventRetryDetail',
    tone: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600',
    toneLabel: 'dashboard.eventToneResolved',
  },
]

export const dashboardRuleCoverage: DashboardRuleCoverage[] = [
  { label: 'dashboard.coverageAddress', value: 34, tone: 'bg-sky-500' },
  { label: 'dashboard.coverageAmount', value: 27, tone: 'bg-teal-500' },
  { label: 'dashboard.coveragePrice', value: 19, tone: 'bg-amber-500' },
  { label: 'dashboard.coverageFrequency', value: 11, tone: 'bg-rose-500' },
]
