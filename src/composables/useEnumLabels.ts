import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { AlertSeverity, EventStatus, TokenType } from '../types'

export function useEnumLabels() {
  const { t } = useI18n()

  const alertRuleTypeLabels = computed<Record<string, string>>(() => {
    const eventLabel = t('enums.ruleType.event')
    const priceLabel = t('enums.ruleType.price')

    return {
      EVENT: eventLabel,
      PRICE_THRESHOLD: priceLabel,
      // Backward-compatible aliases from historical rule types.
      PRICE: priceLabel,
      ADDRESS: eventLabel,
      AMOUNT: eventLabel,
      FREQUENCY: eventLabel,
    }
  })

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
