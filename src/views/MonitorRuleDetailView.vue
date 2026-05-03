<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { deleteRule, executeApi } from '../api'
import {
  AppAlert,
  AppButton,
  AppEmptyState,
  AppLoadingState,
  DetailFieldGrid,
  DetailFieldItem,
  PageHeader,
} from '../components/ui'
import { useRulesPageContext } from '../composables/useRulesPage'

const route = useRoute()
const router = useRouter()
const showSavedMessage = computed(() => route.query.saved === '1')
const deleteLoading = ref(false)
const actionError = ref('')
const statusToneClass = computed(() =>
  selectedRule.value?.enabled
    ? 'border-success/20 bg-success/10 text-success'
    : 'border-danger/20 bg-danger/10 text-danger',
)
const detailSummaryItems = computed(() => {
  if (!selectedRule.value) {
    return []
  }

  return [
    { label: t('rules.type'), value: alertRuleTypeLabels.value[selectedRule.value.type] },
    { label: t('rules.severity'), value: alertSeverityLabels.value[selectedRule.value.severity] },
    {
      label: t('rules.status'),
      value: selectedRule.value.enabled ? t('common.enabled') : t('common.disabled'),
    },
    { label: t('rules.detailEntries'), value: String(parsedConditionEntries.value.length || 1) },
  ]
})
const {
  t,
  detailLoading,
  actionRuleId,
  selectedRule,
  prettyConditionJson,
  parsedConditionEntries,
  canWriteRules,
  toggleRule,
  fetchRules,
  alertRuleTypeLabels,
  alertSeverityLabels,
} = useRulesPageContext()

function openEditRuleEditor() {
  if (!selectedRule.value?.id) {
    return
  }

  const { editor, ...restQuery } = route.query

  void router.push({
    name: 'monitor-rule-edit',
    params: { id: String(selectedRule.value.id) },
    query: restQuery,
  })
}

watchEffect(() => {
  if (route.query.saved !== '1') {
    return
  }

  window.setTimeout(() => {
    const { saved, ...restQuery } = route.query

    void router.replace({
      name: String(route.name),
      params: route.params,
      query: restQuery,
    })
  }, 1800)
})

async function handleDelete() {
  if (!selectedRule.value || deleteLoading.value) {
    return
  }

  if (!window.confirm(t('rules.deleteConfirm'))) {
    return
  }

  deleteLoading.value = true
  actionError.value = ''

  await executeApi({
    request: async () => {
      await deleteRule(selectedRule.value!.id)
      await fetchRules()
      await router.replace({
        name: 'monitor-rules-index',
        query: { deleted: '1' },
      })
    },
    fallbackMessage: t('rules.deleteFailed'),
    onError: (message) => {
      actionError.value = message
    },
    onFinally: () => {
      deleteLoading.value = false
    },
  })
}
</script>

<template>
  <AppAlert v-if="showSavedMessage" class="mb-4">
    {{ t('rules.saveSuccess') }}
  </AppAlert>

  <AppAlert v-if="actionError" class="mb-4">
    {{ actionError }}
  </AppAlert>

  <PageHeader :title="t('rules.ruleDetail')" :description="t('rules.ruleDetailLoadedFrom')">
    <template #actions>
      <div class="flex flex-wrap items-center gap-3">
        <span v-if="detailLoading && selectedRule" class="text-xs text-muted">
          {{ t('rules.loadingRuleDetail') }}
        </span>

        <AppButton
          v-if="selectedRule"
          variant="secondary"
          :disabled="!canWriteRules"
          :title="!canWriteRules ? t('rules.writeForbidden') : ''"
          @click="openEditRuleEditor"
        >
          {{ t('common.edit') }}
        </AppButton>

        <AppButton
          v-if="selectedRule"
          variant="danger"
          :disabled="deleteLoading || !canWriteRules"
          :title="!canWriteRules ? t('rules.writeForbidden') : ''"
          @click="handleDelete"
        >
          {{ deleteLoading ? t('common.deleting') : t('common.delete') }}
        </AppButton>

        <AppButton
          v-if="selectedRule"
          :variant="selectedRule.enabled ? 'danger' : 'primary'"
          :disabled="actionRuleId === selectedRule.id || !canWriteRules"
          :title="!canWriteRules ? t('rules.writeForbidden') : ''"
          @click="toggleRule(selectedRule)"
        >
          {{
            actionRuleId === selectedRule.id
              ? t('common.updating')
              : selectedRule.enabled
                ? t('common.disabled')
                : t('common.enabled')
          }}
        </AppButton>
      </div>
    </template>
  </PageHeader>

  <AppLoadingState
    v-if="detailLoading && !selectedRule"
    class="mt-6"
    :label="t('rules.loadingRuleDetail')"
  />

  <div v-else-if="selectedRule" class="mt-6 space-y-6">
    <div class="rounded-[1.35rem] border border-border/80 bg-surface-muted/60 p-4">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">{{ t('rules.detailInspector') }}</p>
          <h3 class="mt-2 truncate text-xl font-semibold tracking-[-0.02em] text-text">{{ selectedRule.name }}</h3>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="ui-chip">
            ID {{ selectedRule.id }}
          </span>
          <span class="rounded-full border px-3 py-1 text-xs font-medium" :class="statusToneClass">
            {{ selectedRule.enabled ? t('common.enabled') : t('common.disabled') }}
          </span>
        </div>
      </div>
    </div>

    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="item in detailSummaryItems"
        :key="item.label"
        class="rounded-[1.1rem] border border-border/80 bg-surface/82 px-4 py-3"
      >
        <p class="text-[11px] uppercase tracking-[0.16em] text-muted">{{ item.label }}</p>
        <p class="mt-2 text-sm font-semibold text-text">{{ item.value }}</p>
      </div>
    </div>

    <DetailFieldGrid>
      <DetailFieldItem :label="t('rules.name')" :value="selectedRule.name" break-mode="all" />
      <DetailFieldItem :label="t('rules.type')" :value="alertRuleTypeLabels[selectedRule.type]" />
      <DetailFieldItem :label="t('rules.severity')" :value="alertSeverityLabels[selectedRule.severity]" />
      <DetailFieldItem
        :label="t('rules.status')"
        :value="selectedRule.enabled ? t('common.enabled') : t('common.disabled')"
      />
    </DetailFieldGrid>

    <div class="rounded-[1.45rem] border border-border/80 bg-surface-muted/72 p-5">
      <div class="flex items-start justify-between gap-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('rules.detailParsedView') }}</p>
          <p class="mt-2 text-sm leading-6 text-muted">{{ t('rules.detailParsedDescription') }}</p>
        </div>
        <span class="ui-chip">
          {{ t('rules.detailEntriesCount', { count: parsedConditionEntries.length || 1 }) }}
        </span>
      </div>

      <div
        v-if="parsedConditionEntries.length > 0"
        class="mt-4 space-y-3"
      >
        <div
          v-for="entry in parsedConditionEntries"
          :key="entry.key"
          class="rounded-[1.25rem] border border-border/80 bg-surface/82 p-4"
        >
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
            {{ entry.key }}
          </p>

          <pre
            v-if="entry.isObject"
            class="mt-3 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-5 text-xs leading-6 text-slate-100"
          >{{ JSON.stringify(entry.value, null, 2) }}</pre>
          <p v-else class="mt-3 break-all text-sm font-medium leading-6 text-text">
            {{ String(entry.value) }}
          </p>
        </div>
      </div>

      <pre
        v-else
        class="mt-4 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-5 text-xs leading-6 text-slate-100"
      >{{ prettyConditionJson }}</pre>
    </div>

    <div class="rounded-[1.45rem] border border-border/80 bg-surface/82 p-5 shadow-soft">
      <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('rules.detailRawJson') }}</p>
      <p class="mt-2 text-sm leading-6 text-muted">
        {{ t('rules.detailRawDescription') }}
      </p>
      <pre
        class="mt-4 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-5 text-xs leading-6 text-slate-100"
      >{{ prettyConditionJson }}</pre>
    </div>
  </div>

  <AppEmptyState v-else class="mt-6" :title="t('rules.selectRule')" />
</template>
