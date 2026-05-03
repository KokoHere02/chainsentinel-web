import { computed, inject, onMounted, provide, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { executeApi, getRuleById, getRules, setRuleEnabled } from '../api'
import { useAppStore } from '../stores/app'
import { useAuthStore } from '../stores/auth'
import { useEnumLabels } from './useEnumLabels'

import type { InjectionKey } from 'vue'
import type { AlertRule, AlertRuleListParams, AlertRuleType } from '../types'

type RulesPageContext = ReturnType<typeof useRulesPage>

const rulesPageContextKey: InjectionKey<RulesPageContext> = Symbol('rules-page-context')

function parseRuleId(value: unknown) {
  const normalized = Array.isArray(value) ? value[0] : value
  const id = Number(normalized)

  return Number.isInteger(id) && id > 0 ? id : null
}

function normalizeRuleType(value: unknown): AlertRuleType {
  if (typeof value === 'string') {
    const normalized = value.toUpperCase()
    if (normalized === 'PRICE' || normalized === 'PRICE_THRESHOLD') {
      return 'PRICE_THRESHOLD'
    }
  }

  return 'EVENT'
}

function normalizeRuleSeverity(value: unknown): AlertRule['severity'] {
  if (value === 'LOW' || value === 'MEDIUM' || value === 'HIGH' || value === 'CRITICAL') {
    return value
  }

  return 'MEDIUM'
}

function normalizeConditionJson(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }

  if (value && typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2)
    } catch {
      return '{}'
    }
  }

  return '{}'
}

function normalizeRuleFromApi(rule: AlertRule): AlertRule {
  const raw = rule as unknown as Record<string, unknown>

  return {
    ...rule,
    type: normalizeRuleType(raw.type),
    severity: normalizeRuleSeverity(raw.severity),
    enabled: Boolean(raw.enabled),
    conditionJson: normalizeConditionJson(raw.conditionJson ?? raw.condition),
  }
}

export function provideRulesPageContext(context: RulesPageContext) {
  provide(rulesPageContextKey, context)
}

export function useRulesPageContext() {
  const context = inject(rulesPageContextKey)

  if (!context) {
    throw new Error('Rules page context is not available')
  }

  return context
}

export function useRulesPage() {
  const route = useRoute()
  const router = useRouter()
  const { t } = useI18n()
  const appStore = useAppStore()
  const authStore = useAuthStore()
  const { alertRuleTypeLabels, alertSeverityLabels } = useEnumLabels()

  const loading = ref(false)
  const detailLoading = ref(false)
  const actionRuleId = ref<number | null>(null)
  const errorMessage = ref('')
  const rules = ref<AlertRule[]>([])
  const selectedRule = ref<AlertRule | null>(null)

  const filters = ref<AlertRuleListParams>({
    keyword: '',
  })

  const stats = computed(() => {
    const total = rules.value.length
    const enabled = rules.value.filter((item) => item.enabled).length
    const disabled = total - enabled
    const critical = rules.value.filter((item) => item.severity === 'CRITICAL').length

    return [
      { label: t('rules.totalRules'), value: String(total) },
      { label: t('rules.enabledRules'), value: String(enabled) },
      { label: t('rules.disabledRules'), value: String(disabled) },
      { label: t('rules.criticalRules'), value: String(critical) },
    ]
  })

  const prettyConditionJson = computed(() => {
    if (!selectedRule.value?.conditionJson) {
      return ''
    }

    try {
      return JSON.stringify(JSON.parse(selectedRule.value.conditionJson), null, 2)
    } catch {
      return selectedRule.value.conditionJson
    }
  })

  const parsedConditionEntries = computed(() => {
    if (!selectedRule.value?.conditionJson) {
      return []
    }

    try {
      const parsed = JSON.parse(selectedRule.value.conditionJson) as Record<string, unknown>

      return Object.entries(parsed).map(([key, value]) => ({
        key,
        value,
        isObject: typeof value === 'object' && value !== null,
      }))
    } catch {
      return []
    }
  })

  const typeOptions = computed<Array<{ label: string; value: AlertRuleType | '' }>>(() => [
    { label: t('rules.allTypes'), value: '' },
    { label: alertRuleTypeLabels.value.EVENT, value: 'EVENT' },
    { label: alertRuleTypeLabels.value.PRICE_THRESHOLD, value: 'PRICE_THRESHOLD' },
  ])

  const enabledOptions = computed(() => [
    { label: t('rules.allStatus'), value: '' },
    { label: t('common.enabled'), value: 'true' },
    { label: t('common.disabled'), value: 'false' },
  ])
  const canWriteRules = computed(() => authStore.hasAnyPermission(['rule:write']))

  function isCreateRoute() {
    return route.name === 'monitor-rule-create'
  }

  function isRuleBoundRoute() {
    return route.name === 'monitor-rule-detail' || route.name === 'monitor-rule-edit'
  }

  async function openRuleDetail(id: number, replace = false) {
    const navigationMethod = replace ? router.replace : router.push
    await navigationMethod({
      name: 'monitor-rule-detail',
      params: { id: String(id) },
    })
  }

  async function fetchRuleDetail(id: number) {
    if (selectedRule.value?.id === id) {
      return
    }

    detailLoading.value = true

    await executeApi({
      request: () => getRuleById(id),
      fallbackMessage: t('rules.loadingRuleDetail'),
      onSuccess: (data) => {
        selectedRule.value = normalizeRuleFromApi(data)
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, t('toastSources.rules'))
      },
      onFinally: () => {
        detailLoading.value = false
      },
    })
  }

  async function syncSelectedRuleFromRoute() {
    if (isCreateRoute()) {
      selectedRule.value = null
      return
    }

    const routeRuleId = parseRuleId(route.params.id)

    if (routeRuleId === null) {
      if (!isRuleBoundRoute()) {
        selectedRule.value = null
      }

      if (!loading.value && rules.value.length > 0 && route.name === 'monitor-rules-index') {
        await openRuleDetail(rules.value[0].id, true)
      }

      return
    }

    await fetchRuleDetail(routeRuleId)
  }

  async function fetchRules() {
    loading.value = true
    errorMessage.value = ''

    await executeApi({
      request: () =>
        getRules({
          keyword: filters.value.keyword?.trim() || undefined,
          type: filters.value.type,
          enabled: filters.value.enabled,
        }),
      fallbackMessage: t('rules.loadingRules'),
      onSuccess: async (data) => {
        rules.value = data.map(normalizeRuleFromApi)

        if (rules.value.length === 0) {
          selectedRule.value = null

          if (isRuleBoundRoute()) {
            await router.replace({ name: 'monitor-rules-index' })
          }

          return
        }

        if (isCreateRoute()) {
          return
        }

        const routeRuleId = parseRuleId(route.params.id)

        if (routeRuleId === null) {
          if (route.name === 'monitor-rules-index') {
            await openRuleDetail(rules.value[0].id, true)
          }

          return
        }

        await fetchRuleDetail(routeRuleId)
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, t('toastSources.rules'))
      },
      onFinally: () => {
        loading.value = false
      },
    })
  }

  function selectRule(rule: AlertRule) {
    if (selectedRule.value?.id === rule.id && route.name === 'monitor-rule-detail') {
      return
    }

    void openRuleDetail(rule.id)
  }

  async function toggleRule(rule: AlertRule) {
    if (!canWriteRules.value) {
      appStore.pushToast(t('rules.writeForbidden'), 'error', 3200, t('toastSources.rules'))
      return
    }

    actionRuleId.value = rule.id
    errorMessage.value = ''

    await executeApi({
      request: () => setRuleEnabled(rule.id, !rule.enabled),
      fallbackMessage: t('common.updating'),
      onSuccess: (updatedRule) => {
        rules.value = rules.value.map((item) => (item.id === updatedRule.id ? updatedRule : item))

        if (selectedRule.value?.id === updatedRule.id) {
          selectedRule.value = updatedRule
        }

        appStore.pushToast(
          updatedRule.enabled ? t('rules.enableSuccess') : t('rules.disableSuccess'),
          'success',
          3200,
          t('toastSources.rules'),
        )
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, t('toastSources.rules'))
      },
      onFinally: () => {
        actionRuleId.value = null
      },
    })
  }

  function onTypeModelChange(value: string) {
    filters.value.type = (value as AlertRuleType) || undefined
  }

  function onEnabledModelChange(value: string) {
    if (value === '') {
      filters.value.enabled = undefined
      return
    }

    filters.value.enabled = value === 'true'
  }

  watch(
    () => route.params.id,
    () => {
      void syncSelectedRuleFromRoute()
    },
  )

  onMounted(() => {
    void fetchRules()
  })

  return {
    t,
    loading,
    detailLoading,
    actionRuleId,
    errorMessage,
    rules,
    selectedRule,
    filters,
    stats,
    prettyConditionJson,
    parsedConditionEntries,
    typeOptions,
    enabledOptions,
    canWriteRules,
    fetchRules,
    fetchRuleDetail,
    selectRule,
    toggleRule,
    onTypeModelChange,
    onEnabledModelChange,
    alertRuleTypeLabels,
    alertSeverityLabels,
  }
}
