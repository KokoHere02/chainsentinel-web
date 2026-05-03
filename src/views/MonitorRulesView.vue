<script setup lang="ts">
import { computed, watch, watchEffect } from 'vue'
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import type { LocationQuery, LocationQueryRaw } from 'vue-router'

import {
  AppAlert,
  AppButton,
  AppCard,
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
  <section class="space-y-6">
    <AppAlert v-if="feedbackMessage">
      {{ feedbackMessage }}
    </AppAlert>
    <AppAlert v-if="searchFeedback" variant="info">
      <div class="flex items-center justify-between gap-3">
        <span>{{ t('common.searchApplied', { value: searchFeedback }) }}</span>
        <AppButton size="sm" variant="secondary" @click="clearSearchFeedback">{{ t('common.clear') }}</AppButton>
      </div>
    </AppAlert>

    <AppCard class="overflow-hidden">
      <div class="rounded-[1.5rem] border border-border/80 bg-[linear-gradient(135deg,hsl(var(--surface-muted)/0.8),transparent)] p-5">
        <div class="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div class="max-w-2xl">
            <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">{{ t('rules.workspaceEyebrow') }}</p>
            <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
              {{ t('rules.workspaceTitle') }}
            </h2>
            <p class="mt-3 text-sm leading-6 text-muted">
              {{ t('rules.workspaceDescription') }}
            </p>
          </div>
        </div>

        <div class="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div
            v-for="item in stats"
            :key="item.label"
            class="rounded-[1.2rem] border border-border/80 bg-surface/82 px-4 py-4"
          >
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ item.label }}</p>
            <p class="mt-3 text-2xl font-semibold tracking-[-0.03em] text-text">{{ item.value }}</p>
          </div>
        </div>

        <div class="mt-5">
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

            <div class="flex flex-wrap gap-4">
              <AppButton @click="fetchRules">{{ t('common.search') }}</AppButton>
              <AppButton
                variant="secondary"
                class="border-primary/45 bg-primary/12 text-primary hover:bg-primary/16"
                :disabled="!canWriteRules"
                :title="!canWriteRules ? t('rules.writeForbidden') : ''"
                @click="openCreateRuleEditor"
              >
                {{ t('common.create') }}
              </AppButton>
            </div>
          </FilterBar>
        </div>
      </div>
    </AppCard>

    <div class="items-start gap-5 xl:grid xl:grid-cols-[296px_minmax(0,1fr)] 2xl:grid-cols-[312px_minmax(0,1fr)]">
      <AppCard class="self-start overflow-hidden rounded-[1.75rem] border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.96),hsl(var(--surface-muted)/0.78))] shadow-[0_18px_48px_rgba(15,23,42,0.08)] xl:sticky xl:top-24">
        <div class="border-b border-border/80 px-5 py-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('rules.railEyebrow') }}</p>
              <h3 class="mt-2 text-lg font-semibold tracking-[-0.02em] text-text">{{ t('rules.rulesList') }}</h3>
              <p class="mt-1 text-sm leading-6 text-muted">{{ t('rules.rulesLoadedFrom') }}</p>
            </div>
            <span class="inline-flex shrink-0 whitespace-nowrap rounded-full border border-border/80 bg-surface/82 px-3 py-1 text-xs font-medium text-muted">
              {{ t('common.itemsCount', { count: rules.length }) }}
            </span>
          </div>
          <div class="mt-4">
            <AppButton block :disabled="!canWriteRules" :title="!canWriteRules ? t('rules.writeForbidden') : ''" @click="openCreateRuleEditor">
              {{ t('common.create') }}
            </AppButton>
          </div>
        </div>

        <div class="max-h-[calc(100vh-15rem)] overflow-y-auto px-3 py-3">

          <AppLoadingState v-if="loading" :label="t('rules.loadingRules')" />

          <AppEmptyState
            v-else-if="rules.length === 0"
            :title="t('rules.noRules')"
          />

          <div v-else class="space-y-1">
            <article
              v-for="item in rules"
              :key="item.id"
              class="cursor-pointer rounded-[0.95rem] border-l-2 px-3 py-2.5 transition-[border-color,background-color,color] duration-200"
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
              </div>
            </article>
          </div>
        </div>
      </AppCard>

      <AppCard
        :padded="false"
        class="self-start overflow-hidden rounded-[1.9rem] border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.97),hsl(var(--surface-muted)/0.72))] shadow-[0_24px_56px_rgba(15,23,42,0.09)]"
      >
        <div class="border-b border-border/80 px-5 py-4 sm:px-6">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('rules.focusedEyebrow') }}</p>
              <p class="mt-2 text-sm leading-6 text-muted">
                {{ t('rules.focusedDescription') }}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full border border-border/80 bg-surface/82 px-3 py-1 text-xs font-medium text-muted">
                {{ selectedRule ? selectedRule.name : t('rules.ruleDetail') }}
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

        <div class="px-5 py-5 sm:px-6 sm:py-6">
          <RouterView />
        </div>
      </AppCard>
    </div>
  </section>
</template>
