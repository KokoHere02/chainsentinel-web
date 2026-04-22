import { onBeforeUnmount, watch, type Ref } from 'vue'

import type { AlertRuleSeverity, AlertRuleType } from '../types'

type RuleFormLike = {
  name: string
  type: AlertRuleType
  severity: AlertRuleSeverity
  enabled: boolean
  conditionJson: string
}

type RuleFormDraftPayload = {
  name: string
  type: AlertRuleType
  severity: AlertRuleSeverity
  enabled: boolean
  conditionJson: string
  updatedAt: number
}

type UseRuleFormDraftOptions = {
  form: RuleFormLike
  isEditMode: Ref<boolean>
  storageKey?: string
}

const defaultStorageKey = 'chainsentinel.rules.formDraft.v1'

function normalizeAlertRuleType(value: unknown): AlertRuleType | null {
  if (value === 'EVENT') return 'EVENT'
  if (value === 'PRICE_THRESHOLD' || value === 'PRICE') return 'PRICE_THRESHOLD'
  return null
}

function isAlertRuleSeverity(value: unknown): value is AlertRuleSeverity {
  return (
    value === 'LOW' ||
    value === 'MEDIUM' ||
    value === 'HIGH' ||
    value === 'CRITICAL'
  )
}

function parseDraft(raw: string | null): RuleFormDraftPayload | null {
  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as Partial<RuleFormDraftPayload>
    const normalizedType = normalizeAlertRuleType(parsed.type)
    if (
      typeof parsed.name === 'string' &&
      normalizedType &&
      isAlertRuleSeverity(parsed.severity) &&
      typeof parsed.enabled === 'boolean' &&
      typeof parsed.conditionJson === 'string' &&
      typeof parsed.updatedAt === 'number'
    ) {
      return {
        ...(parsed as RuleFormDraftPayload),
        type: normalizedType,
      }
    }
  } catch {
    // ignore invalid draft payload
  }

  return null
}

export function useRuleFormDraft(options: UseRuleFormDraftOptions) {
  const { form, isEditMode, storageKey = defaultStorageKey } = options
  let persistTimer: ReturnType<typeof setTimeout> | null = null

  function clearTimer() {
    if (persistTimer) {
      clearTimeout(persistTimer)
      persistTimer = null
    }
  }

  function clearDraft() {
    if (typeof window === 'undefined') {
      return
    }

    clearTimer()
    window.localStorage.removeItem(storageKey)
  }

  function restoreDraftIfAny() {
    if (typeof window === 'undefined' || isEditMode.value) {
      return false
    }

    const draft = parseDraft(window.localStorage.getItem(storageKey))
    if (!draft) {
      return false
    }

    form.name = draft.name
    form.type = draft.type
    form.severity = draft.severity
    form.enabled = draft.enabled
    form.conditionJson = draft.conditionJson
    return true
  }

  watch(
    () => [
      isEditMode.value,
      form.name,
      form.type,
      form.severity,
      form.enabled,
      form.conditionJson,
    ],
    () => {
      if (typeof window === 'undefined') {
        return
      }

      if (isEditMode.value) {
        clearDraft()
        return
      }

      clearTimer()
      persistTimer = window.setTimeout(() => {
        const payload: RuleFormDraftPayload = {
          name: form.name,
          type: form.type,
          severity: form.severity,
          enabled: form.enabled,
          conditionJson: form.conditionJson,
          updatedAt: Date.now(),
        }
        window.localStorage.setItem(storageKey, JSON.stringify(payload))
      }, 220)
    },
  )

  onBeforeUnmount(() => {
    clearTimer()
  })

  return {
    restoreDraftIfAny,
    clearDraft,
  }
}
