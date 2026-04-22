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
  isPriceRule: Ref<boolean>
}

type EventConditionRow = {
  key: number
  field: string
  op: string
  valueInput: string
}

const eventArrayOperators = new Set(['in', 'not_in'])

function asObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  return value as Record<string, unknown>
}

export function useRuleConditionSync(options: UseRuleConditionSyncOptions) {
  const {
    form,
    parsedConditionPayload,
    parseError,
    isPriceRule,
  } = options

  const priceThresholdFields = reactive({
    symbol: 'BTC-USDT',
    op: 'gte',
    threshold: '100000',
    cooldownSec: '300',
  })

  const operatorOptions = [
    { label: 'GTE', value: 'gte' },
    { label: 'GT', value: 'gt' },
    { label: 'LTE', value: 'lte' },
    { label: 'LT', value: 'lt' },
  ] as const
  const eventOperatorOptions: Array<{ label: string; value: string }> = [
    { label: 'EQ', value: 'eq' },
    { label: 'NE', value: 'ne' },
    { label: 'GT', value: 'gt' },
    { label: 'GTE', value: 'gte' },
    { label: 'LT', value: 'lt' },
    { label: 'LTE', value: 'lte' },
    { label: 'IN', value: 'in' },
    { label: 'NOT_IN', value: 'not_in' },
  ]
  const eventConditionRows = reactive<EventConditionRow[]>([])
  let eventRowKeySeed = 1
  let syncingEventFromJson = false

  function syncPriceThresholdFieldsFromJson() {
    if (!isPriceRule.value || !parsedConditionPayload.value) {
      return
    }

    const condition = asObject(parsedConditionPayload.value.condition) ?? {}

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
    if (!isPriceRule.value || parseError.value) {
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

  function createDefaultEventRow(): EventConditionRow {
    return {
      key: eventRowKeySeed++,
      field: 'chain',
      op: 'eq',
      valueInput: 'ETH',
    }
  }

  function normalizeEventValueInput(value: unknown) {
    if (Array.isArray(value)) {
      return value
        .map((item) => (typeof item === 'string' ? item.trim() : String(item)))
        .filter(Boolean)
        .join(', ')
    }

    if (value === undefined || value === null) {
      return ''
    }

    return String(value)
  }

  function syncEventRowsFromJson() {
    if (isPriceRule.value || !parsedConditionPayload.value) {
      return
    }

    const condition = asObject(parsedConditionPayload.value.condition) ?? {}
    const all = Array.isArray(condition.all) ? condition.all : []
    const nextRows = all
      .map((item) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
          return null
        }

        const row = item as Record<string, unknown>
        const field = typeof row.field === 'string' && row.field ? row.field : 'chain'
        const op = typeof row.op === 'string' && row.op ? row.op : 'eq'

        return {
          key: eventRowKeySeed++,
          field,
          op,
          valueInput: normalizeEventValueInput(row.value),
        } satisfies EventConditionRow
      })
      .filter((row): row is EventConditionRow => Boolean(row))

    syncingEventFromJson = true
    eventConditionRows.splice(0, eventConditionRows.length, ...(nextRows.length > 0 ? nextRows : [createDefaultEventRow()]))
    syncingEventFromJson = false
  }

  function toEventRowValue(row: EventConditionRow): string | string[] {
    if (eventArrayOperators.has(row.op)) {
      return row.valueInput
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    }

    return row.valueInput
  }

  function updateEventJsonFromRows() {
    if (isPriceRule.value || syncingEventFromJson) {
      return
    }

    const rows = eventConditionRows.length > 0 ? eventConditionRows : [createDefaultEventRow()]
    const payload: AlertRuleConditionPayload = {
      version: 1,
      type: 'EVENT',
      condition: {
        all: rows.map((row) => ({
          field: row.field || 'chain',
          op: row.op || 'eq',
          value: toEventRowValue(row),
        })),
      },
    }

    const nextJson = JSON.stringify(payload, null, 2)
    if (form.conditionJson !== nextJson) {
      form.conditionJson = nextJson
    }
  }

  function addEventCondition() {
    eventConditionRows.push({
      key: eventRowKeySeed++,
      field: 'chain',
      op: 'eq',
      valueInput: '',
    })
  }

  function removeEventCondition(index: number) {
    if (eventConditionRows.length <= 1) {
      eventConditionRows[0] = createDefaultEventRow()
      updateEventJsonFromRows()
      return
    }

    eventConditionRows.splice(index, 1)
  }

  watch(
    () => form.conditionJson,
    () => {
      syncPriceThresholdFieldsFromJson()
      syncEventRowsFromJson()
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
    () => eventConditionRows.map((row) => `${row.field}::${row.op}::${row.valueInput}`),
    () => {
      updateEventJsonFromRows()
    },
    { deep: true },
  )

  return {
    priceThresholdFields,
    operatorOptions,
    eventOperatorOptions,
    eventConditionRows,
    addEventCondition,
    removeEventCondition,
  }
}
