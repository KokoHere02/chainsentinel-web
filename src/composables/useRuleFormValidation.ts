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

const operatorSet = new Set(['gte', 'gt', 'lte', 'lt'])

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

    if (!Number.isInteger(payload.version) || payload.version <= 0) {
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
      if (!asNonEmptyString(condition.op) || !operatorSet.has(String(condition.op))) {
        next.push(t('rules.validationOperatorInvalid'))
      }
      if (!asFiniteNumber(condition.threshold)) {
        next.push(t('rules.validationThresholdInvalid'))
      }
      if (!isNonNegativeNumber(condition.cooldownSec)) {
        next.push(t('rules.validationCooldownInvalid'))
      }
      if (applyStrict && payload.type !== 'PRICE') {
        next.push(t('rules.validationPayloadTypeMismatch'))
      }
    }

    if (form.type === 'AMOUNT') {
      if (!asNonEmptyString(condition.chain)) {
        next.push(t('rules.validationChainRequired'))
      }
      if (!asNonEmptyString(condition.network)) {
        next.push(t('rules.validationNetworkRequired'))
      }
      if (!asNonEmptyString(condition.tokenType)) {
        next.push(t('rules.validationTokenTypeRequired'))
      }
      if (!asNonEmptyString(condition.op) || !operatorSet.has(String(condition.op))) {
        next.push(t('rules.validationOperatorInvalid'))
      }
      if (!asFiniteNumber(condition.threshold)) {
        next.push(t('rules.validationThresholdInvalid'))
      }
      if (!asNonEmptyString(condition.unit)) {
        next.push(t('rules.validationUnitRequired'))
      }
      if (!isNonNegativeNumber(condition.cooldownSec)) {
        next.push(t('rules.validationCooldownInvalid'))
      }
      if (applyStrict && payload.type !== 'AMOUNT') {
        next.push(t('rules.validationPayloadTypeMismatch'))
      }
    }

    if (form.type === 'ADDRESS') {
      if (!asNonEmptyString(condition.chain)) {
        next.push(t('rules.validationChainRequired'))
      }
      if (!asNonEmptyString(condition.network)) {
        next.push(t('rules.validationNetworkRequired'))
      }
      if (!asNonEmptyString(condition.address)) {
        next.push(t('rules.validationAddressRequired'))
      }
      if (!isNonNegativeNumber(condition.cooldownSec)) {
        next.push(t('rules.validationCooldownInvalid'))
      }
      if (applyStrict && payload.type !== 'ADDRESS') {
        next.push(t('rules.validationPayloadTypeMismatch'))
      }
    }

    if (form.type === 'FREQUENCY') {
      if (!asNonEmptyString(condition.chain)) {
        next.push(t('rules.validationChainRequired'))
      }
      if (!asNonEmptyString(condition.network)) {
        next.push(t('rules.validationNetworkRequired'))
      }
      if (!asFiniteNumber(condition.windowSec) || Number(condition.windowSec) <= 0) {
        next.push(t('rules.validationWindowInvalid'))
      }
      if (!asFiniteNumber(condition.threshold) || Number(condition.threshold) <= 0) {
        next.push(t('rules.validationThresholdInvalid'))
      }
      if (!asNonEmptyString(condition.aggregateBy)) {
        next.push(t('rules.validationAggregateByRequired'))
      }
      if (!isNonNegativeNumber(condition.cooldownSec)) {
        next.push(t('rules.validationCooldownInvalid'))
      }
      if (applyStrict && payload.type !== 'FREQUENCY') {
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
