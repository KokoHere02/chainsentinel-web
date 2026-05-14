<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { deleteRule, executeApi } from '../api'
import {
  AppAlert,
  AppButton,
  AppEmptyState,
  AppLoadingState,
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
const detailMetaItems = computed(() => {
  if (!selectedRule.value) {
    return []
  }

  return [
    { label: 'ID', value: String(selectedRule.value.id) },
    { label: t('rules.type'), value: alertRuleTypeLabels.value[selectedRule.value.type] },
    { label: t('rules.severity'), value: alertSeverityLabels.value[selectedRule.value.severity] },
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

  <AppLoadingState
    v-if="detailLoading && !selectedRule"
    :label="t('rules.loadingRuleDetail')"
  />

  <div v-else-if="selectedRule" class="space-y-4">
    <section class="border border-border/80 bg-surface/58">
      <div class="flex flex-col gap-3 border-b border-border/70 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="min-w-0 flex items-center gap-3">
          <span
            class="h-2 w-2 shrink-0 rounded-full"
            :class="selectedRule.enabled ? 'bg-success shadow-[0_0_10px_hsl(var(--success)/0.55)]' : 'bg-border-strong'"
          ></span>
          <h3 class="truncate text-sm font-semibold uppercase text-text">{{ selectedRule.name }}</h3>
          <span class="border px-2 py-0.5 text-[11px] font-medium" :class="statusToneClass">
            {{ selectedRule.enabled ? t('common.enabled') : t('common.disabled') }}
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span v-if="detailLoading" class="text-xs text-muted">
            {{ t('rules.loadingRuleDetail') }}
          </span>
          <AppButton
            size="sm"
            variant="secondary"
            :disabled="!canWriteRules"
            :title="!canWriteRules ? t('rules.writeForbidden') : ''"
            @click="openEditRuleEditor"
          >
            {{ t('common.edit') }}
          </AppButton>
          <AppButton
            size="sm"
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
          <AppButton
            size="sm"
            variant="danger"
            :disabled="deleteLoading || !canWriteRules"
            :title="!canWriteRules ? t('rules.writeForbidden') : ''"
            @click="handleDelete"
          >
            {{ deleteLoading ? t('common.deleting') : t('common.delete') }}
          </AppButton>
        </div>
      </div>

      <div class="grid divide-y divide-border/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        <div v-for="item in detailMetaItems" :key="item.label" class="px-4 py-3">
          <p class="text-[11px] font-semibold uppercase text-muted">{{ item.label }}</p>
          <p class="mt-1 truncate font-mono text-sm text-text">{{ item.value }}</p>
        </div>
      </div>
    </section>

    <section class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.8fr)]">
      <div class="border border-border/80 bg-surface/58">
        <div class="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
          <h3 class="text-sm font-semibold uppercase text-text">{{ t('rules.detailParsedView') }}</h3>
          <span class="font-mono text-xs text-muted">
            {{ parsedConditionEntries.length || 1 }}
          </span>
        </div>

        <div v-if="parsedConditionEntries.length > 0" class="divide-y divide-border/60">
          <div
            v-for="entry in parsedConditionEntries"
            :key="entry.key"
            class="grid gap-2 px-4 py-3 lg:grid-cols-[180px_minmax(0,1fr)]"
          >
            <p class="truncate font-mono text-xs uppercase text-muted">
              {{ entry.key }}
            </p>

            <pre
              v-if="entry.isObject"
              class="max-h-[320px] overflow-auto border border-slate-800 bg-slate-950 p-3 text-xs leading-6 text-slate-100"
            >{{ JSON.stringify(entry.value, null, 2) }}</pre>
            <p v-else class="break-all font-mono text-xs leading-6 text-text">
              {{ String(entry.value) }}
            </p>
          </div>
        </div>

        <pre
          v-else
          class="m-4 max-h-[420px] overflow-auto border border-slate-800 bg-slate-950 p-3 text-xs leading-6 text-slate-100"
        >{{ prettyConditionJson }}</pre>
      </div>

      <div class="border border-border/80 bg-surface/58">
        <div class="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
          <h3 class="text-sm font-semibold uppercase text-text">{{ t('rules.detailRawJson') }}</h3>
          <span class="font-mono text-xs text-muted">json</span>
        </div>
        <pre
          class="max-h-[520px] overflow-auto bg-slate-950 p-4 text-xs leading-6 text-slate-100"
        >{{ prettyConditionJson }}</pre>
      </div>
    </section>
  </div>

  <AppEmptyState v-else :title="t('rules.selectRule')" />
</template>
