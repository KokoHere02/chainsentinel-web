<script setup lang="ts">
import {
  AppAlert,
  AppButton,
  AppCard,
  DataTableShell,
  AppEmptyState,
  AppLoadingState,
  AppSelect,
  AppInput,
} from '../components/ui'
import { useHealthScannerPage } from '../composables/useHealthScannerPage'

const {
  t,
  loadingHealth,
  runningScanner,
  creatingAddress,
  errorMessage,
  successMessage,
  addressErrorMessage,
  addressSuccessMessage,
  health,
  latestScanResult,
  latestCreatedAddress,
  scanHistory,
  scannerMode,
  scannerTimesInput,
  addressForm,
  scannerModeOptions,
  addressEnabledOptions,
  parsedTimes,
  fetchHealthStatus,
  triggerScanner,
  submitAddress,
  getHealthStatusClass,
  getHistoryStatusText,
  getHistoryStatusClass,
  getHistoryModeText,
  getHistoryDetailText,
  formatFallbackValue,
  formatDateTime,
  onScannerModeModelChange,
  onAddressEnabledModelChange,
} = useHealthScannerPage()
</script>

<template>
  <section class="space-y-6">
    <AppCard class="overflow-hidden">
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-2xl">
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('healthScanner.eyebrow') }}</p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">{{ t('healthScanner.title') }}</h2>
          <p class="mt-3 text-sm leading-6 text-muted">
            {{ t('healthScanner.description') }}
          </p>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 px-4 py-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.healthLabel') }}</p>
            <p
              class="mt-3 text-lg font-semibold"
              :class="health ? getHealthStatusClass(health.status) : 'text-muted'"
            >
              {{ health ? formatFallbackValue(health.status) : '--' }}
            </p>
            <p class="mt-2 text-sm leading-6 text-muted">
              {{ t('healthScanner.healthHint') }}
            </p>
          </div>
          <div class="rounded-[1.25rem] border border-border/80 bg-surface-muted/72 px-4 py-4">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.lastRunLabel') }}</p>
            <p class="mt-3 text-lg font-semibold text-text">
              {{ latestScanResult ? formatDateTime(latestScanResult.executedAt) : '--' }}
            </p>
            <p class="mt-2 text-sm leading-6 text-muted">
              {{ t('healthScanner.lastRunHint') }}
            </p>
          </div>
        </div>
      </div>
    </AppCard>

    <AppAlert v-if="errorMessage">
      {{ errorMessage }}
    </AppAlert>

    <AppAlert v-if="successMessage" variant="info">
      {{ successMessage }}
    </AppAlert>

    <AppCard>
      <div class="space-y-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.runConfig') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.runConfigHint') }}</p>
        </div>

        <div class="grid gap-3 md:grid-cols-3">
          <AppSelect
            :model-value="scannerMode"
            :options="scannerModeOptions"
            @update:model-value="onScannerModeModelChange"
          />
          <AppInput
            v-model="scannerTimesInput"
            type="number"
            min="1"
            :placeholder="t('healthScanner.times')"
          />
          <div class="flex gap-2">
            <AppButton :disabled="runningScanner" @click="triggerScanner">
              {{ runningScanner ? t('healthScanner.running') : t('healthScanner.runNow') }}
            </AppButton>
            <AppButton variant="secondary" :disabled="loadingHealth" @click="fetchHealthStatus">
              {{ t('healthScanner.refreshHealth') }}
            </AppButton>
          </div>
        </div>

        <p class="text-xs text-muted">
          {{ t('healthScanner.effectiveTimes', { times: parsedTimes }) }}
        </p>
      </div>
    </AppCard>

    <AppCard>
      <div class="space-y-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('healthScanner.addressConfig') }}</p>
          <p class="mt-2 text-sm text-muted">{{ t('healthScanner.addressConfigHint') }}</p>
        </div>

        <AppAlert v-if="addressErrorMessage">
          {{ addressErrorMessage }}
        </AppAlert>

        <AppAlert v-if="addressSuccessMessage" variant="info">
          {{ addressSuccessMessage }}
        </AppAlert>

        <div class="grid gap-3 md:grid-cols-5">
          <AppInput
            v-model="addressForm.chain"
            type="text"
            :placeholder="t('healthScanner.addressChain')"
          />
          <AppInput
            v-model="addressForm.address"
            type="text"
            :placeholder="t('healthScanner.addressValue')"
          />
          <AppInput
            v-model="addressForm.tag"
            type="text"
            :placeholder="t('healthScanner.addressTag')"
          />
          <AppSelect
            :model-value="addressForm.enabled ? 'true' : 'false'"
            :options="addressEnabledOptions"
            @update:model-value="onAddressEnabledModelChange"
          />
          <AppButton :disabled="creatingAddress" @click="submitAddress">
            {{ creatingAddress ? t('healthScanner.addressCreating') : t('healthScanner.addressCreate') }}
          </AppButton>
        </div>

        <p class="text-xs text-muted">
          {{ t('healthScanner.addressLatest', { value: latestCreatedAddress?.id ?? '--' }) }}
        </p>
      </div>
    </AppCard>

    <DataTableShell
      columns-class="grid grid-cols-[180px_160px_1fr]"
      :headers="[t('healthScanner.item'), t('healthScanner.status'), t('healthScanner.time')]"
    >
      <AppLoadingState v-if="loadingHealth && !health" :label="t('healthScanner.loadingHealth')" />

      <div
        v-else
        class="grid grid-cols-[180px_160px_1fr] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
      >
        <span class="text-text">{{ health ? formatFallbackValue(health.name) : '--' }}</span>
        <span
          class="font-medium"
          :class="health ? getHealthStatusClass(health.status) : 'text-muted'"
        >
          {{ health ? formatFallbackValue(health.status) : '--' }}
        </span>
        <span class="text-muted">{{ health ? formatDateTime(health.time) : '--' }}</span>
      </div>
    </DataTableShell>

    <DataTableShell
      columns-class="grid grid-cols-[220px_160px_100px_120px_minmax(280px,1fr)]"
      :headers="[
        t('healthScanner.historyTime'),
        t('healthScanner.historyMode'),
        t('healthScanner.historyTimes'),
        t('healthScanner.historyResult'),
        t('healthScanner.historyDetail'),
      ]"
    >
      <AppEmptyState
        v-if="scanHistory.length === 0"
        :title="t('healthScanner.noHistory')"
      />

      <template v-else>
        <div
          v-for="item in scanHistory"
          :key="item.id"
          class="grid grid-cols-[220px_160px_100px_120px_minmax(280px,1fr)] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
        >
          <span class="text-muted">{{ formatDateTime(item.executedAt) }}</span>
          <span class="text-text">{{ getHistoryModeText(item.mode) }}</span>
          <span class="text-muted">{{ item.times }}</span>
          <span class="font-medium" :class="getHistoryStatusClass(item)">
            {{ getHistoryStatusText(item) }}
          </span>
          <span class="text-muted">{{ getHistoryDetailText(item) }}</span>
        </div>
      </template>
    </DataTableShell>
  </section>
</template>
