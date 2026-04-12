<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'

import { createRule, createRuleFromTemplate, getRuleTemplates, updateRule } from '../api'
import { AppAlert, AppButton, AppCard, AppInput, AppSelect, PageHeader } from '../components/ui'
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

const parseError = computed(() => {
  try {
    JSON.parse(form.conditionJson)
    return ''
  } catch {
    return t('rules.jsonInvalid')
  }
})

const parsedConditionPayload = computed<AlertRuleConditionPayload | null>(() => {
  if (parseError.value) {
    return null
  }

  try {
    return JSON.parse(form.conditionJson) as AlertRuleConditionPayload
  } catch {
    return null
  }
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

  if (nameError.value) {
    return t('rules.summaryDraft')
  }

  return t('rules.summaryReady')
})
const summaryStateClass = computed(() => {
  if (parseError.value) {
    return 'border-danger/20 bg-danger/10 text-danger'
  }

  if (nameError.value) {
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
const nameError = computed(() => (form.name.trim() ? '' : t('rules.nameRequired')))
const isSaveDisabled = computed(
  () => Boolean(parseError.value) || Boolean(nameError.value) || saveLoading.value,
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
  if (isSaveDisabled.value || !parsedConditionPayload.value) {
    saveError.value = parseError.value || nameError.value || t('rules.saveFailed')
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
      <AppCard class="space-y-6 rounded-[1.75rem] border-border/80 bg-surface/96 shadow-[0_18px_48px_rgba(15,23,42,0.06)]">
        <div class="space-y-5">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">{{ t('rules.metadataEyebrow') }}</p>
              <h3 class="mt-2 text-lg font-semibold text-text">{{ t('rules.basicSettings') }}</h3>
              <p class="mt-1.5 text-sm leading-6 text-muted">{{ t('rules.basicSettingsHint') }}</p>
            </div>

            <label class="space-y-2.5">
              <span class="block text-sm font-medium text-text">{{ t('rules.name') }}</span>
              <AppInput
                v-model="form.name"
                type="text"
                placeholder="rule_eth_sepolia_amount_gte_100wei"
                class="w-full"
              />
            </label>

            <div class="space-y-3">
              <span class="block text-sm font-medium text-text">{{ t('rules.type') }}</span>
              <div class="grid gap-2 md:grid-cols-2">
                <button
                  v-for="option in typeOptions"
                  :key="option.value"
                  type="button"
                  class="rounded-[1rem] border px-4 py-3.5 text-left transition-[border-color,background-color,color,box-shadow] duration-200"
                  :class="
                    form.type === option.value
                      ? 'border-primary/35 bg-primary/8 text-text shadow-[0_8px_18px_rgba(14,165,233,0.08)]'
                      : 'border-border/80 bg-surface text-muted hover:border-border hover:bg-surface-muted/90 hover:text-text'
                  "
                  @click="form.type = option.value"
                >
                  <div class="flex items-center gap-3">
                    <span
                      class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      :class="
                        form.type === option.value
                          ? 'border-primary/60 bg-primary/10'
                          : 'border-border-strong bg-surface'
                      "
                    ></span>
                    <div class="min-w-0">
                      <p class="text-sm font-medium">{{ option.label }}</p>
                      <p class="mt-1 text-xs text-muted">
                        {{ t(typeHints[option.value]) }}
                      </p>
                    </div>
                  </div>
                  <div
                    v-if="form.type === option.value"
                    class="mt-3 h-1.5 w-12 rounded-full bg-primary/80"
                  ></div>
                </button>
              </div>

              <div class="rounded-[1rem] border border-border/80 bg-surface-muted/55 px-4 py-3.5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/80">
                  {{ t('rules.type') }}
                </p>
                <p class="mt-2 text-sm font-semibold text-text">{{ currentTypeLabel }}</p>
                <p class="mt-1.5 text-sm leading-6 text-muted">{{ currentTypeHint }}</p>
              </div>
            </div>

            <div class="grid gap-5 md:grid-cols-2">
              <div class="space-y-3">
                <span class="block text-sm font-medium text-text">{{ t('rules.severity') }}</span>
                <AppSelect
                  :model-value="form.severity"
                  :options="severityOptions"
                  @update:model-value="handleSeverityModelChange"
                />
              </div>

              <div class="space-y-3">
                <span class="block text-sm font-medium text-text">{{ t('rules.status') }}</span>
                <AppSelect
                  :model-value="String(form.enabled)"
                  :options="enabledOptions"
                  @update:model-value="handleEnabledModelChange"
                />
              </div>
            </div>

            <div
              v-if="selectedRule?.id"
              class="rounded-[1rem] border border-border/80 bg-surface-muted/55 px-4 py-3.5"
            >
              <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/80">
                {{ t('rules.targetRuleId') }}
              </p>
              <p class="mt-2 text-sm font-semibold text-text">{{ selectedRule.id }}</p>
            </div>
          </div>
      </AppCard>

      <AppCard
          :padded="false"
          class="overflow-hidden rounded-[1.85rem] border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.98),hsl(var(--surface-muted)/0.75))] shadow-[0_22px_56px_rgba(15,23,42,0.08)]"
        >
          <div class="border-b border-border/80 bg-surface/70 px-5 py-4 sm:px-6">
            <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('rules.editorSurfaceEyebrow') }}</p>
                <h3 class="mt-2 text-base font-semibold text-text">{{ t('rules.conditionEditor') }}</h3>
                <p class="mt-1.5 text-sm leading-6 text-muted">{{ t('rules.conditionEditorHint') }}</p>
              </div>
              <div class="flex flex-wrap items-center gap-2 lg:min-w-[22rem] lg:justify-end">
                <div class="flex flex-wrap items-center gap-2">
                <AppButton size="sm" variant="secondary" @click="formatConditionJson">
                  {{ t('rules.formatJson') }}
                </AppButton>
                <AppButton size="sm" variant="secondary" @click="resetConditionTemplate">
                  {{ t('rules.resetTemplate') }}
                </AppButton>
                <span
                  class="rounded-full border px-3 py-1 text-xs font-medium"
                  :class="
                    parseError
                      ? 'border-danger/20 bg-danger/10 text-danger'
                      : 'border-success/20 bg-success/10 text-success'
                  "
                >
                  {{ t('rules.jsonStatus') }}: {{ jsonStatusLabel }}
                </span>
                <span class="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
                  {{ t('rules.lineCount') }}: {{ jsonLineCount }}
                </span>
              </div>
              </div>
            </div>
          </div>

          <div class="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
            <div
              v-if="isPriceThresholdRule"
              class="mb-5 rounded-[1.35rem] border border-border/80 bg-[linear-gradient(135deg,hsl(var(--surface-muted)/0.78),transparent)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
            >
              <div class="mb-4">
                <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('rules.structuredFieldsEyebrow') }}</p>
                <h4 class="mt-2 text-sm font-semibold text-text">{{ t('rules.priceThresholdConfig') }}</h4>
                <p class="mt-1.5 text-sm text-muted">{{ t('rules.priceThresholdConfigHint') }}</p>
              </div>

                <div class="grid gap-4 md:grid-cols-2">
                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.symbol') }}</span>
                    <AppInput
                      v-model="priceThresholdFields.symbol"
                      type="text"
                      placeholder="BTC-USDT"
                      class="flex-1"
                    />
                  </label>

                  <div class="space-y-2.5">
                  <span class="block text-sm font-medium text-text">{{ t('rules.operator') }}</span>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      v-for="option in operatorOptions"
                      :key="option.value"
                      type="button"
                      class="rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors"
                      :class="
                        priceThresholdFields.op === option.value
                          ? 'border-primary/30 bg-primary/10 text-text'
                          : 'border-border bg-surface text-muted hover:bg-surface-muted hover:text-text'
                      "
                      @click="priceThresholdFields.op = option.value"
                    >
                      {{ option.label }}
                    </button>
                  </div>
                </div>

                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.threshold') }}</span>
                    <AppInput
                      v-model="priceThresholdFields.threshold"
                      type="text"
                      placeholder="100000"
                      class="flex-1"
                    />
                  </label>

                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.cooldownSec') }}</span>
                    <AppInput
                      v-model="priceThresholdFields.cooldownSec"
                      type="number"
                      min="0"
                      placeholder="300"
                      class="flex-1"
                    />
                  </label>
                </div>
              </div>

            <div
              v-if="isAmountRule"
              class="mb-5 rounded-[1.35rem] border border-border/80 bg-[linear-gradient(135deg,hsl(var(--surface-muted)/0.78),transparent)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
            >
              <div class="mb-4">
                <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('rules.structuredFieldsEyebrow') }}</p>
                <h4 class="mt-2 text-sm font-semibold text-text">{{ t('rules.amountConfig') }}</h4>
                <p class="mt-1.5 text-sm text-muted">{{ t('rules.amountConfigHint') }}</p>
              </div>

                <div class="grid gap-4 md:grid-cols-2">
                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.chain') }}</span>
                    <AppInput
                      v-model="amountFields.chain"
                      type="text"
                      placeholder="ETH"
                      class="flex-1"
                    />
                  </label>

                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.network') }}</span>
                    <AppInput
                      v-model="amountFields.network"
                      type="text"
                      placeholder="sepolia"
                      class="flex-1"
                    />
                  </label>

                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.tokenType') }}</span>
                    <AppInput
                      v-model="amountFields.tokenType"
                      type="text"
                      placeholder="ETH"
                      class="flex-1"
                    />
                  </label>

                  <div class="space-y-2.5">
                  <span class="block text-sm font-medium text-text">{{ t('rules.operator') }}</span>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      v-for="option in operatorOptions"
                      :key="`amount-${option.value}`"
                      type="button"
                      class="rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors"
                      :class="
                        amountFields.op === option.value
                          ? 'border-primary/30 bg-primary/10 text-text'
                          : 'border-border bg-surface text-muted hover:bg-surface-muted hover:text-text'
                      "
                      @click="amountFields.op = option.value"
                    >
                      {{ option.label }}
                    </button>
                  </div>
                </div>

                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.threshold') }}</span>
                    <AppInput
                      v-model="amountFields.threshold"
                      type="text"
                      placeholder="100"
                      class="flex-1"
                    />
                  </label>

                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.unit') }}</span>
                    <AppInput
                      v-model="amountFields.unit"
                      type="text"
                      placeholder="wei"
                      class="flex-1"
                    />
                  </label>

                  <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 md:col-span-2">
                    <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ t('rules.cooldownSec') }}</span>
                    <AppInput
                      v-model="amountFields.cooldownSec"
                      type="number"
                      min="0"
                      placeholder="300"
                      class="flex-1"
                    />
                  </label>
                </div>
              </div>

            <div class="grid gap-4 xl:grid-cols-[minmax(0,1.16fr)_minmax(320px,0.84fr)]">
              <div class="rounded-[1.5rem] border border-slate-800/90 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.08),_transparent_24%),linear-gradient(180deg,_rgba(15,23,42,0.98),_rgba(2,6,23,1))] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <div class="mb-4 flex items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-rose-500"></span>
                    <span class="h-2.5 w-2.5 rounded-full bg-amber-400"></span>
                    <span class="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
                  </div>
                  <span class="text-[11px] uppercase tracking-[0.18em] text-slate-400">
                    condition.json
                  </span>
                </div>

                <textarea
                  v-model="form.conditionJson"
                  rows="18"
                  class="min-h-[460px] w-full rounded-[1.15rem] border border-slate-800/0 bg-transparent px-2 py-2 font-mono text-sm leading-7 text-slate-100 transition-colors focus:border-primary/0 focus-visible:outline-none"
                  spellcheck="false"
                ></textarea>
              </div>

              <div class="rounded-[1.45rem] border border-border/80 bg-surface-muted/70 p-4">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('rules.parsedStateEyebrow') }}</p>
                    <h4 class="mt-2 text-base font-semibold text-text">{{ t('rules.normalizedPreview') }}</h4>
                    <p class="mt-1.5 text-sm leading-6 text-muted">{{ t('rules.normalizedPreviewDescription') }}</p>
                  </div>
                  <span
                    class="rounded-full border px-3 py-1 text-[11px] font-medium"
                    :class="
                      parseError
                        ? 'border-danger/20 bg-danger/10 text-danger'
                        : 'border-success/20 bg-success/10 text-success'
                    "
                  >
                    {{ parseError ? t('rules.invalidJson') : t('rules.validJson') }}
                  </span>
                </div>

                <pre
                  v-if="normalizedConditionJson"
                  class="mt-4 max-h-[28rem] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100"
                >{{ normalizedConditionJson }}</pre>
                <div
                  v-else
                  class="mt-4 rounded-xl border border-dashed border-border/80 bg-surface px-4 py-8 text-sm leading-6 text-muted"
                >
                  {{ t('rules.normalizedPreviewEmpty') }}
                </div>
              </div>
            </div>

            <div class="mt-5 rounded-[1.25rem] border border-border/80 bg-surface-muted/62 px-4 py-4">
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">
                {{ t('rules.editorNotesEyebrow') }}
              </p>
              <div class="mt-4 grid gap-3 md:grid-cols-3 text-sm leading-6 text-muted">
                <p>{{ t('rules.editorNoteAlign') }}</p>
                <p>{{ t('rules.editorNoteFields') }}</p>
                <p :class="parseError ? 'text-danger' : 'text-success'">
                  {{
                    parseError
                      ? t('rules.editorNoteFixJson')
                      : t('rules.editorNoteSynced')
                  }}
                </p>
              </div>
            </div>
          </div>
        </AppCard>

      <AppAlert v-if="parseError" class="border-danger/20 bg-danger/8 text-danger shadow-none">
        {{ parseError }}
      </AppAlert>

      <AppAlert v-else-if="nameError" class="border-danger/20 bg-danger/8 text-danger shadow-none">
        {{ nameError }}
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

      <div
        class="grid gap-6"
        :class="
          isEditMode
            ? ''
            : 'xl:grid-cols-[minmax(0,0.92fr)_minmax(360px,1.08fr)] xl:items-start'
        "
      >
        <AppCard
          muted
          class="space-y-4 rounded-[1.7rem] border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.94),hsl(var(--surface-muted)/0.78))] shadow-[0_20px_48px_rgba(15,23,42,0.08)]"
        >
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('rules.transportEyebrow') }}</p>
            <h3 class="mt-2 text-base font-semibold text-text">{{ t('rules.payloadPreview') }}</h3>
            <p class="mt-1 text-sm leading-6 text-muted">{{ payloadPreviewHint }}</p>
          </div>

          <div v-if="payloadPreview" class="space-y-4">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full border border-border/80 bg-surface px-3 py-1 text-xs font-medium text-muted">
                {{ t('rules.requestMethod') }}: {{ requestMethodLabel }}
              </span>
              <span class="rounded-full border border-border/80 bg-surface px-3 py-1 text-xs font-medium text-muted">
                {{ t('rules.payloadEnabled') }}:
                {{ payloadPreview.enabled ? t('common.enabled') : t('common.disabled') }}
              </span>
              <span class="rounded-full border border-border/80 bg-surface px-3 py-1 text-xs font-medium text-muted">
                {{ t('rules.payloadName') }}:
                {{ payloadPreview.name || t('common.empty') }}
              </span>
            </div>

            <pre
              class="overflow-auto rounded-[1.4rem] border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100"
            >{{ JSON.stringify(payloadPreview, null, 2) }}</pre>
          </div>

          <AppAlert v-else>
            {{ t('rules.payloadInvalid') }}
          </AppAlert>
        </AppCard>

        <AppCard
          v-if="!isEditMode"
          muted
          class="self-start rounded-[1.6rem] border-border/80 bg-surface/92 shadow-[0_16px_40px_rgba(15,23,42,0.05)] xl:sticky xl:top-24"
        >
          <div class="space-y-4 border-b border-border/70 pb-5">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">
                  {{ t('rules.templates') }}
                </p>
                <h3 class="mt-2 text-base font-semibold text-text">{{ t('rules.templates') }}</h3>
                <p class="mt-1 text-sm leading-6 text-muted">{{ t('rules.templatesHint') }}</p>
              </div>
              <span class="rounded-full border border-border/70 bg-surface-muted/90 px-3 py-1 text-xs font-medium text-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
                {{ ruleTemplates.length }}
              </span>
            </div>

            <div class="rounded-[1rem] border border-border/70 bg-surface-muted/60 px-4 py-3 text-sm leading-6 text-muted">
              {{ t('rules.templateApplyAction') }} / {{ t('common.use') }}
            </div>

            <AppAlert v-if="templateActionError" class="border-danger/20 bg-danger/8 text-danger shadow-none">
              {{ templateActionError }}
            </AppAlert>

            <p v-if="templatesLoading" class="text-sm text-muted">
              {{ t('common.loading') }}
            </p>

            <p v-else-if="ruleTemplates.length === 0" class="text-sm text-muted">
              {{ t('rules.templateEmpty') }}
            </p>
          </div>

          <div
            v-if="!templatesLoading && ruleTemplates.length > 0"
            class="mt-5 space-y-3 xl:max-h-[42rem] xl:overflow-auto xl:pr-1"
          >
            <div
              v-for="template in ruleTemplates"
              :key="template.key"
              class="group rounded-[1.2rem] border border-border/70 bg-surface/94 px-4 py-4 transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/15 hover:bg-surface hover:shadow-[0_16px_32px_rgba(14,165,233,0.08)]"
            >
              <div class="flex items-start justify-between gap-4">
                <div class="min-w-0">
                  <div class="inline-flex rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                    {{ alertRuleTypeLabels[template.type] }}
                  </div>
                  <p class="mt-3 text-sm font-semibold text-text">{{ template.name }}</p>
                  <p class="mt-2 line-clamp-2 text-sm leading-6 text-muted">{{ template.description }}</p>
                </div>
              </div>

              <div class="mt-4 flex flex-wrap items-center gap-2">
                <AppButton
                  size="sm"
                  variant="secondary"
                  :disabled="Boolean(templateActionKey)"
                  @click="applyTemplateToForm(template)"
                >
                  {{ t('rules.templateApplyAction') }}
                </AppButton>
                <AppButton
                  size="sm"
                  variant="secondary"
                  :disabled="Boolean(templateActionKey)"
                  @click="handleCreateFromTemplate(template)"
                >
                  {{ templateActionKey === template.key ? t('common.saving') : t('common.use') }}
                </AppButton>
                <span class="ml-auto text-xs text-muted">
                  {{ alertSeverityLabels[template.severity] }}
                </span>
              </div>
            </div>
          </div>
        </AppCard>
      </div>
    </div>
  </div>
</template>

