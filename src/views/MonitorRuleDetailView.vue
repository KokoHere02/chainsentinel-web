<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { deleteRule } from '../api'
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
const {
  t,
  detailLoading,
  actionRuleId,
  selectedRule,
  prettyConditionJson,
  parsedConditionEntries,
  toggleRule,
  fetchRules,
  alertRuleTypeLabels,
  alertSeverityLabels,
} = useRulesPageContext()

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

  try {
    await deleteRule(selectedRule.value.id)
    await fetchRules()
    await router.replace({
      name: 'monitor-rules-index',
      query: { deleted: '1' },
    })
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : t('rules.deleteFailed')
  } finally {
    deleteLoading.value = false
  }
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
      <div class="flex items-center gap-3">
        <span v-if="detailLoading && selectedRule" class="text-xs text-muted">
          {{ t('rules.loadingRuleDetail') }}
        </span>

        <AppButton
          v-if="selectedRule"
          variant="secondary"
          @click="router.push({ name: 'monitor-rule-edit', params: { id: String(selectedRule.id) } })"
        >
          {{ t('common.edit') }}
        </AppButton>

        <AppButton
          v-if="selectedRule"
          variant="danger"
          :disabled="deleteLoading"
          @click="handleDelete"
        >
          {{ deleteLoading ? t('common.deleting') : t('common.delete') }}
        </AppButton>

        <AppButton
          v-if="selectedRule"
          :variant="selectedRule.enabled ? 'danger' : 'primary'"
          :disabled="actionRuleId === selectedRule.id"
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
    <DetailFieldGrid>
      <DetailFieldItem :label="t('rules.name')" :value="selectedRule.name" break-mode="all" />
      <DetailFieldItem :label="t('rules.type')" :value="alertRuleTypeLabels[selectedRule.type]" />
      <DetailFieldItem :label="t('rules.severity')" :value="alertSeverityLabels[selectedRule.severity]" />
      <DetailFieldItem
        :label="t('rules.status')"
        :value="selectedRule.enabled ? t('common.enabled') : t('common.disabled')"
      />
    </DetailFieldGrid>

    <div class="rounded-2xl border border-border bg-surface-muted p-4">
      <p class="text-xs font-medium uppercase tracking-[0.12em] text-muted">
        {{ t('rules.conditionJson') }}
      </p>

      <div
        v-if="parsedConditionEntries.length > 0"
        class="mt-4 space-y-3"
      >
        <div
          v-for="entry in parsedConditionEntries"
          :key="entry.key"
          class="rounded-xl border border-border bg-surface p-4"
        >
          <p class="text-xs font-medium uppercase tracking-[0.12em] text-muted">
            {{ entry.key }}
          </p>

          <pre
            v-if="entry.isObject"
            class="mt-2 overflow-auto rounded-lg bg-slate-900 p-3 text-xs leading-6 text-slate-100"
          >{{ JSON.stringify(entry.value, null, 2) }}</pre>
          <p v-else class="mt-2 break-all text-sm font-medium text-text">
            {{ String(entry.value) }}
          </p>
        </div>
      </div>

      <pre
        v-else
        class="mt-3 overflow-auto rounded-xl bg-slate-900 p-4 text-xs leading-6 text-slate-100"
      >{{ prettyConditionJson }}</pre>
    </div>
  </div>

  <AppEmptyState v-else class="mt-6" :title="t('rules.selectRule')" />
</template>
