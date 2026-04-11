export const ALERT_RULE_TYPES = ['ADDRESS', 'AMOUNT', 'PRICE_THRESHOLD', 'FREQUENCY'] as const
export const EVENT_STATUSES = ['PENDING', 'CONFIRMED', 'REORGED'] as const
export const TOKEN_TYPES = ['ETH', 'ERC20'] as const
export const ALERT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const

export type AlertRuleType = (typeof ALERT_RULE_TYPES)[number]
export type EventStatus = (typeof EVENT_STATUSES)[number]
export type TokenType = (typeof TOKEN_TYPES)[number]
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number]

export const alertRuleTypeLabels: Record<AlertRuleType, string> = {
  ADDRESS: '地址规则',
  AMOUNT: '金额规则',
  PRICE_THRESHOLD: '价格阈值',
  FREQUENCY: '频率规则',
}

export const eventStatusLabels: Record<EventStatus, string> = {
  PENDING: '待确认',
  CONFIRMED: '已确认',
  REORGED: '已重组',
}

export const tokenTypeLabels: Record<TokenType, string> = {
  ETH: 'ETH',
  ERC20: 'ERC20',
}

export const alertSeverityLabels: Record<AlertSeverity, string> = {
  LOW: '低',
  MEDIUM: '中',
  HIGH: '高',
  CRITICAL: '严重',
}
