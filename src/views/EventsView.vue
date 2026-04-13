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
import { useEventsPage } from '../composables/useEventsPage'

const {
  t,
  loading,
  errorMessage,
  eventPage,
  filters,
  statusOptions,
  rows,
  currentPage,
  totalPages,
  canGoPrevious,
  canGoNext,
  fetchEvents,
  onStatusModelChange,
  previousPage,
  nextPage,
  formatAddress,
  formatHash,
  getStatusText,
  getStatusClass,
  getTokenTypeText,
} = useEventsPage()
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
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-6 xl:flex-1">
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
          type="text"
          :placeholder="t('events.startTime')"
        />

        <AppInput
          v-model="filters.endTime"
          type="text"
          :placeholder="t('events.endTime')"
        />

        <AppButton @click="fetchEvents">{{ t('common.search') }}</AppButton>
      </div>
    </FilterBar>

    <AppAlert v-if="errorMessage">
      {{ errorMessage }}
    </AppAlert>

    <DataTableShell
      columns-class="grid grid-cols-[110px_150px_170px_170px_130px_130px_130px_170px] gap-4"
      :headers="[
        t('events.status'),
        t('events.chainNetwork'),
        t('events.fromAddress'),
        t('events.toAddress'),
        t('events.tokenType'),
        t('events.amount'),
        t('events.confirmations'),
        t('events.occurredAt'),
      ]"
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

      <template v-if="rows.length > 0">
        <div
          v-for="item in rows"
          :key="item.id"
          class="grid grid-cols-[110px_150px_170px_170px_130px_130px_130px_170px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0 transition-colors duration-200 hover:bg-surface-muted/70"
        >
          <span class="font-medium" :class="getStatusClass(item)">{{ getStatusText(item) }}</span>
          <span class="text-muted">{{ item.chain }} / {{ item.network }}</span>
          <span class="text-muted" :title="item.fromAddress">{{ formatAddress(item.fromAddress) }}</span>
          <span class="text-muted" :title="item.toAddress">{{ formatAddress(item.toAddress) }}</span>
          <span class="text-text">{{ getTokenTypeText(item) }}</span>
          <span class="text-text">{{ item.amount }} {{ item.symbol }}</span>
          <span class="text-muted">{{ item.confirmations }}</span>
          <span class="text-muted" :title="item.txHash">
            {{ item.occurredAt }} · {{ formatHash(item.txHash) }}
          </span>
        </div>
      </template>
    </DataTableShell>

    <div class="flex items-center justify-between rounded-[1.2rem] border border-border/80 bg-surface/84 px-4 py-3 text-sm text-muted shadow-soft backdrop-blur-sm">
      <span>{{ t('events.pageSummary', { page: currentPage, totalPages, total: eventPage.total }) }}</span>
      <div class="flex gap-2">
        <AppButton size="sm" variant="secondary" :disabled="!canGoPrevious" @click="previousPage">
          {{ t('common.previous') }}
        </AppButton>
        <AppButton size="sm" variant="secondary" :disabled="!canGoNext" @click="nextPage">
          {{ t('common.next') }}
        </AppButton>
      </div>
    </div>
  </section>
</template>
