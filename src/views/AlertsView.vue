<script setup lang="ts">
import {
  AppAlert,
  AppButton,
  AppCard,
  DataTableShell,
  AppEmptyState,
  FilterBar,
  AppInput,
  AppLoadingState,
  AppSelect,
} from '../components/ui'
import { useAlertsPage } from '../composables/useAlertsPage'

const {
  t,
  loading,
  retryingAlertId,
  errorMessage,
  alertPage,
  filters,
  severityOptions,
  rows,
  currentPage,
  totalPages,
  canGoPrevious,
  canGoNext,
  fetchAlerts,
  onRetry,
  onSeverityModelChange,
  previousPage,
  nextPage,
  getSeverityText,
  getSeverityClass,
  formatFallbackValue,
} = useAlertsPage()
</script>

<template>
  <section class="space-y-6">
    <FilterBar>
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4 xl:flex-1">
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

          <AppButton @click="fetchAlerts">{{ t('common.search') }}</AppButton>
      </div>
    </FilterBar>

    <AppAlert v-if="errorMessage">
      {{ errorMessage }}
    </AppAlert>

    <DataTableShell
      columns-class="grid grid-cols-[120px_120px_120px_minmax(220px,1fr)_180px_120px]"
      :headers="[
        t('alerts.severity'),
        t('alerts.alertId'),
        t('alerts.ruleId'),
        t('alerts.payloadPreview'),
        t('alerts.sentAt'),
        t('alerts.action'),
      ]"
    >
      <div
        v-if="loading && rows.length > 0"
        class="pointer-events-none absolute inset-x-0 top-[57px] z-10 flex justify-center"
      >
        <div class="mt-3 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs text-muted shadow-sm backdrop-blur">
          {{ t('alerts.loadingAlerts') }}
        </div>
      </div>

      <AppLoadingState v-else-if="loading" :label="t('alerts.loadingAlerts')" />

      <AppEmptyState v-if="!loading && rows.length === 0" :title="t('alerts.noAlerts')" />

      <template v-if="rows.length > 0">
        <div
          v-for="item in rows"
          :key="item.id"
          class="grid grid-cols-[120px_120px_120px_minmax(220px,1fr)_180px_120px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0 hover:bg-surface-muted/70"
        >
          <span class="font-medium" :class="getSeverityClass(item)">{{ getSeverityText(item) }}</span>
          <span class="text-text">{{ item.id }}</span>
          <span class="text-muted">{{ formatFallbackValue(item.ruleId) }}</span>
          <span class="truncate text-muted">{{ formatFallbackValue(item.sendStatus) }}</span>
          <span class="text-muted">{{ formatFallbackValue(item.sentAt) }}</span>
          <AppButton
            variant="secondary"
            size="sm"
            :disabled="retryingAlertId === item.id"
            @click="onRetry(item)"
          >
            {{ retryingAlertId === item.id ? t('alerts.retrying') : t('alerts.retry') }}
          </AppButton>
        </div>
      </template>
    </DataTableShell>

    <AppCard>
      <div class="flex items-center justify-between">
        <p class="text-sm text-muted">
          {{ t('alerts.pageSummary', { page: currentPage, totalPages, total: alertPage.total }) }}
        </p>

        <div class="flex gap-3">
          <AppButton variant="secondary" :disabled="!canGoPrevious" @click="previousPage">
            {{ t('common.previous') }}
          </AppButton>
          <AppButton :disabled="!canGoNext" @click="nextPage">
            {{ t('common.next') }}
          </AppButton>
        </div>
      </div>
    </AppCard>
  </section>
</template>
