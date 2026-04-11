export const ALERT_RULE_TYPES = ['ADDRESS', 'AMOUNT', 'PRICE_THRESHOLD', 'FREQUENCY'] as const
export const EVENT_STATUSES = ['PENDING', 'CONFIRMED', 'REORGED'] as const
export const TOKEN_TYPES = ['ETH', 'ERC20'] as const
export const ALERT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const

export type AlertRuleType = (typeof ALERT_RULE_TYPES)[number]
export type EventStatus = (typeof EVENT_STATUSES)[number]
export type TokenType = (typeof TOKEN_TYPES)[number]
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number]
