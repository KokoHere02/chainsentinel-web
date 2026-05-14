<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'

import {
  createRule,
  createRuleFromTemplate,
  executeApi,
  getRuleTemplates,
  testRuleMatch,
  testRuleMatchBatch,
  updateRule,
  updateRuleCondition,
} from '../api'
import RuleConditionEditorSection from '../components/rules/RuleConditionEditorSection.vue'
import RuleTemplatePanel from '../components/rules/RuleTemplatePanel.vue'
import { AppAlert, AppButton, AppInput, AppSelect } from '../components/ui'
import { useRuleConditionSync } from '../composables/useRuleConditionSync'
import { useRuleFormDraft } from '../composables/useRuleFormDraft'
import { useRuleFormValidation } from '../composables/useRuleFormValidation'
import { useRulesPageContext } from '../composables/useRulesPage'
import { useEnumLabels } from '../composables/useEnumLabels'
import { useAuthStore } from '../stores/auth'

import type {
  AlertRuleConditionPayload,
  AlertRuleCreatePayload,
  AlertRuleSeverity,
  AlertRuleTemplate,
  AlertRuleType,
} from '../types'

type AlertRuleUpdatePayload = Pick<
  AlertRuleCreatePayload,
  'name' | 'condition' | 'severity' | 'enabled'
>

type RuleFormModel = {
  name: string
  type: AlertRuleType
  severity: AlertRuleSeverity
  enabled: boolean
  conditionJson: string
}

const route = useRoute()
const router = useRouter()
const { t, selectedRule, fetchRules } = useRulesPageContext()
const authStore = useAuthStore()
const { alertRuleTypeLabels, alertSeverityLabels } = useEnumLabels()

const isEditMode = computed(() => route.name === 'monitor-rule-edit')
const defaultTemplate = '{\n}'

const conditionTemplates: Record<AlertRuleType, Record<string, unknown>> = {
  EVENT: {
    version: 1,
    type: 'EVENT',
    condition: {
      all: [
        { field: 'chain', op: 'eq', value: 'ETH' },
        { field: 'network', op: 'eq', value: 'mainnet' },
      ],
    },
  },
  PRICE_THRESHOLD: {
    version: 1,
    type: 'PRICE',
    condition: {
      symbol: 'BTC-USDT',
      op: 'gte',
      threshold: '100000',
      cooldownSec: 300,
    },
  },
}

const form = reactive<RuleFormModel>({
  name: '',
  type: 'EVENT',
  severity: 'MEDIUM',
  enabled: true,
  conditionJson: defaultTemplate,
})

const currentTemplateType = ref<AlertRuleType>(form.type)
const templateMessage = ref<'reset' | 'auto' | ''>('')
const saveLoading = ref(false)
const saveError = ref('')
const hasSubmitted = ref(false)
const strictValidation = ref(false)
const initialSnapshot = ref('')
const templatesLoading = ref(false)
const templateActionKey = ref('')
const templateActionError = ref('')
const ruleTemplates = ref<AlertRuleTemplate[]>([])
const templateAppliedMessage = ref(false)
const testSampleJson = ref('')
const testBatchJson = ref('')
const lastAutoTestSampleJson = ref('')
const lastAutoTestBatchJson = ref('')
const testSingleLoading = ref(false)
const testBatchLoading = ref(false)
const testError = ref('')
const testResult = ref<unknown>(null)
const testToolsOpen = ref(false)

const isPriceRule = computed(() => form.type === 'PRICE_THRESHOLD')

const typeOptions = computed<Array<{ label: string; value: AlertRuleType }>>(() => [
  { label: alertRuleTypeLabels.value.EVENT, value: 'EVENT' },
  { label: alertRuleTypeLabels.value.PRICE_THRESHOLD, value: 'PRICE_THRESHOLD' },
])

const severityOptions = computed<Array<{ label: string; value: AlertRuleSeverity }>>(() => [
  { label: alertSeverityLabels.value.LOW, value: 'LOW' },
  { label: alertSeverityLabels.value.MEDIUM, value: 'MEDIUM' },
  { label: alertSeverityLabels.value.HIGH, value: 'HIGH' },
  { label: alertSeverityLabels.value.CRITICAL, value: 'CRITICAL' },
])

const enabledOptions = computed(() => [
  { label: t('common.enabled'), value: 'true' },
  { label: t('common.disabled'), value: 'false' },
])

function handleSeverityModelChange(value: string) {
  form.severity = value as AlertRuleSeverity
}

function handleEnabledModelChange(value: string) {
  form.enabled = value === 'true'
}

const helperTitle = computed(() =>
  isEditMode.value ? t('rules.editTitle') : t('rules.createTitle'),
)

const {
  parsedConditionPayload,
  parseError,
  issues: validationIssues,
  hasBlockingIssue,
} = useRuleFormValidation({
  t,
  form,
  strict: strictValidation,
})
const {
  priceThresholdFields,
  operatorOptions,
  eventOperatorOptions,
  eventConditionRows,
  addEventCondition,
  removeEventCondition,
} = useRuleConditionSync({
  form,
  parsedConditionPayload,
  parseError,
  isPriceRule,
})
const { restoreDraftIfAny, clearDraft } = useRuleFormDraft({
  form,
  isEditMode,
})

const jsonLineCount = computed(() => normalizeConditionJsonText(form.conditionJson).split('\n').length)
const jsonStatusLabel = computed(() =>
  parseError.value ? t('rules.invalidJson') : t('rules.validJson'),
)
const currentModeLabel = computed(() =>
  isEditMode.value ? t('rules.editMode') : t('rules.createMode'),
)
const currentTypeLabel = computed(() => alertRuleTypeLabels.value[form.type] || alertRuleTypeLabels.value.EVENT)
const summaryStateLabel = computed(() => {
  if (parseError.value) {
    return t('rules.summaryNeedsFix')
  }

  if (validationIssues.value.length > 0) {
    return t('rules.summaryDraft')
  }

  return t('rules.summaryReady')
})
const summaryStateClass = computed(() => {
  if (parseError.value) {
    return 'border-danger/20 bg-danger/10 text-danger'
  }

  if (validationIssues.value.length > 0) {
    return 'border-primary/20 bg-primary/10 text-primary'
  }

  return 'border-success/20 bg-success/10 text-success'
})
const resetHintVisible = computed(() => form.conditionJson === defaultTemplate)
const isUsingCurrentTypeTemplate = computed(
  () => form.conditionJson === getTemplateString(currentTemplateType.value),
)

const createPayloadPreview = computed<AlertRuleCreatePayload | null>(() => {
  if (!parsedConditionPayload.value) {
    return null
  }

  return {
    name: form.name.trim(),
    type: form.type,
    severity: form.severity,
    enabled: form.enabled,
    condition: parsedConditionPayload.value,
  }
})

const updatePayloadPreview = computed<AlertRuleUpdatePayload | null>(() => {
  if (!parsedConditionPayload.value) {
    return null
  }

  return {
    name: form.name.trim(),
    severity: form.severity,
    enabled: form.enabled,
    condition: parsedConditionPayload.value,
  }
})

const payloadPreview = computed(() =>
  isEditMode.value ? updatePayloadPreview.value : createPayloadPreview.value,
)
const payloadPreviewForPanel = computed<Record<string, unknown> | null>(
  () => payloadPreview.value as unknown as Record<string, unknown> | null,
)
const normalizedConditionJson = computed(() => {
  if (!parsedConditionPayload.value) {
    return ''
  }

  return JSON.stringify(parsedConditionPayload.value, null, 2)
})
const eventFieldOptions = computed(() => [
  { label: t('rules.eventFieldChain'), value: 'chain' },
  { label: t('rules.eventFieldNetwork'), value: 'network' },
  { label: t('rules.eventFieldTokenType'), value: 'token_type' },
  { label: t('rules.eventFieldTokenContract'), value: 'token_contract' },
  { label: t('rules.eventFieldSymbol'), value: 'symbol' },
  { label: t('rules.eventFieldAmount'), value: 'amount' },
  { label: t('rules.eventFieldStatus'), value: 'status' },
])
const requestMethodLabel = computed(() => (isEditMode.value ? 'PUT' : 'POST'))
const isSaveDisabled = computed(
  () => hasBlockingIssue.value || saveLoading.value || !authStore.hasAnyPermission(['rule:write']),
)
const selectedRuleIdText = computed(() => (selectedRule.value?.id ? String(selectedRule.value.id) : null))
const saveButtonLabel = computed(() => (saveLoading.value ? t('common.saving') : t('common.save')))
const testSingleButtonLabel = computed(() =>
  testSingleLoading.value ? t('common.loading') : t('rules.testSingleAction'),
)
const testBatchButtonLabel = computed(() =>
  testBatchLoading.value ? t('common.loading') : t('rules.testBatchAction'),
)
const testResultText = computed(() => (testResult.value ? JSON.stringify(testResult.value, null, 2) : '--'))
const formSnapshot = computed(() =>
  JSON.stringify({
    name: form.name.trim(),
    type: form.type,
    severity: form.severity,
    enabled: form.enabled,
    conditionJson: form.conditionJson,
    mode: isEditMode.value ? 'edit' : 'create',
    targetId: selectedRule.value?.id ?? null,
  }),
)
const isDirty = computed(
  () => Boolean(initialSnapshot.value) && formSnapshot.value !== initialSnapshot.value,
)

function getTemplateString(type: AlertRuleType) {
  return JSON.stringify(conditionTemplates[type], null, 2)
}

function normalizeRuleType(type: unknown): AlertRuleType {
  if (typeof type === 'string') {
    const normalized = type.toUpperCase()
    if (normalized === 'PRICE' || normalized === 'PRICE_THRESHOLD') return 'PRICE_THRESHOLD'
  }
  return 'EVENT'
}

function normalizeConditionJsonText(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }

  if (value && typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2)
    } catch {
      return defaultTemplate
    }
  }

  return defaultTemplate
}

function asObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  return value as Record<string, unknown>
}

function normalizeConditionPayloadByType(
  payloadLike: Record<string, unknown>,
  ruleType: AlertRuleType,
): AlertRuleConditionPayload {
  const sourceCondition = asObject(payloadLike.condition) ?? {}

  if (ruleType === 'PRICE_THRESHOLD') {
    const symbol =
      typeof sourceCondition.symbol === 'string' && sourceCondition.symbol.trim()
        ? sourceCondition.symbol.trim()
        : 'BTC-USDT'
    const op =
      typeof sourceCondition.op === 'string' && sourceCondition.op.trim()
        ? sourceCondition.op.trim()
        : 'gte'
    const threshold =
      typeof sourceCondition.threshold === 'string' || typeof sourceCondition.threshold === 'number'
        ? String(sourceCondition.threshold)
        : '100000'
    const rawCooldown =
      typeof sourceCondition.cooldownSec === 'string' || typeof sourceCondition.cooldownSec === 'number'
        ? Number(sourceCondition.cooldownSec)
        : 300
    const cooldownSec = Number.isFinite(rawCooldown)
      ? Math.min(86400, Math.max(0, Math.trunc(rawCooldown)))
      : 300

    return {
      version: 1,
      type: 'PRICE',
      condition: {
        symbol,
        op,
        threshold,
        cooldownSec,
      },
    }
  }

  const allSource = Array.isArray(sourceCondition.all) ? sourceCondition.all : []
  const normalizedAll = allSource
    .map((item) => {
      const row = asObject(item)
      if (!row) return null

      const field = typeof row.field === 'string' && row.field.trim() ? row.field.trim() : 'chain'
      const op = typeof row.op === 'string' && row.op.trim() ? row.op.trim() : 'eq'
      const value = row.value === undefined ? 'ETH' : row.value

      return { field, op, value }
    })
    .filter((item) => item !== null) as Array<{ field: string; op: string; value: unknown }>

  const defaultAll = [
    { field: 'chain', op: 'eq', value: 'ETH' },
    { field: 'network', op: 'eq', value: 'mainnet' },
  ]

  return {
    version: 1,
    type: 'EVENT',
    condition: {
      all: normalizedAll.length > 0 ? normalizedAll : defaultAll,
    },
  }
}

function normalizeFormConditionJson(value: unknown, ruleType: AlertRuleType): string {
  const rawJson = normalizeConditionJsonText(value).trim()
  if (!rawJson) {
    return getTemplateString(ruleType)
  }

  try {
    const parsed = JSON.parse(rawJson) as unknown
    const parsedObject = asObject(parsed)
    if (!parsedObject) {
      return getTemplateString(ruleType)
    }

    const payloadCandidate =
      asObject(parsedObject.condition) || parsedObject.version !== undefined || parsedObject.type !== undefined
        ? parsedObject
        : {
            version: 1,
            type: ruleType === 'PRICE_THRESHOLD' ? 'PRICE' : 'EVENT',
            condition: parsedObject,
          }

    const normalized = normalizeConditionPayloadByType(payloadCandidate, ruleType)
    return JSON.stringify(normalized, null, 2)
  } catch {
    return getTemplateString(ruleType)
  }
}

function buildDefaultTestSinglePayload(type: AlertRuleType) {
  if (type === 'PRICE_THRESHOLD') {
    return JSON.stringify(
      {
        sample: {
          currentPrice: '100000',
        },
      },
      null,
      2,
    )
  }

  return JSON.stringify(
    {
      sample: {
        chain: 'ETH',
        network: 'mainnet',
        tokenType: 'ETH',
        symbol: 'ETH',
        amount: '1000000000000000000',
        status: 'CONFIRMED',
        fromAddress: '0x1111111111111111111111111111111111111111',
        toAddress: '0x2222222222222222222222222222222222222222',
      },
    },
    null,
    2,
  )
}

function buildDefaultTestBatchPayload(type: AlertRuleType) {
  if (type === 'PRICE_THRESHOLD') {
    return JSON.stringify(
      {
        samples: [
          { currentPrice: '90000' },
          { currentPrice: '120000' },
        ],
        onlyFailed: false,
      },
      null,
      2,
    )
  }

  return JSON.stringify(
    {
      samples: [
        {
          chain: 'ETH',
          network: 'mainnet',
          tokenType: 'ETH',
          symbol: 'ETH',
          amount: '1000000000000000000',
          status: 'CONFIRMED',
          fromAddress: '0x1111111111111111111111111111111111111111',
          toAddress: '0x2222222222222222222222222222222222222222',
        },
        {
          chain: 'ETH',
          network: 'mainnet',
          tokenType: 'ERC20',
          symbol: 'USDT',
          amount: '1000000',
          status: 'CONFIRMED',
          fromAddress: '0x3333333333333333333333333333333333333333',
          toAddress: '0x4444444444444444444444444444444444444444',
        },
      ],
      onlyFailed: false,
    },
    null,
    2,
  )
}

function syncDefaultTestPayloads(type: AlertRuleType, force = false) {
  const nextSingle = buildDefaultTestSinglePayload(type)
  const nextBatch = buildDefaultTestBatchPayload(type)

  if (force || !testSampleJson.value.trim() || testSampleJson.value === lastAutoTestSampleJson.value) {
    testSampleJson.value = nextSingle
  }

  if (force || !testBatchJson.value.trim() || testBatchJson.value === lastAutoTestBatchJson.value) {
    testBatchJson.value = nextBatch
  }

  lastAutoTestSampleJson.value = nextSingle
  lastAutoTestBatchJson.value = nextBatch
}

function normalizeTemplateConditionPayload(
  template: AlertRuleTemplate,
  normalizedType: AlertRuleType,
): AlertRuleConditionPayload {
  const source = template.condition as Record<string, unknown>
  const nestedCondition =
    source &&
    typeof source === 'object' &&
    !Array.isArray(source) &&
    source.condition &&
    typeof source.condition === 'object' &&
    !Array.isArray(source.condition)
      ? (source.condition as Record<string, unknown>)
      : source

  const payloadType =
    normalizedType === 'PRICE_THRESHOLD' ? 'PRICE' : 'EVENT'

  const version =
    source &&
    typeof source.version === 'number' &&
    Number.isInteger(source.version) &&
    source.version > 0
      ? source.version
      : 1

  return {
    version,
    type: payloadType,
    condition: nestedCondition ?? {},
  }
}

function syncTemplateType(type: AlertRuleType) {
  currentTemplateType.value = type
}

function canAutoSwitchTemplate() {
  return (
    form.conditionJson === defaultTemplate ||
    form.conditionJson.trim() === '' ||
    isUsingCurrentTypeTemplate.value
  )
}

function resetConditionTemplate() {
  form.conditionJson = getTemplateString(form.type)
  syncTemplateType(form.type)
  templateMessage.value = 'reset'
}

function formatConditionJson() {
  try {
    form.conditionJson = JSON.stringify(JSON.parse(form.conditionJson), null, 2)
  } catch {
    // keep current content when JSON is invalid
  }
}

async function handleSave() {
  if (!authStore.hasAnyPermission(['rule:write'])) {
    saveError.value = t('rules.writeForbidden')
    return
  }

  strictValidation.value = true

  const conditionPayload = parsedConditionPayload.value
  if (isSaveDisabled.value || !conditionPayload) {
    saveError.value = validationIssues.value[0] || t('rules.saveFailed')
    return
  }

  saveLoading.value = true
  saveError.value = ''
  hasSubmitted.value = true

  await executeApi({
    request: async () => {
      if (isEditMode.value) {
        if (!selectedRule.value?.id) {
          throw new Error(t('rules.saveFailed'))
        }

        const isOnlyConditionUpdate =
          form.name.trim() === selectedRule.value.name &&
          form.severity === selectedRule.value.severity &&
          form.enabled === selectedRule.value.enabled

        const updatedRule = isOnlyConditionUpdate
          ? await updateRuleCondition(selectedRule.value.id, {
              condition: conditionPayload,
            })
          : await updateRule(selectedRule.value.id, {
              name: form.name.trim(),
              condition: conditionPayload,
              severity: form.severity,
              enabled: form.enabled,
            })

        await fetchRules()
        await router.replace({
          name: 'monitor-rule-detail',
          params: { id: String(updatedRule.id) },
          query: { saved: '1' },
        })
        return
      }

      const createdRule = await createRule({
        name: form.name.trim(),
        type: form.type,
        condition: conditionPayload,
        severity: form.severity,
        enabled: form.enabled,
      })

      clearDraft()
      await fetchRules()
      await router.replace({
        name: 'monitor-rule-detail',
        params: { id: String(createdRule.id) },
        query: { saved: '1' },
      })
    },
    fallbackMessage: t('rules.saveFailed'),
    onError: (message) => {
      hasSubmitted.value = false
      saveError.value = message
    },
    onFinally: () => {
      saveLoading.value = false
    },
  })
}

async function handleTestMatchSingle() {
  if (!selectedRule.value?.id) {
    testError.value = t('rules.testNeedSavedRule')
    return
  }

  testSingleLoading.value = true
  testError.value = ''

  try {
    const payload = JSON.parse(testSampleJson.value)
    await executeApi({
      request: () => testRuleMatch(selectedRule.value!.id, payload),
      fallbackMessage: t('rules.testFailed'),
      onSuccess: (data) => {
        testResult.value = data
      },
      onError: (message) => {
        testError.value = message
      },
      onFinally: () => {
        testSingleLoading.value = false
      },
    })
  } catch {
    testError.value = t('rules.testPayloadInvalid')
    testSingleLoading.value = false
  }
}

async function handleTestMatchBatch() {
  if (!selectedRule.value?.id) {
    testError.value = t('rules.testNeedSavedRule')
    return
  }

  testBatchLoading.value = true
  testError.value = ''

  try {
    const payload = JSON.parse(testBatchJson.value)
    await executeApi({
      request: () => testRuleMatchBatch(selectedRule.value!.id, payload),
      fallbackMessage: t('rules.testFailed'),
      onSuccess: (data) => {
        testResult.value = data
      },
      onError: (message) => {
        testError.value = message
      },
      onFinally: () => {
        testBatchLoading.value = false
      },
    })
  } catch {
    testError.value = t('rules.testBatchPayloadInvalid')
    testBatchLoading.value = false
  }
}

async function fetchRuleTemplates() {
  if (isEditMode.value) {
    return
  }

  templatesLoading.value = true
  templateActionError.value = ''

  await executeApi({
    request: () => getRuleTemplates(),
    fallbackMessage: t('rules.templateCreateFailed'),
    onSuccess: (data) => {
      ruleTemplates.value = data
    },
    onError: (message) => {
      templateActionError.value = message
    },
    onFinally: () => {
      templatesLoading.value = false
    },
  })
}

async function handleCreateFromTemplate(template: AlertRuleTemplate) {
  if (!authStore.hasAnyPermission(['rule:write'])) {
    templateActionError.value = t('rules.writeForbidden')
    return
  }

  if (templateActionKey.value) {
    return
  }

  templateActionKey.value = template.key
  templateActionError.value = ''

  await executeApi({
    request: async () => {
      const createdRule = await createRuleFromTemplate({
        templateKey: template.key,
        name: form.name.trim() || template.name,
        severity: form.severity || template.severity,
        enabled: form.enabled,
        conditionOverrides: parsedConditionPayload.value
          ? { condition: parsedConditionPayload.value.condition }
          : undefined,
      })

      clearDraft()
      await fetchRules()
      await router.replace({
        name: 'monitor-rule-detail',
        params: { id: String(createdRule.id) },
        query: { templateCreated: '1' },
      })
    },
    fallbackMessage: t('rules.templateCreateFailed'),
    onError: (message) => {
      templateActionError.value = message
    },
    onFinally: () => {
      templateActionKey.value = ''
    },
  })
}

function applyTemplateToForm(template: AlertRuleTemplate) {
  if (isEditMode.value) {
    return
  }

  if (isDirty.value && !window.confirm(t('rules.templateApplyConfirm'))) {
    return
  }

  const normalizedType = normalizeRuleType(template.type)
  const normalizedPayload = normalizeTemplateConditionPayload(template, normalizedType)

  form.name = template.name
  form.type = normalizedType
  form.severity = template.severity
  form.enabled = template.enabled
  form.conditionJson = JSON.stringify(normalizedPayload, null, 2)

  syncTemplateType(normalizedType)
  templateMessage.value = ''
  templateAppliedMessage.value = true
}

function fillFormFromRule() {
  templateMessage.value = ''
  saveError.value = ''
  hasSubmitted.value = false
  strictValidation.value = false
  templateAppliedMessage.value = false
  testError.value = ''
  testResult.value = null

  if (!selectedRule.value || !isEditMode.value) {
    const restored = restoreDraftIfAny()
    if (!restored) {
      form.name = ''
      form.type = 'EVENT'
      form.severity = 'MEDIUM'
      form.enabled = true
      form.conditionJson = getTemplateString('EVENT')
      syncTemplateType('EVENT')
    } else {
      form.type = normalizeRuleType(form.type)
      syncTemplateType(form.type)
      form.conditionJson = normalizeFormConditionJson(form.conditionJson, form.type)
    }

    initialSnapshot.value = JSON.stringify({
      name: form.name.trim(),
      type: form.type,
      severity: form.severity,
      enabled: form.enabled,
      conditionJson: form.conditionJson,
      mode: 'create',
      targetId: null,
    })
    return
  }

  form.name = selectedRule.value.name
  form.type = normalizeRuleType(selectedRule.value.type)
  form.severity = selectedRule.value.severity
  form.enabled = selectedRule.value.enabled

  const ruleSource = selectedRule.value as unknown as {
    conditionJson?: unknown
    condition?: unknown
  }
  const conditionSource = ruleSource.conditionJson ?? ruleSource.condition ?? defaultTemplate

  form.conditionJson = normalizeFormConditionJson(conditionSource, form.type)

  syncTemplateType(form.type)
  initialSnapshot.value = JSON.stringify({
    name: form.name.trim(),
    type: form.type,
    severity: form.severity,
    enabled: form.enabled,
    conditionJson: form.conditionJson,
    mode: 'edit',
    targetId: selectedRule.value.id,
  })
}

function handleCancel() {
  if (selectedRule.value?.id) {
    void router.push({ name: 'monitor-rule-detail', params: { id: String(selectedRule.value.id) } })
    return
  }

  void router.push({ name: 'monitor-rules-index' })
}

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!isDirty.value || saveLoading.value || hasSubmitted.value) {
    return
  }

  event.preventDefault()
  event.returnValue = ''
}

watch([isEditMode, () => selectedRule.value?.id], fillFormFromRule, { immediate: true })

watch(
  () => form.type,
  (nextType, previousType) => {
    if (nextType === previousType) {
      return
    }

    if (!canAutoSwitchTemplate()) {
      templateMessage.value = ''
      return
    }

    form.conditionJson = getTemplateString(nextType)
    syncTemplateType(nextType)
    templateMessage.value = 'auto'
  },
)

watch(
  () => form.type,
  (nextType) => {
    syncDefaultTestPayloads(nextType)
  },
  { immediate: true },
)

onBeforeRouteLeave(() => {
  if (!isDirty.value || saveLoading.value || hasSubmitted.value) {
    return true
  }

  return window.confirm(t('rules.leaveConfirm'))
})

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', handleBeforeUnload)
}

onMounted(() => {
  void fetchRuleTemplates()
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('beforeunload', handleBeforeUnload)
  }
})
</script>

<template>
  <form id="rule-editor-form" class="space-y-4 pb-4" @submit.prevent="handleSave">
    <section class="ui-panel border-border/80 bg-surface/76 p-3 sm:p-4">
      <div class="grid gap-3 xl:grid-cols-[minmax(180px,0.9fr)_minmax(0,1.45fr)_auto] xl:items-end">
        <div class="min-w-0">
          <div class="mb-2 flex items-center gap-2">
            <h2 class="truncate text-sm font-semibold text-text">{{ helperTitle }}</h2>
            <span class="border px-2 py-0.5 text-[11px] font-medium" :class="summaryStateClass">{{ summaryStateLabel }}</span>
          </div>
          <AppInput
            v-model="form.name"
            type="text"
            placeholder="rule_eth_sepolia_amount_gte_100wei"
            class="h-10 py-0 font-mono text-sm"
          />
        </div>

        <div class="grid gap-2 md:grid-cols-[minmax(220px,1.15fr)_minmax(140px,0.6fr)_minmax(140px,0.6fr)]">
          <div class="space-y-2">
            <span class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{{ t('rules.type') }}</span>
            <div class="grid grid-cols-2 gap-1 border border-border/80 bg-surface-muted/40 p-1">
              <button
                v-for="option in typeOptions"
                :key="option.value"
                type="button"
                class="px-3 py-2 text-left text-xs font-semibold transition-colors"
                :class="
                  form.type === option.value
                    ? 'bg-primary/12 text-primary'
                    : 'text-muted hover:bg-surface/80 hover:text-text'
                "
                @click="form.type = option.value"
              >
                {{ option.label }}
              </button>
            </div>
          </div>

          <label class="space-y-2">
            <span class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{{ t('rules.severity') }}</span>
            <AppSelect
              :model-value="form.severity"
              :options="severityOptions"
              @update:model-value="handleSeverityModelChange"
            />
          </label>

          <label class="space-y-2">
            <span class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{{ t('rules.status') }}</span>
            <AppSelect
              :model-value="String(form.enabled)"
              :options="enabledOptions"
              @update:model-value="handleEnabledModelChange"
            />
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-2 xl:justify-end">
          <div class="mr-auto flex flex-wrap items-center gap-2 xl:mr-0">
            <span class="border border-border/80 bg-surface-muted/70 px-2 py-1 text-[11px] font-medium text-muted">{{ currentModeLabel }}</span>
            <span v-if="selectedRuleIdText" class="max-w-[14rem] truncate font-mono text-[11px] text-muted">{{ selectedRuleIdText }}</span>
          </div>
          <AppButton type="button" variant="secondary" @click="handleCancel">
            {{ t('common.cancel') }}
          </AppButton>
          <AppButton type="submit" :disabled="isSaveDisabled">
            {{ saveButtonLabel }}
          </AppButton>
        </div>
      </div>
    </section>

    <AppAlert v-if="saveError" class="border-danger/20 bg-danger/8 text-danger shadow-none">
      {{ saveError }}
    </AppAlert>

    <div v-if="isEditMode && !selectedRule" class="border border-border bg-surface-muted p-4">
      <p class="text-sm text-muted">
        {{ t('rules.editLoadingHint') }}
      </p>
    </div>

    <div class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
      <div class="space-y-4">
        <RuleConditionEditorSection
          :t="t"
          :form="form"
          :parse-error="parseError"
          :json-status-label="jsonStatusLabel"
          :json-line-count="jsonLineCount"
          :is-price-rule="isPriceRule"
          :price-threshold-fields="priceThresholdFields"
          :operator-options="operatorOptions"
          :event-condition-rows="eventConditionRows"
          :event-field-options="eventFieldOptions"
          :event-operator-options="eventOperatorOptions"
          :normalized-condition-json="normalizedConditionJson"
          :add-event-condition="addEventCondition"
          :remove-event-condition="removeEventCondition"
          @format="formatConditionJson"
          @reset="resetConditionTemplate"
        />

        <section v-if="isEditMode && selectedRule" class="ui-panel border-border/80 bg-surface/76">
          <button
            type="button"
            class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            @click="testToolsOpen = !testToolsOpen"
          >
            <span class="text-sm font-semibold text-text">{{ t('rules.testTools') }}</span>
            <span class="text-xs font-medium text-muted">{{ testToolsOpen ? t('rules.jsonEditorToggleClose') : t('rules.jsonEditorToggleOpen') }}</span>
          </button>

          <div v-if="testToolsOpen" class="space-y-4 border-t border-border/70 p-4">
            <AppAlert v-if="testError" class="border-danger/20 bg-danger/8 text-danger shadow-none">
              {{ testError }}
            </AppAlert>

            <div class="grid gap-4 xl:grid-cols-2">
              <div>
                <p class="mb-2 text-xs font-medium text-muted">{{ t('rules.testSinglePayload') }}</p>
                <textarea
                  v-model="testSampleJson"
                  rows="10"
                  class="w-full border border-border/80 bg-surface-muted/72 px-3 py-3 font-mono text-xs text-text"
                />
                <div class="mt-3 flex justify-end">
                  <AppButton type="button" :disabled="testSingleLoading || testBatchLoading" @click="handleTestMatchSingle">
                    {{ testSingleButtonLabel }}
                  </AppButton>
                </div>
              </div>
              <div>
                <p class="mb-2 text-xs font-medium text-muted">{{ t('rules.testBatchPayload') }}</p>
                <textarea
                  v-model="testBatchJson"
                  rows="10"
                  class="w-full border border-border/80 bg-surface-muted/72 px-3 py-3 font-mono text-xs text-text"
                />
                <div class="mt-3 flex justify-end">
                  <AppButton type="button" variant="secondary" :disabled="testSingleLoading || testBatchLoading" @click="handleTestMatchBatch">
                    {{ testBatchButtonLabel }}
                  </AppButton>
                </div>
              </div>
            </div>

            <div>
              <p class="mb-2 text-xs font-medium text-muted">{{ t('rules.testResult') }}</p>
              <pre class="overflow-auto border border-slate-800 bg-slate-950 p-3 text-xs leading-6 text-slate-100">{{ testResultText }}</pre>
            </div>
          </div>
        </section>
      </div>

      <aside class="space-y-4 xl:sticky xl:top-24">
        <section class="ui-panel space-y-3 border-border/80 bg-surface/76 p-4">
          <div class="flex items-center justify-between gap-3 border-b border-border/70 pb-3">
            <p class="text-sm font-semibold text-text">{{ t('rules.jsonStatus') }}</p>
            <span
              class="border px-2.5 py-1 text-xs font-medium"
              :class="
                parseError
                  ? 'border-danger/20 bg-danger/10 text-danger'
                  : 'border-success/20 bg-success/10 text-success'
              "
            >
              {{ jsonStatusLabel }}
            </span>
          </div>
          <div class="grid grid-cols-2 gap-2 text-xs">
            <div class="border border-border/70 bg-surface-muted/50 px-3 py-2">
              <p class="text-muted">{{ t('rules.lineCount') }}</p>
              <p class="mt-1 font-mono text-text">{{ jsonLineCount }}</p>
            </div>
            <div class="border border-border/70 bg-surface-muted/50 px-3 py-2">
              <p class="text-muted">{{ t('rules.type') }}</p>
              <p class="mt-1 truncate text-text">{{ currentTypeLabel }}</p>
            </div>
          </div>
          <AppAlert
            v-if="strictValidation && validationIssues.length > 0"
            class="border-danger/20 bg-danger/8 text-danger shadow-none"
          >
            <p class="text-sm font-medium">{{ t('rules.validationFixBeforeSave') }}</p>
            <ul class="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li v-for="message in validationIssues" :key="message">{{ message }}</li>
            </ul>
          </AppAlert>
          <AppAlert v-else-if="templateAppliedMessage" class="border-border/80 bg-surface/88 shadow-none">
            {{ t('rules.templateApplied') }}
          </AppAlert>
          <AppAlert
            v-else-if="templateMessage === 'reset' || resetHintVisible"
            class="border-border/80 bg-surface/88 shadow-none"
          >
            {{ t('rules.templateResetHint') }}
          </AppAlert>
          <AppAlert v-else-if="templateMessage === 'auto'" class="border-border/80 bg-surface/88 shadow-none">
            {{ t('rules.templateAutoSwitched') }}
          </AppAlert>
        </section>

        <RuleTemplatePanel
          :t="t"
          :is-edit-mode="isEditMode"
          :payload-preview="payloadPreviewForPanel"
          :request-method-label="requestMethodLabel"
          :rule-templates="ruleTemplates"
          :template-action-error="templateActionError"
          :templates-loading="templatesLoading"
          :template-action-key="templateActionKey"
          :alert-rule-type-labels="alertRuleTypeLabels"
          :alert-severity-labels="alertSeverityLabels"
          @apply-template="applyTemplateToForm"
          @create-from-template="handleCreateFromTemplate"
        />
      </aside>
    </div>
  </form>
</template>
