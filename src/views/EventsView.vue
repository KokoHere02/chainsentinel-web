<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useRouter } from 'vue-router'
import { watch } from 'vue'
import {
  AppAlert,
  AppButton,
  AppCard,
  DataTableShell,
  AppEmptyState,
  FilterBar,
  AppInput,
  AppLoadingState,
  PaginationBar,
  AppSelect,
  VirtualRows,
} from '../components/ui'
import { eventsTableColumns, eventsTableLayout } from '../config/tableColumns'
import { useEventsPage } from '../composables/useEventsPage'

const {
  t,
  loading,
  eventPage,
  filters,
  statusOptions,
  rows,
  currentPage,
  totalPages,
  canGoPrevious,
  canGoNext,
  selectedQuickRange,
  browserTimeZone,
  searchEvents,
  onStatusModelChange,
  resetFilters,
  previousPage,
  nextPage,
  applyLast1Hour,
  applyLast24Hours,
  applyLast7Days,
  formatAddress,
  formatHash,
  formatEventAmount,
  formatEventConfirmations,
  formatEventDateTime,
  getStatusText,
  getStatusClass,
  getTokenTypeText,
} = useEventsPage()

const route = useRoute()
const router = useRouter()
let syncingFromRoute = false
const searchFeedback = computed(() => {
  const parts: string[] = []
  if (route.query.chain) parts.push(`chain=${String(route.query.chain)}`)
  if (route.query.address) parts.push(`address=${String(route.query.address)}`)
  if (route.query.status) parts.push(`status=${String(route.query.status)}`)
  return parts.join(', ')
})
const copiedValue = ref('')
const copiedLabel = ref('')
const copiedTimer = ref<number | null>(null)
const eventTableHeaders = computed(() => eventsTableColumns.map((column) => t(column.headerKey)))

function resolveAddressByColumn(item: (typeof rows.value)[number], columnKey: string) {
  return columnKey === 'fromAddress' ? item.fromAddress : item.toAddress
}

function resolveCopyLabel(columnKey: string, fallbackKey: string | undefined) {
  if (fallbackKey) return t(fallbackKey)
  return columnKey
}

async function copyText(value: string, label: string) {
  if (!value) {
    return
  }

  try {
    await navigator.clipboard.writeText(value)
    copiedValue.value = value
    copiedLabel.value = label

    if (copiedTimer.value) {
      window.clearTimeout(copiedTimer.value)
    }

    copiedTimer.value = window.setTimeout(() => {
      copiedValue.value = ''
      copiedLabel.value = ''
      copiedTimer.value = null
    }, 1200)
  } catch {
    // silently ignore clipboard failures
  }
}

function clearSearchFeedback() {
  filters.value.chain = undefined
  filters.value.address = undefined
  filters.value.status = undefined
  filters.value.startTime = undefined
  filters.value.endTime = undefined
  filters.value.page = 0
  void router.replace({
    query: {
      ...route.query,
      chain: undefined,
      address: undefined,
      status: undefined,
      startTime: undefined,
      endTime: undefined,
    },
  })
  searchEvents()
}

onMounted(() => {
  syncingFromRoute = true
  const chainRaw = route.query.chain
  const addressRaw = route.query.address
  const statusRaw = route.query.status
  const startTimeRaw = route.query.startTime
  const endTimeRaw = route.query.endTime

  if (typeof chainRaw === 'string' && chainRaw.trim()) {
    filters.value.chain = chainRaw.trim()
  }
  if (typeof addressRaw === 'string' && addressRaw.trim()) {
    filters.value.address = addressRaw.trim()
  }
  if (typeof statusRaw === 'string' && statusRaw.trim()) {
    const normalized = statusRaw.trim().toUpperCase()
    if (normalized === 'PENDING' || normalized === 'CONFIRMED' || normalized === 'REORGED') {
      filters.value.status = normalized
    }
  }
  if (typeof startTimeRaw === 'string' && startTimeRaw.trim()) {
    filters.value.startTime = startTimeRaw.trim()
  }
  if (typeof endTimeRaw === 'string' && endTimeRaw.trim()) {
    filters.value.endTime = endTimeRaw.trim()
  }

  if (chainRaw || addressRaw || statusRaw || startTimeRaw || endTimeRaw) {
    searchEvents()
  }
  syncingFromRoute = false
})

watch(
  () => [filters.value.chain, filters.value.address, filters.value.status, filters.value.startTime, filters.value.endTime],
  () => {
    if (syncingFromRoute) return

    const chain = (filters.value.chain || '').trim()
    const address = (filters.value.address || '').trim()
    const status = filters.value.status || ''
    const startTime = (filters.value.startTime || '').trim()
    const endTime = (filters.value.endTime || '').trim()

    void router.replace({
      query: {
        ...route.query,
        chain: chain || undefined,
        address: address || undefined,
        status: status || undefined,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
      },
    })
  },
)
</script>

<template>
  <section class="space-y-6">
    <AppCard class="overflow-hidden">
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-2xl">
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('events.streamEyebrow') }}</p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">{{ t('events.streamTitle') }}</h2>
          <p class="mt-3 text-sm leading-6 text-muted">
            {{ t('events.streamDescription') }}
          </p>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 px-4 py-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('events.confirmedLabel') }}</p>
            <p class="mt-3 text-lg font-semibold text-text">{{ t('events.confirmedValue') }}</p>
            <p class="mt-2 text-sm leading-6 text-muted">{{ t('events.confirmedHint') }}</p>
          </div>
          <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 px-4 py-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('events.chainScopeLabel') }}</p>
            <p class="mt-3 text-lg font-semibold text-text">{{ t('events.chainScopeValue') }}</p>
            <p class="mt-2 text-sm leading-6 text-muted">{{ t('events.chainScopeHint') }}</p>
          </div>
        </div>
      </div>
    </AppCard>

    <FilterBar>
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-5 xl:flex-1">
        <AppInput
          v-model="filters.chain"
          type="text"
          :placeholder="t('events.chain')"
        />

        <AppInput
          v-model="filters.address"
          type="text"
          :placeholder="t('events.address')"
        />

        <AppSelect
          :model-value="filters.status ?? ''"
          :options="statusOptions"
          @update:model-value="onStatusModelChange"
        />

        <AppInput
          v-model="filters.startTime"
          type="datetime-local"
          :placeholder="t('events.startTime')"
        />

        <AppInput
          v-model="filters.endTime"
          type="datetime-local"
          :placeholder="t('events.endTime')"
        />
      </div>
      <div class="flex flex-wrap gap-4">
        <AppButton size="sm" :variant="selectedQuickRange === '1h' ? 'accent' : 'secondary'" @click="applyLast1Hour">{{ t('events.last1Hour') }}</AppButton>
        <AppButton size="sm" :variant="selectedQuickRange === '24h' ? 'accent' : 'secondary'" @click="applyLast24Hours">{{ t('events.last24Hours') }}</AppButton>
        <AppButton size="sm" :variant="selectedQuickRange === '7d' ? 'accent' : 'secondary'" @click="applyLast7Days">{{ t('events.last7Days') }}</AppButton>
        <AppButton @click="searchEvents">{{ t('common.search') }}</AppButton>
        <AppButton variant="secondary" @click="resetFilters">{{ t('common.reset') }}</AppButton>
      </div>
    </FilterBar>

    <div class="rounded-[1rem] border border-border/70 bg-surface/82 px-4 py-2 text-xs text-muted">
      {{ t('events.timezoneHint', { timezone: browserTimeZone }) }}
    </div>

    <AppAlert v-if="searchFeedback" variant="info">
      <div class="flex items-center justify-between gap-3">
        <span>{{ t('common.searchApplied', { value: searchFeedback }) }}</span>
        <AppButton size="sm" variant="secondary" @click="clearSearchFeedback">{{ t('common.clear') }}</AppButton>
      </div>
    </AppAlert>

    <div class="rounded-[1rem] border border-border/70 bg-surface/82 px-4 py-2 text-xs text-muted">
      {{ t('events.copyHint') }}
    </div>

    <div class="overflow-x-auto">
      <DataTableShell
        class="min-w-[1360px]"
        :columns-class="eventsTableLayout.columnsClass"
        :headers="eventTableHeaders"
      >
        <div
          v-if="loading && rows.length > 0"
          class="pointer-events-none absolute inset-x-0 top-[57px] z-10 flex justify-center"
        >
          <div class="mt-3 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs text-muted shadow-sm backdrop-blur">
            {{ t('events.loadingEvents') }}
          </div>
        </div>

        <AppLoadingState v-else-if="loading" :label="t('events.loadingEvents')" />

        <AppEmptyState v-if="!loading && rows.length === 0" :title="t('events.noEvents')" />

        <VirtualRows v-if="rows.length > 0" :rows="rows" :row-height="58" :max-height="620">
          <template #row="{ row }">
            <div :class="eventsTableLayout.rowClass">
              <template v-for="column in eventsTableColumns" :key="column.key">
                <span
                  v-if="column.renderType === 'status'"
                  class="min-w-0 truncate font-medium"
                  :class="[getStatusClass(row), column.alignClass]"
                >
                  {{ getStatusText(row) }}
                </span>
                <span v-else-if="column.renderType === 'chainNetwork'" class="min-w-0 truncate text-muted" :class="column.alignClass">
                  {{ row.chain }} / {{ row.network }}
                </span>
                <button
                  v-else-if="column.renderType === 'address'"
                  type="button"
                  class="min-w-0 truncate text-left text-muted transition-colors hover:text-text"
                  :class="column.alignClass"
                  :title="resolveAddressByColumn(row, column.key)"
                  @click="copyText(resolveAddressByColumn(row, column.key), resolveCopyLabel(column.key, column.copyLabelKey))"
                >
                  {{ formatAddress(resolveAddressByColumn(row, column.key)) }}
                </button>
                <span v-else-if="column.renderType === 'tokenType'" class="min-w-0 truncate text-text" :class="column.alignClass">
                  {{ getTokenTypeText(row) }}
                </span>
                <button
                  v-else-if="column.renderType === 'amount'"
                  type="button"
                  class="min-w-0 truncate text-left text-text transition-colors hover:text-primary"
                  :class="column.alignClass"
                  :title="`${formatEventAmount(row.amount)} ${row.symbol}`"
                  @click="copyText(String(row.amount), resolveCopyLabel(column.key, column.copyLabelKey))"
                >
                  {{ formatEventAmount(row.amount) }} {{ row.symbol }}
                </button>
                <span v-else-if="column.renderType === 'confirmations'" class="min-w-0 truncate text-muted" :class="column.alignClass">
                  {{ formatEventConfirmations(row.confirmations) }}
                </span>
                <button
                  v-else-if="column.renderType === 'hash'"
                  type="button"
                  class="min-w-0 truncate text-left text-muted transition-colors hover:text-text"
                  :class="column.alignClass"
                  :title="row.txHash"
                  @click="copyText(row.txHash, resolveCopyLabel(column.key, column.copyLabelKey))"
                >
                  {{ formatHash(row.txHash) }}
                </button>
                <span
                  v-else
                  class="min-w-0 whitespace-nowrap text-muted"
                  :class="column.alignClass"
                  :title="formatEventDateTime(row.occurredAt)"
                >
                  {{ formatEventDateTime(row.occurredAt) }}
                </span>
              </template>
            </div>
          </template>
        </VirtualRows>
      </DataTableShell>
    </div>

    <AppAlert
      v-if="copiedValue"
      class="border-border/80 bg-surface/88 text-muted shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
    >
      {{ t('events.copied', { field: copiedLabel }) }}
    </AppAlert>

    <PaginationBar
      :summary="t('events.pageSummary', { page: currentPage, totalPages, total: eventPage.total })"
      :prev-disabled="!canGoPrevious"
      :next-disabled="!canGoNext"
      @previous="previousPage"
      @next="nextPage"
    />
  </section>
</template>

