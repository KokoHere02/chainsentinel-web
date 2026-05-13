<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useRouter } from 'vue-router'

import {
  AppButton,
  AppEmptyState,
  FilterBar,
  AppInput,
  AppLoadingState,
  PaginationBar,
  AppSelect,
} from '../components/ui'
import { useAlertsPage } from '../composables/useAlertsPage'

const {
  t,
  loading,
  retryingAlertId,
  alertPage,
  filters,
  severityOptions,
  rows,
  currentPage,
  totalPages,
  canGoPrevious,
  canGoNext,
  canRetryAlerts,
  fetchAlerts,
  onRetry,
  onSeverityModelChange,
  previousPage,
  nextPage,
  getSeverityText,
  getSeverityClass,
  formatFallbackValue,
} = useAlertsPage()

const route = useRoute()
const router = useRouter()
let syncingFromRoute = false
const searchFeedback = computed(() => {
  const parts: string[] = []
  if (route.query.ruleId) parts.push(`ruleId=${String(route.query.ruleId)}`)
  if (route.query.sendStatus) parts.push(`sendStatus=${String(route.query.sendStatus)}`)
  if (route.query.severity) parts.push(`severity=${String(route.query.severity)}`)
  return parts.join(', ')
})

function normalizeQueryValue(value: unknown) {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value[0] || ''
  return ''
}

function clearSearchFeedback() {
  filters.value.ruleId = undefined
  filters.value.sendStatus = undefined
  filters.value.severity = undefined
  filters.value.page = 0
  void router.replace({
    query: {
      ...route.query,
      ruleId: undefined,
      sendStatus: undefined,
      severity: undefined,
    },
  })
  void fetchAlerts()
}

onMounted(() => {
  syncingFromRoute = true
  const ruleIdRaw = route.query.ruleId
  const sendStatusRaw = route.query.sendStatus
  const severityRaw = route.query.severity

  if (typeof ruleIdRaw === 'string' && ruleIdRaw.trim()) {
    filters.value.ruleId = Number.parseInt(ruleIdRaw, 10) || undefined
  }

  if (typeof sendStatusRaw === 'string' && sendStatusRaw.trim()) {
    filters.value.sendStatus = sendStatusRaw.trim()
  }

  if (typeof severityRaw === 'string' && severityRaw.trim()) {
    const normalized = severityRaw.trim().toUpperCase()
    if (normalized === 'LOW' || normalized === 'MEDIUM' || normalized === 'HIGH' || normalized === 'CRITICAL') {
      filters.value.severity = normalized
    }
  }

  if (ruleIdRaw || sendStatusRaw || severityRaw) {
    filters.value.page = 0
    void fetchAlerts()
  }
  syncingFromRoute = false
})

watch(
  () => [filters.value.ruleId, filters.value.sendStatus, filters.value.severity],
  () => {
    if (syncingFromRoute) return

    const nextQuery: Record<string, string> = {}
    const ruleId = filters.value.ruleId
    const sendStatus = (filters.value.sendStatus || '').trim()
    const severity = filters.value.severity

    if (ruleId !== undefined && ruleId !== null && Number.isFinite(Number(ruleId))) {
      nextQuery.ruleId = String(ruleId)
    }
    if (sendStatus) {
      nextQuery.sendStatus = sendStatus
    }
    if (severity) {
      nextQuery.severity = severity
    }

    const currentRuleId = normalizeQueryValue(route.query.ruleId)
    const currentSendStatus = normalizeQueryValue(route.query.sendStatus)
    const currentSeverity = normalizeQueryValue(route.query.severity)

    if (
      currentRuleId === (nextQuery.ruleId || '') &&
      currentSendStatus === (nextQuery.sendStatus || '') &&
      currentSeverity === (nextQuery.severity || '')
    ) {
      return
    }

    void router.replace({
      query: {
        ...route.query,
        ruleId: nextQuery.ruleId || undefined,
        sendStatus: nextQuery.sendStatus || undefined,
        severity: nextQuery.severity || undefined,
      },
    })
  },
)
</script>

<template>
  <section class="space-y-4 pb-8">
    <header class="flex items-center justify-between border-b border-border/70 pb-3">
      <div class="flex min-w-0 items-center gap-3">
        <span class="h-2 w-2 rounded-full bg-primary shadow-[0_0_12px_hsl(var(--primary)/0.75)]"></span>
        <h1 class="truncate text-base font-semibold uppercase text-text">{{ t('routes.alerts') }}</h1>
      </div>
    </header>

    <FilterBar>
      <template #filters>
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <AppSelect
            :model-value="filters.severity ?? ''"
            :options="severityOptions"
            @update:model-value="onSeverityModelChange"
          />
          <AppInput
            v-model="filters.sendStatus"
            type="text"
            :placeholder="t('alerts.sendStatus')"
          />
          <AppInput
            v-model="filters.ruleId"
            type="number"
            min="1"
            :placeholder="t('alerts.ruleId')"
          />
        </div>
      </template>
      <template #actions>
        <AppButton @click="fetchAlerts">{{ t('common.search') }}</AppButton>
      </template>
    </FilterBar>

    <AppAlert v-if="searchFeedback" variant="info" class="rounded-2xl">
      <div class="flex items-center justify-between gap-3">
        <span>{{ t('common.searchApplied', { value: searchFeedback }) }}</span>
        <AppButton size="sm" variant="secondary" @click="clearSearchFeedback">{{ t('common.clear') }}</AppButton>
      </div>
    </AppAlert>

    <div class="relative min-h-[400px]">
      <div v-if="loading && rows.length === 0" class="absolute inset-0 flex items-center justify-center">
         <AppLoadingState :label="t('alerts.loadingAlerts')" />
      </div>

      <AppEmptyState v-if="!loading && rows.length === 0" :title="t('alerts.noAlerts')" />

      <div v-if="rows.length > 0" class="space-y-2">
        <div
          v-for="item in rows"
          :key="item.id"
          class="group relative flex items-center gap-5 border border-transparent px-4 py-4 transition-colors hover:border-primary/10 hover:bg-primary/5"
        >
          <div class="relative shrink-0 w-12 flex flex-col items-center">
             <div class="text-[10px] font-black opacity-20 group-hover:opacity-100 mb-2">#{{ item.id }}</div>
             <div class="h-8 w-1 transition-all group-hover:h-12" :class="getSeverityClass(item).replace('text-', 'bg-')"></div>
          </div>

          <div class="flex-1 grid grid-cols-1 md:grid-cols-[1fr_2fr_1fr] gap-6 items-center">
            <div>
              <p class="text-[10px] font-bold text-muted/60 uppercase tracking-widest mb-1">{{ t('alerts.severity') }}</p>
              <span class="text-sm font-black" :class="getSeverityClass(item)">{{ getSeverityText(item) }}</span>
            </div>
            
            <div>
              <p class="text-[10px] font-bold text-muted/60 uppercase tracking-widest mb-1">{{ t('alerts.payloadPreview') }}</p>
              <p class="text-sm font-medium text-text truncate max-w-md">{{ formatFallbackValue(item.sendStatus) }}</p>
              <p class="text-[10px] text-muted font-mono mt-1">Rule_ID: {{ formatFallbackValue(item.ruleId) }}</p>
            </div>

            <div class="text-right">
              <p class="text-[10px] font-bold text-muted/60 uppercase tracking-widest mb-1">{{ t('alerts.sentAt') }}</p>
              <p class="text-xs font-mono text-muted">{{ formatFallbackValue(item.sentAt) }}</p>
            </div>
          </div>

          <div class="shrink-0">
            <AppButton
              variant="ghost"
              size="sm"
              class="rounded border border-primary/20 hover:bg-primary/10"
              :disabled="retryingAlertId === item.id || !canRetryAlerts"
              :title="!canRetryAlerts ? t('alerts.retryForbidden') : ''"
              @click="onRetry(item)"
            >
              <span class="text-[10px] font-bold">{{ retryingAlertId === item.id ? t('alerts.retrying') : t('alerts.retry') }}</span>
            </AppButton>
          </div>
        </div>
      </div>
    </div>

    <PaginationBar
      :summary="t('alerts.pageSummary', { page: currentPage, totalPages, total: alertPage.total })"
      :prev-disabled="!canGoPrevious"
      :next-disabled="!canGoNext"
      @previous="previousPage"
      @next="nextPage"
    />
  </section>
</template>
