<script setup lang="ts">
import { computed, watch, watchEffect } from 'vue'
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import type { LocationQuery, LocationQueryRaw } from 'vue-router'

import {
  AppAlert,
  AppButton,
  AppEmptyState,
  AppInput,
  AppLoadingState,
  AppSelect,
  FilterBar,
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
const searchFeedback = computed(() => {
  const parts: string[] = []
  if (route.query.keyword) parts.push(`keyword=${String(route.query.keyword)}`)
  if (route.query.type) parts.push(`type=${String(route.query.type)}`)
  if (route.query.enabled !== undefined) parts.push(`enabled=${String(route.query.enabled)}`)
  return parts.join(', ')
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
  rules,
  selectedRule,
  filters,
  stats,
  typeOptions,
  enabledOptions,
  canWriteRules,
  fetchRules,
  selectRule,
  onTypeModelChange,
  onEnabledModelChange,
  alertRuleTypeLabels,
  alertSeverityLabels,
} = rulesPage

function openCreateRuleEditor() {
  void router.push({
    name: 'monitor-rule-create',
    query: restQueryWithoutLegacyEditor(route.query),
  })
}

function openEditRuleEditor() {
  if (!selectedRule.value?.id) {
    return
  }

  void router.push({
    name: 'monitor-rule-edit',
    params: { id: String(selectedRule.value.id) },
    query: restQueryWithoutLegacyEditor(route.query),
  })
}

function restQueryWithoutLegacyEditor(query: LocationQuery): LocationQueryRaw {
  const { editor, ...rest } = query
  return rest as LocationQueryRaw
}

function clearSearchFeedback() {
  filters.value.keyword = ''
  filters.value.type = undefined
  filters.value.enabled = undefined
  void router.replace({
    query: {
      ...restQueryWithoutLegacyEditor(route.query),
      keyword: undefined,
      type: undefined,
      enabled: undefined,
    },
  })
  void fetchRules()
}

onMounted(() => {
  const keywordRaw = route.query.keyword
  const typeRaw = route.query.type
  const enabledRaw = route.query.enabled

  if (typeof keywordRaw === 'string' && keywordRaw.trim()) {
    filters.value.keyword = keywordRaw.trim()
  }
  if (typeof typeRaw === 'string' && (typeRaw === 'EVENT' || typeRaw === 'PRICE_THRESHOLD')) {
    filters.value.type = typeRaw
  }
  if (typeof enabledRaw === 'string' && (enabledRaw === 'true' || enabledRaw === 'false')) {
    filters.value.enabled = enabledRaw === 'true'
  }

  if (keywordRaw || typeRaw || enabledRaw) {
    void fetchRules()
  }
})

watch(
  () => [filters.value.keyword, filters.value.type, filters.value.enabled],
  () => {
    const keyword = (filters.value.keyword || '').trim()
    const type = filters.value.type
    const enabled = filters.value.enabled

    void router.replace({
      query: {
        ...restQueryWithoutLegacyEditor(route.query),
        keyword: keyword || undefined,
        type: type || undefined,
        enabled: enabled === undefined ? undefined : String(enabled),
      },
    })
  },
)
</script>

<template>
  <section class="space-y-4 pb-8">
    <header class="flex flex-col gap-3 border-b border-border/70 pb-3 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex min-w-0 items-center gap-3">
        <span class="h-2 w-2 rounded-full bg-primary shadow-[0_0_12px_hsl(var(--primary)/0.75)]"></span>
        <h1 class="truncate text-base font-semibold uppercase text-text">{{ t('routes.monitorRules') }}</h1>
        <span class="font-mono text-xs text-muted">{{ t('common.itemsCount', { count: rules.length }) }}</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <AppButton size="sm" @click="fetchRules">{{ t('common.search') }}</AppButton>
        <AppButton
          size="sm"
          variant="secondary"
          :disabled="!canWriteRules"
          :title="!canWriteRules ? t('rules.writeForbidden') : ''"
          @click="openCreateRuleEditor"
        >
          {{ t('common.create') }}
        </AppButton>
      </div>
    </header>

    <AppAlert v-if="feedbackMessage">
      {{ feedbackMessage }}
    </AppAlert>
    <AppAlert v-if="searchFeedback" variant="info">
      <div class="flex items-center justify-between gap-3">
        <span>{{ t('common.searchApplied', { value: searchFeedback }) }}</span>
        <AppButton size="sm" variant="secondary" @click="clearSearchFeedback">{{ t('common.clear') }}</AppButton>
      </div>
    </AppAlert>

    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="item in stats"
        :key="item.label"
        class="border border-border/80 bg-surface/58 px-4 py-3"
      >
        <p class="truncate text-[11px] font-semibold uppercase text-muted">{{ item.label }}</p>
        <p class="mt-2 font-mono text-xl font-semibold text-text">{{ item.value }}</p>
      </div>
    </div>

    <section class="ui-panel p-4">
      <FilterBar>
        <div class="grid flex-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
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
        </div>

        <div class="flex flex-wrap gap-2">
          <AppButton @click="fetchRules">{{ t('common.search') }}</AppButton>
          <AppButton
            variant="secondary"
            :disabled="!canWriteRules"
            :title="!canWriteRules ? t('rules.writeForbidden') : ''"
            @click="openCreateRuleEditor"
          >
            {{ t('common.create') }}
          </AppButton>
        </div>
      </FilterBar>
    </section>

    <div class="items-start gap-4 xl:grid xl:grid-cols-[320px_minmax(0,1fr)]">
      <section class="ui-panel self-start overflow-hidden xl:sticky xl:top-24">
        <div class="flex items-center justify-between gap-3 border-b border-border/80 px-4 py-3">
          <h2 class="text-sm font-semibold uppercase text-text">{{ t('rules.rulesList') }}</h2>
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs text-muted">{{ rules.length }}</span>
            <AppButton
              size="sm"
              :disabled="!canWriteRules"
              :title="!canWriteRules ? t('rules.writeForbidden') : ''"
              @click="openCreateRuleEditor"
            >
              {{ t('common.create') }}
            </AppButton>
          </div>
        </div>

        <div class="max-h-[calc(100vh-15rem)] overflow-y-auto px-2 py-2">
          <AppLoadingState v-if="loading" :label="t('rules.loadingRules')" />

          <AppEmptyState
            v-else-if="rules.length === 0"
            :title="t('rules.noRules')"
          />

          <div v-else class="space-y-1">
            <article
              v-for="item in rules"
              :key="item.id"
              class="cursor-pointer border-l-2 px-3 py-2.5 transition-colors duration-200"
              :class="
                selectedRule?.id === item.id
                  ? 'border-l-primary bg-primary/8'
                  : 'border-l-transparent bg-transparent hover:bg-surface/72'
              "
              @click="selectRule(item)"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-text">{{ item.name }}</p>
                  <p class="mt-1.5 truncate text-[10px] uppercase tracking-[0.18em] text-muted">
                    {{ alertRuleTypeLabels[item.type] }}
                  </p>
                </div>
                <span
                  class="mt-1 h-2 w-2 shrink-0 rounded-full"
                  :class="
                    item.enabled
                      ? 'bg-success shadow-[0_0_10px_hsl(var(--success)/0.45)]'
                      : 'bg-border-strong'
                  "
                />
              </div>

              <div class="mt-2 flex items-center gap-2 text-[10px] text-muted">
                <span
                  class="h-1.5 w-1.5 rounded-full"
                  :class="
                    item.severity === 'CRITICAL'
                      ? 'bg-rose-500'
                      : item.severity === 'HIGH'
                        ? 'bg-orange-500'
                        : item.severity === 'MEDIUM'
                          ? 'bg-amber-500'
                          : 'bg-teal-500'
                  "
                />
                <span>{{ alertSeverityLabels[item.severity] }}</span>
                <span class="text-border-strong">/</span>
                <span>#{{ item.id }}</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section class="ui-panel self-start overflow-hidden">
        <div class="border-b border-border/80 px-4 py-3">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 class="truncate text-sm font-semibold uppercase text-text">
              {{ selectedRule ? selectedRule.name : t('rules.ruleDetail') }}
            </h2>
            <div class="flex flex-wrap items-center gap-2">
              <span class="border border-border/80 bg-surface/82 px-2.5 py-1 text-xs font-medium text-muted">
                {{ selectedRule ? alertRuleTypeLabels[selectedRule.type] : '--' }}
              </span>
              <span v-if="selectedRule" class="border border-border/80 bg-surface/82 px-2.5 py-1 text-xs font-medium text-muted">
                {{ alertSeverityLabels[selectedRule.severity] }}
              </span>
              <AppButton
                v-if="selectedRule"
                size="sm"
                variant="secondary"
                :disabled="!canWriteRules"
                :title="!canWriteRules ? t('rules.writeForbidden') : ''"
                @click="openEditRuleEditor"
              >
                {{ t('common.edit') }}
              </AppButton>
            </div>
          </div>
        </div>

        <div class="px-4 py-4">
          <RouterView />
        </div>
      </section>
    </div>
  </section>
</template>
