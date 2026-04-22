import { computed, type Ref } from 'vue'

import type { AlertRuleConditionPayload, AlertRuleType } from '../types'

type RuleFormLike = {
  name: string
  type: AlertRuleType
  conditionJson: string
}

type UseRuleFormValidationOptions = {
  t: (key: string) => string
  form: RuleFormLike
  strict?: Ref<boolean>
}

const priceOperatorSet = new Set(['gt', 'gte', 'lt', 'lte'])
const eventOperatorSet = new Set(['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'not_in'])
const forbiddenEventFields = new Set(['from_address', 'to_address'])

function asObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  return value as Record<string, unknown>
}

function asNonEmptyString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0
}

function asFiniteNumber(value: unknown) {
  if (typeof value === 'number') {
    return Number.isFinite(value)
  }

  if (typeof value === 'string') {
    const normalized = Number(value)
    return Number.isFinite(normalized)
  }

  return false
}

function isNonNegativeNumber(value: unknown) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0
  }

  if (typeof value === 'string') {
    const normalized = Number(value)
    return Number.isFinite(normalized) && normalized >= 0
  }

  return false
}

function isScalar(value: unknown) {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
}

function isAmountIntegerString(value: unknown) {
  return typeof value === 'string' && /^(0|[1-9]\d*)$/.test(value)
}

export function useRuleFormValidation(options: UseRuleFormValidationOptions) {
  const { t, form, strict } = options

  const parseResult = computed<{ payload: AlertRuleConditionPayload | null; parseError: string }>(
    () => {
      try {
        const payload = JSON.parse(form.conditionJson) as AlertRuleConditionPayload
        return { payload, parseError: '' }
      } catch {
        return { payload: null, parseError: t('rules.jsonInvalid') }
      }
    },
  )

  const parsedConditionPayload = computed(() => parseResult.value.payload)
  const parseError = computed(() => parseResult.value.parseError)

  const issues = computed(() => {
    const next: string[] = []
    const applyStrict = strict?.value ?? false

    if (!form.name.trim()) {
      next.push(t('rules.nameRequired'))
    }

    if (parseError.value) {
      next.push(parseError.value)
      return next
    }

    const payload = parsedConditionPayload.value
    if (!payload) {
      next.push(t('rules.validationConditionObjectInvalid'))
      return next
    }

    if (payload.version !== 1) {
      next.push(t('rules.validationVersionInvalid'))
    }

    if (!asNonEmptyString(payload.type)) {
      next.push(t('rules.validationPayloadTypeInvalid'))
    }

    const condition = asObject(payload.condition)
    if (!condition) {
      next.push(t('rules.validationConditionObjectInvalid'))
      return next
    }

    if (form.type === 'PRICE_THRESHOLD') {
      if (!asNonEmptyString(condition.symbol)) {
        next.push(t('rules.validationSymbolRequired'))
      }
      if (!asNonEmptyString(condition.op) || !priceOperatorSet.has(String(condition.op))) {
        next.push(t('rules.validationOperatorInvalid'))
      }
      if (!asFiniteNumber(condition.threshold)) {
        next.push(t('rules.validationThresholdInvalid'))
      }
      if (
        condition.cooldownSec !== undefined &&
        condition.cooldownSec !== null &&
        condition.cooldownSec !== '' &&
        (!isNonNegativeNumber(condition.cooldownSec) || Number(condition.cooldownSec) > 86400)
      ) {
        next.push(t('rules.validationCooldownInvalid'))
      }
      if (applyStrict && payload.type !== 'PRICE') {
        next.push(t('rules.validationPayloadTypeMismatch'))
      }
    }

    if (form.type === 'EVENT') {
      const all = Array.isArray(condition.all) ? condition.all : null
      if (!all || all.length === 0) {
        next.push(t('rules.validationConditionObjectInvalid'))
      } else {
        for (const item of all) {
          const row = asObject(item)
          if (!row) {
            next.push(t('rules.validationConditionObjectInvalid'))
            continue
          }

          const field = typeof row.field === 'string' ? row.field : ''
          const op = typeof row.op === 'string' ? row.op : ''
          const value = row.value

          if (!field || !op || value === undefined) {
            next.push(t('rules.validationConditionObjectInvalid'))
            continue
          }

          if (forbiddenEventFields.has(field)) {
            next.push(t('rules.validationAddressRequired'))
          }

          if (!eventOperatorSet.has(op)) {
            next.push(t('rules.validationOperatorInvalid'))
          }

          if ((op === 'in' || op === 'not_in') && !Array.isArray(value)) {
            next.push(t('rules.validationConditionObjectInvalid'))
          }

          if (op !== 'in' && op !== 'not_in' && !isScalar(value)) {
            next.push(t('rules.validationConditionObjectInvalid'))
          }

          if (field === 'amount' && !isAmountIntegerString(value)) {
            next.push(t('rules.validationThresholdInvalid'))
          }
        }
      }
      if (applyStrict && payload.type !== 'EVENT') {
        next.push(t('rules.validationPayloadTypeMismatch'))
      }
    }

    return Array.from(new Set(next))
  })

  const hasBlockingIssue = computed(() => issues.value.length > 0)

  return {
    parsedConditionPayload,
    parseError,
    issues,
    hasBlockingIssue,
  }
}
