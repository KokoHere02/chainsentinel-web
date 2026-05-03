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
  <section class="space-y-8 pb-10">
    <!-- Header: HUD Accent -->
    <header class="relative px-8 py-10 rounded-[2.5rem] border border-white/5 bg-surface/5 backdrop-blur-3xl overflow-hidden">
      <div class="absolute top-0 right-0 p-6 flex gap-2">
         <div v-for="i in 3" :key="i" class="h-1 w-4 bg-primary/20 rounded-full"></div>
      </div>
      <div class="relative z-10 flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
        <div class="max-w-2xl">
          <div class="flex items-center gap-3 mb-4">
             <div class="h-2 w-2 rounded-full bg-primary animate-pulse"></div>
             <span class="text-[10px] font-black uppercase tracking-[0.4em] text-primary/80">{{ t('alerts.streamEyebrow') }}</span>
          </div>
          <h2 class="text-4xl font-black tracking-tight text-text sm:text-5xl">{{ t('alerts.streamTitle') }}</h2>
          <p class="mt-4 text-base font-medium leading-relaxed text-muted/70">
            {{ t('alerts.streamDescription') }}
          </p>
        </div>
        
        <div class="flex gap-4">
          <div v-for="(val, _, idx) in { triage: t('alerts.triageValue'), delivery: t('alerts.deliveryValue') }" :key="idx" class="hud-bracket rounded-2xl p-6 min-w-[160px]">
            <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted/60">{{ idx === 0 ? t('alerts.triageLabel') : t('alerts.deliveryLabel') }}</p>
            <p class="mt-2 text-2xl font-black text-text">{{ val }}</p>
          </div>
        </div>
      </div>
    </header>

    <!-- Filter Bar: Minimal HUD style -->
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

    <!-- Terminal Style List -->
    <div class="relative min-h-[400px]">
      <div v-if="loading && rows.length === 0" class="absolute inset-0 flex items-center justify-center">
         <AppLoadingState :label="t('alerts.loadingAlerts')" />
      </div>

      <AppEmptyState v-if="!loading && rows.length === 0" :title="t('alerts.noAlerts')" />

      <div v-if="rows.length > 0" class="space-y-4">
        <div
          v-for="item in rows"
          :key="item.id"
          class="group relative flex items-center gap-6 p-6 rounded-[1.5rem] transition-all hover:bg-primary/5 border border-transparent hover:border-primary/10"
        >
          <!-- Left Status Indicator -->
          <div class="relative shrink-0 w-12 flex flex-col items-center">
             <div class="text-[10px] font-black opacity-20 group-hover:opacity-100 mb-2">#{{ item.id }}</div>
             <div class="h-8 w-1 rounded-full transition-all group-hover:h-12" :class="getSeverityClass(item).replace('text-', 'bg-')"></div>
          </div>

          <!-- Main Content -->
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

          <!-- Actions -->
          <div class="shrink-0">
            <AppButton
              variant="ghost"
              size="sm"
              class="rounded-xl border border-primary/20 hover:bg-primary/10"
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
