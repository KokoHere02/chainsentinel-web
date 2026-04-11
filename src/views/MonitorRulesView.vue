<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { RouterView } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'

import {
  AppAlert,
  AppButton,
  AppCard,
  AppEmptyState,
  AppInput,
  AppLoadingState,
  AppSelect,
  FilterBar,
  PageHeader,
  StatCard,
} from '../components/ui'
import { provideRulesPageContext, useRulesPage } from '../composables/useRulesPage'

const rulesPage = useRulesPage()
const route = useRoute()
const router = useRouter()
const feedbackMessage = computed(() => {
  if (route.query.deleted === '1') {
    return rulesPage.t('rules.deleteSuccess')
  }

  if (route.query.templateCreated === '1') {
    return rulesPage.t('rules.templateCreateSuccess')
  }

  return ''
})

watchEffect(() => {
  if (route.query.deleted !== '1' && route.query.templateCreated !== '1') {
    return
  }

  window.setTimeout(() => {
    const { deleted, templateCreated, ...restQuery } = route.query

    void router.replace({
      name: String(route.name),
      params: route.params,
      query: restQuery,
    })
  }, 1800)
})

provideRulesPageContext(rulesPage)

const {
  t,
  loading,
  errorMessage,
  rules,
  selectedRule,
  filters,
  stats,
  typeOptions,
  enabledOptions,
  fetchRules,
  selectRule,
  onTypeModelChange,
  onEnabledModelChange,
  alertRuleTypeLabels,
  alertSeverityLabels,
} = rulesPage
</script>

<template>
  <section class="space-y-6">
    <AppAlert v-if="feedbackMessage">
      {{ feedbackMessage }}
    </AppAlert>

    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <StatCard
        v-for="item in stats"
        :key="item.label"
        :label="item.label"
        :value="item.value"
      />
    </div>

    <FilterBar>
      <AppInput
        v-model="filters.keyword"
        type="text"
        :placeholder="t('rules.searchPlaceholder')"
        class="flex-1"
      />

      <AppSelect
        :model-value="filters.type ?? ''"
        :options="typeOptions"
        @update:model-value="onTypeModelChange"
      />

      <AppSelect
        :model-value="filters.enabled === undefined ? '' : String(filters.enabled)"
        :options="enabledOptions"
        @update:model-value="onEnabledModelChange"
      />

      <AppButton @click="fetchRules">{{ t('common.search') }}</AppButton>
    </FilterBar>

    <AppAlert v-if="errorMessage">
      {{ errorMessage }}
    </AppAlert>

    <div class="items-start gap-6 xl:grid xl:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[300px_minmax(0,1fr)]">
      <AppCard class="self-start rounded-[1.6rem] border-border/80 bg-surface/96 shadow-[0_16px_40px_rgba(15,23,42,0.05)]">
        <div class="mb-4 flex items-center justify-between">
          <PageHeader :title="t('rules.rulesList')" :description="t('rules.rulesLoadedFrom')" />
          <div class="flex items-center gap-3">
            <span class="rounded-full border border-border/70 bg-surface-muted/90 px-3 py-1 text-xs font-medium text-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
              {{ rules.length }} {{ t('common.items') }}
            </span>
            <AppButton size="sm" variant="secondary" @click="router.push({ name: 'monitor-rule-create' })">
              {{ t('common.create') }}
            </AppButton>
          </div>
        </div>

        <AppLoadingState v-if="loading" :label="t('rules.loadingRules')" />

        <AppEmptyState
          v-else-if="rules.length === 0"
          :title="t('rules.noRules')"
        />

        <div v-else class="space-y-2.5">
          <article
            v-for="item in rules"
            :key="item.id"
            class="cursor-pointer rounded-[1.25rem] border px-3.5 py-3 transition-[border-color,background-color,transform] duration-200"
            :class="
              selectedRule?.id === item.id
                ? 'border-primary/25 bg-primary/8 shadow-[0_10px_24px_rgba(59,130,246,0.08)]'
                : 'border-border/80 hover:-translate-y-0.5 hover:border-primary/25 hover:bg-primary/5'
            "
            @click="selectRule(item)"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-text">{{ item.name }}</p>
                <p class="mt-1 truncate text-xs text-muted">
                  {{ alertRuleTypeLabels[item.type] }} / {{ alertSeverityLabels[item.severity] }}
                </p>
              </div>
              <span
                class="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium"
                :class="item.enabled ? 'bg-success/10 text-success' : 'bg-surface-muted text-muted'"
              >
                {{ item.enabled ? t('common.enabled') : t('common.disabled') }}
              </span>
            </div>
          </article>
        </div>
      </AppCard>

      <AppCard class="self-start rounded-[1.75rem] border-border/80 bg-surface/96 shadow-[0_18px_48px_rgba(15,23,42,0.06)]">
        <RouterView />
      </AppCard>
    </div>
  </section>
</template>
