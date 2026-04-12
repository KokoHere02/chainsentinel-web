<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'

import { createRule, createRuleFromTemplate, getRuleTemplates, updateRule } from '../api'
import RuleBasicSettingsSection from '../components/rules/RuleBasicSettingsSection.vue'
import RuleConditionEditorSection from '../components/rules/RuleConditionEditorSection.vue'
import RuleTemplatePanel from '../components/rules/RuleTemplatePanel.vue'
import { AppAlert, AppButton, AppCard, PageHeader } from '../components/ui'
import { useRuleFormValidation } from '../composables/useRuleFormValidation'
import { useRulesPageContext } from '../composables/useRulesPage'
import { useEnumLabels } from '../composables/useEnumLabels'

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
const { alertRuleTypeLabels, alertSeverityLabels } = useEnumLabels()

const isEditMode = computed(() => route.name === 'monitor-rule-edit')
const defaultTemplate = '{\n  \n}'

const conditionTemplates: Record<AlertRuleType, Record<string, unknown>> = {
  ADDRESS: {
    version: 1,
    type: 'ADDRESS',
    condition: {
      chain: 'ETH',
      network: 'sepolia',
      address: '0xabc...',
      direction: 'INBOUND',
      cooldownSec: 300,
    },
  },
  AMOUNT: {
    version: 1,
    type: 'AMOUNT',
    condition: {
      chain: 'ETH',
      network: 'sepolia',
      tokenType: 'ETH',
      op: 'gte',
      threshold: '100',
      unit: 'wei',
      cooldownSec: 300,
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
  FREQUENCY: {
    version: 1,
    type: 'FREQUENCY',
    condition: {
      chain: 'ETH',
      network: 'sepolia',
      windowSec: 300,
      threshold: 10,
      aggregateBy: 'address',
      cooldownSec: 300,
    },
  },
}

const form = reactive<RuleFormModel>({
  name: '',
  type: 'ADDRESS',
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

const isPriceThresholdRule = computed(() => form.type === 'PRICE_THRESHOLD')
const isAmountRule = computed(() => form.type === 'AMOUNT')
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

const typeOptions = computed<Array<{ label: string; value: AlertRuleType }>>(() => [
  { label: alertRuleTypeLabels.value.ADDRESS, value: 'ADDRESS' },
  { label: alertRuleTypeLabels.value.AMOUNT, value: 'AMOUNT' },
  { label: alertRuleTypeLabels.value.PRICE_THRESHOLD, value: 'PRICE_THRESHOLD' },
  { label: alertRuleTypeLabels.value.FREQUENCY, value: 'FREQUENCY' },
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

const typeHints: Record<AlertRuleType, string> = {
  ADDRESS: 'rules.typeHintAddress',
  AMOUNT: 'rules.typeHintAmount',
  PRICE_THRESHOLD: 'rules.typeHintPriceThreshold',
  FREQUENCY: 'rules.typeHintFrequency',
}

const helperTitle = computed(() =>
  isEditMode.value ? t('rules.editTitle') : t('rules.createTitle'),
)
const helperDescription = computed(() =>
  isEditMode.value ? t('rules.editDescription') : t('rules.createDescription'),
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

const jsonLineCount = computed(() => form.conditionJson.split('\n').length)
const jsonStatusLabel = computed(() =>
  parseError.value ? t('rules.invalidJson') : t('rules.validJson'),
)
const currentModeLabel = computed(() =>
  isEditMode.value ? t('rules.editMode') : t('rules.createMode'),
)
const currentTypeLabel = computed(() => alertRuleTypeLabels.value[form.type])
const currentSeverityLabel = computed(() => alertSeverityLabels.value[form.severity])
const currentTypeHint = computed(() => t(typeHints[form.type]))
const summaryTitle = computed(() => form.name.trim() || t('rules.untitledRule'))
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
const payloadPreviewHint = computed(() =>
  isEditMode.value ? t('rules.updatePayloadPreviewHint') : t('rules.createPayloadPreviewHint'),
)
const requestMethodLabel = computed(() => (isEditMode.value ? 'PUT' : 'POST'))
const isSaveDisabled = computed(
  () => hasBlockingIssue.value || saveLoading.value,
)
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
  amountFields.op =
    typeof condition.op === 'string' && condition.op ? condition.op : 'gte'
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
  strictValidation.value = true

  if (isSaveDisabled.value || !parsedConditionPayload.value) {
    saveError.value = validationIssues.value[0] || t('rules.saveFailed')
    return
  }

  saveLoading.value = true
  saveError.value = ''
  hasSubmitted.value = true

  try {
    if (isEditMode.value) {
      if (!selectedRule.value?.id) {
        throw new Error(t('rules.saveFailed'))
      }

      const updatedRule = await updateRule(selectedRule.value.id, {
        name: form.name.trim(),
        condition: parsedConditionPayload.value,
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
      condition: parsedConditionPayload.value,
      severity: form.severity,
      enabled: form.enabled,
    })

    await fetchRules()
    await router.replace({
      name: 'monitor-rule-detail',
      params: { id: String(createdRule.id) },
      query: { saved: '1' },
    })
  } catch (error) {
    hasSubmitted.value = false
    saveError.value = error instanceof Error ? error.message : t('rules.saveFailed')
  } finally {
    saveLoading.value = false
  }
}

async function fetchRuleTemplates() {
  if (isEditMode.value) {
    return
  }

  templatesLoading.value = true
  templateActionError.value = ''

  try {
    ruleTemplates.value = await getRuleTemplates()
  } catch (error) {
    templateActionError.value =
      error instanceof Error ? error.message : t('rules.templateCreateFailed')
  } finally {
    templatesLoading.value = false
  }
}

async function handleCreateFromTemplate(template: AlertRuleTemplate) {
  if (templateActionKey.value) {
    return
  }

  templateActionKey.value = template.key
  templateActionError.value = ''

  try {
    const createdRule = await createRuleFromTemplate({
      templateKey: template.key,
      name: form.name.trim() || template.name,
      severity: form.severity || template.severity,
      enabled: form.enabled,
      conditionOverrides: parsedConditionPayload.value
        ? { condition: parsedConditionPayload.value.condition }
        : undefined,
    })

    await fetchRules()
    await router.replace({
      name: 'monitor-rule-detail',
      params: { id: String(createdRule.id) },
      query: { templateCreated: '1' },
    })
  } catch (error) {
    templateActionError.value =
      error instanceof Error ? error.message : t('rules.templateCreateFailed')
  } finally {
    templateActionKey.value = ''
  }
}

function applyTemplateToForm(template: AlertRuleTemplate) {
  if (isEditMode.value) {
    return
  }

  if (isDirty.value && !window.confirm(t('rules.templateApplyConfirm'))) {
    return
  }

  form.name = template.name
  form.type = template.type
  form.severity = template.severity
  form.enabled = template.enabled
  form.conditionJson = JSON.stringify(template.condition, null, 2)

  syncTemplateType(template.type)
  templateMessage.value = ''
  templateAppliedMessage.value = true
}

function fillFormFromRule() {
  templateMessage.value = ''
  saveError.value = ''
  hasSubmitted.value = false
  strictValidation.value = false
  templateAppliedMessage.value = false

  if (!selectedRule.value || !isEditMode.value) {
    form.name = ''
    form.type = 'ADDRESS'
    form.severity = 'MEDIUM'
    form.enabled = true
    form.conditionJson = getTemplateString('ADDRESS')
    syncTemplateType('ADDRESS')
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
  form.type = selectedRule.value.type
  form.severity = selectedRule.value.severity
  form.enabled = selectedRule.value.enabled

  try {
    form.conditionJson = JSON.stringify(JSON.parse(selectedRule.value.conditionJson), null, 2)
  } catch {
    form.conditionJson =
      selectedRule.value.conditionJson || getTemplateString(selectedRule.value.type)
  }

  syncTemplateType(selectedRule.value.type)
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
  <div class="space-y-6">
    <PageHeader :title="helperTitle" :description="helperDescription" />

    <AppAlert class="border-border/80 bg-surface/88 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
      {{ t('rules.formReady') }}
    </AppAlert>

    <AppAlert v-if="saveError" class="border-danger/20 bg-danger/8 text-danger shadow-none">
      {{ saveError }}
    </AppAlert>

    <div v-if="isEditMode && !selectedRule" class="rounded-2xl border border-border bg-surface-muted p-5">
      <p class="text-sm text-muted">
        {{ t('rules.editLoadingHint') }}
      </p>
    </div>

    <AppCard class="sticky top-4 z-[5] overflow-hidden border-border/80 bg-surface/92 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('rules.composerEyebrow') }}</p>
          <h2 class="mt-2 truncate text-2xl font-semibold tracking-[-0.03em] text-text">{{ summaryTitle }}</h2>
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <span class="rounded-full border border-border/80 bg-surface-muted/70 px-3 py-1 text-xs font-medium text-muted">{{ currentModeLabel }}</span>
            <span class="rounded-full border border-border/80 bg-surface-muted/70 px-3 py-1 text-xs font-medium text-muted">{{ currentTypeLabel }}</span>
            <span class="rounded-full border border-border/80 bg-surface-muted/70 px-3 py-1 text-xs font-medium text-muted">{{ currentSeverityLabel }}</span>
            <span class="rounded-full border px-3 py-1 text-xs font-medium" :class="summaryStateClass">{{ summaryStateLabel }}</span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <AppButton variant="secondary" @click="handleCancel">
            {{ t('common.cancel') }}
          </AppButton>
          <AppButton :disabled="isSaveDisabled" @click="handleSave">
            {{ saveLoading ? t('common.saving') : t('common.save') }}
          </AppButton>
        </div>
      </div>
    </AppCard>

    <div class="space-y-6">
      <RuleBasicSettingsSection
        :t="t"
        :form="form"
        :type-options="typeOptions"
        :type-hints="typeHints"
        :current-type-label="currentTypeLabel"
        :current-type-hint="currentTypeHint"
        :severity-options="severityOptions"
        :enabled-options="enabledOptions"
        :selected-rule-id="selectedRule?.id ? String(selectedRule.id) : null"
        @severity-change="handleSeverityModelChange"
        @enabled-change="handleEnabledModelChange"
      />

      <RuleConditionEditorSection
        :t="t"
        :form="form"
        :parse-error="parseError"
        :json-status-label="jsonStatusLabel"
        :json-line-count="jsonLineCount"
        :is-price-threshold-rule="isPriceThresholdRule"
        :is-amount-rule="isAmountRule"
        :price-threshold-fields="priceThresholdFields"
        :amount-fields="amountFields"
        :operator-options="operatorOptions"
        :normalized-condition-json="normalizedConditionJson"
        @format="formatConditionJson"
        @reset="resetConditionTemplate"
      />

      <AppAlert
        v-if="strictValidation && validationIssues.length > 0"
        class="border-danger/20 bg-danger/8 text-danger shadow-none"
      >
        <p class="text-sm font-medium">{{ t('rules.validationFixBeforeSave') }}</p>
        <ul class="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li v-for="message in validationIssues" :key="message">{{ message }}</li>
        </ul>
      </AppAlert>

      <AppAlert v-else-if="templateAppliedMessage" class="border-border/80 bg-surface/88 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
        {{ t('rules.templateApplied') }}
      </AppAlert>

      <AppAlert
        v-else-if="templateMessage === 'reset' || resetHintVisible"
        class="border-border/80 bg-surface/88 shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
      >
        {{ t('rules.templateResetHint') }}
      </AppAlert>

      <AppAlert v-else-if="templateMessage === 'auto'" class="border-border/80 bg-surface/88 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
        {{ t('rules.templateAutoSwitched') }}
      </AppAlert>

      <RuleTemplatePanel
        :t="t"
        :is-edit-mode="isEditMode"
        :payload-preview="payloadPreviewForPanel"
        :payload-preview-hint="payloadPreviewHint"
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
    </div>
  </div>
</template>

