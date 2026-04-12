import { reactive, watch, type Ref } from 'vue'

import type { AlertRuleConditionPayload, AlertRuleType } from '../types'

type RuleFormLike = {
  type: AlertRuleType
  conditionJson: string
}

type UseRuleConditionSyncOptions = {
  form: RuleFormLike
  parsedConditionPayload: Ref<AlertRuleConditionPayload | null>
  parseError: Ref<string>
  isPriceThresholdRule: Ref<boolean>
  isAmountRule: Ref<boolean>
}

export function useRuleConditionSync(options: UseRuleConditionSyncOptions) {
  const {
    form,
    parsedConditionPayload,
    parseError,
    isPriceThresholdRule,
    isAmountRule,
  } = options

  const priceThresholdFields = reactive({
    symbol: 'BTC-USDT',
    op: 'gte',
    threshold: '100000',
    cooldownSec: '300',
  })

  const amountFields = reactive({
    chain: 'ETH',
    network: 'sepolia',
    tokenType: 'ETH',
    op: 'gte',
    threshold: '100',
    unit: 'wei',
    cooldownSec: '300',
  })

  const operatorOptions = [
    { label: 'GTE', value: 'gte' },
    { label: 'GT', value: 'gt' },
    { label: 'LTE', value: 'lte' },
    { label: 'LT', value: 'lt' },
  ] as const

  function syncPriceThresholdFieldsFromJson() {
    if (!isPriceThresholdRule.value || !parsedConditionPayload.value) {
      return
    }

    const condition = parsedConditionPayload.value.condition as Record<string, unknown>

    priceThresholdFields.symbol =
      typeof condition.symbol === 'string' && condition.symbol ? condition.symbol : 'BTC-USDT'
    priceThresholdFields.op =
      typeof condition.op === 'string' && condition.op ? condition.op : 'gte'
    priceThresholdFields.threshold =
      typeof condition.threshold === 'string' || typeof condition.threshold === 'number'
        ? String(condition.threshold)
        : '100000'
    priceThresholdFields.cooldownSec =
      typeof condition.cooldownSec === 'string' || typeof condition.cooldownSec === 'number'
        ? String(condition.cooldownSec)
        : '300'
  }

  function updatePriceThresholdJsonFromFields() {
    if (!isPriceThresholdRule.value || parseError.value) {
      return
    }

    const nextPayload: AlertRuleConditionPayload = {
      version: 1,
      type: 'PRICE',
      condition: {
        symbol: priceThresholdFields.symbol || 'BTC-USDT',
        op: priceThresholdFields.op || 'gte',
        threshold: priceThresholdFields.threshold || '100000',
        cooldownSec: Number(priceThresholdFields.cooldownSec) || 300,
      },
    }

    const nextJson = JSON.stringify(nextPayload, null, 2)

    if (form.conditionJson !== nextJson) {
      form.conditionJson = nextJson
    }
  }

  function syncAmountFieldsFromJson() {
    if (!isAmountRule.value || !parsedConditionPayload.value) {
      return
    }

    const condition = parsedConditionPayload.value.condition as Record<string, unknown>

    amountFields.chain =
      typeof condition.chain === 'string' && condition.chain ? condition.chain : 'ETH'
    amountFields.network =
      typeof condition.network === 'string' && condition.network ? condition.network : 'sepolia'
    amountFields.tokenType =
      typeof condition.tokenType === 'string' && condition.tokenType ? condition.tokenType : 'ETH'
    amountFields.op = typeof condition.op === 'string' && condition.op ? condition.op : 'gte'
    amountFields.threshold =
      typeof condition.threshold === 'string' || typeof condition.threshold === 'number'
        ? String(condition.threshold)
        : '100'
    amountFields.unit =
      typeof condition.unit === 'string' && condition.unit ? condition.unit : 'wei'
    amountFields.cooldownSec =
      typeof condition.cooldownSec === 'string' || typeof condition.cooldownSec === 'number'
        ? String(condition.cooldownSec)
        : '300'
  }

  function updateAmountJsonFromFields() {
    if (!isAmountRule.value || parseError.value) {
      return
    }

    const nextPayload: AlertRuleConditionPayload = {
      version: 1,
      type: 'AMOUNT',
      condition: {
        chain: amountFields.chain || 'ETH',
        network: amountFields.network || 'sepolia',
        tokenType: amountFields.tokenType || 'ETH',
        op: amountFields.op || 'gte',
        threshold: amountFields.threshold || '100',
        unit: amountFields.unit || 'wei',
        cooldownSec: Number(amountFields.cooldownSec) || 300,
      },
    }

    const nextJson = JSON.stringify(nextPayload, null, 2)

    if (form.conditionJson !== nextJson) {
      form.conditionJson = nextJson
    }
  }

  watch(
    () => form.conditionJson,
    () => {
      syncPriceThresholdFieldsFromJson()
      syncAmountFieldsFromJson()
    },
    { immediate: true },
  )

  watch(
    () => [
      priceThresholdFields.symbol,
      priceThresholdFields.op,
      priceThresholdFields.threshold,
      priceThresholdFields.cooldownSec,
    ],
    () => {
      updatePriceThresholdJsonFromFields()
    },
  )

  watch(
    () => [
      amountFields.chain,
      amountFields.network,
      amountFields.tokenType,
      amountFields.op,
      amountFields.threshold,
      amountFields.unit,
      amountFields.cooldownSec,
    ],
    () => {
      updateAmountJsonFromFields()
    },
  )

  return {
    priceThresholdFields,
    amountFields,
    operatorOptions,
  }
}
