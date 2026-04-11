import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { AlertRuleType, AlertSeverity, EventStatus, TokenType } from '../types'

export function useEnumLabels() {
  const { t } = useI18n()

  const alertRuleTypeLabels = computed<Record<AlertRuleType, string>>(() => ({
    ADDRESS: t('enums.ruleType.address'),
    AMOUNT: t('enums.ruleType.amount'),
    PRICE_THRESHOLD: t('enums.ruleType.priceThreshold'),
    FREQUENCY: t('enums.ruleType.frequency'),
  }))

  const eventStatusLabels = computed<Record<EventStatus, string>>(() => ({
    PENDING: t('enums.eventStatus.pending'),
    CONFIRMED: t('enums.eventStatus.confirmed'),
    REORGED: t('enums.eventStatus.reorged'),
  }))

  const tokenTypeLabels = computed<Record<TokenType, string>>(() => ({
    ETH: 'ETH',
    ERC20: 'ERC20',
  }))

  const alertSeverityLabels = computed<Record<AlertSeverity, string>>(() => ({
    LOW: t('enums.alertSeverity.low'),
    MEDIUM: t('enums.alertSeverity.medium'),
    HIGH: t('enums.alertSeverity.high'),
    CRITICAL: t('enums.alertSeverity.critical'),
  }))

  return {
    alertRuleTypeLabels,
    eventStatusLabels,
    tokenTypeLabels,
    alertSeverityLabels,
  }
}
