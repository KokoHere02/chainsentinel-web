<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer } from '../ui'
import { monitorConfigScopeTokenColumns, monitorConfigScopeTokenTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() => monitorConfigScopeTokenColumns.map((column) => props.model.t(column.headerKey)))
const headerAlignClasses = computed(() => monitorConfigScopeTokenColumns.map((column) => column.alignClass ?? ''))

function getColumnTitle(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'tokenContract') return item.tokenContract as string
  return undefined
}

function getColumnValue(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'monitorScopeId') return item.monitorScopeId
  if (columnKey === 'tokenContract') return item.tokenContract
  if (columnKey === 'symbol') return item.symbol || '--'
  if (columnKey === 'decimals') return item.decimals ?? '--'
  return props.model.getEnabledText(Boolean(item.enabled))
}
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="ui-section-label">{{ model.t('monitorConfig.scopeTokenConfig') }}</p>
      <FilterBar>
        <template #filters>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <AppInput v-model="model.scopeTokenFilters.monitorScopeId" type="number" min="1" :placeholder="model.t('monitorConfig.scopeTokenMonitorScopeId')" />
            <AppInput v-model="model.scopeTokenFilters.q" type="text" :placeholder="model.t('monitorConfig.keyword')" />
            <AppSelect v-model="model.scopeTokenFilters.enabled" :options="model.enabledFilterOptions" />
            <AppInput v-model="model.scopeTokenFilters.limit" type="number" min="1" :placeholder="model.t('monitorConfig.limit')" />
          </div>
        </template>
        <template #actions>
          <AppButton :disabled="model.loadingScopeTokens" @click="model.fetchScopeTokens">{{ model.t('common.search') }}</AppButton>
          <AppButton variant="secondary" class="ui-accent-soft" @click="model.openScopeTokenCreateDrawer">
            {{ model.t('common.create') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.scopeTokenErrorMessage" class="text-sm text-rose-500">{{ model.scopeTokenErrorMessage }}</p>
      <p v-if="model.scopeTokenSuccessMessage" class="text-sm text-emerald-500">{{ model.scopeTokenSuccessMessage }}</p>
    </div>
  </AppCard>

  <TableRenderer
    :columns-class="monitorConfigScopeTokenTableLayout.columnsClass"
    :headers="headers"
    :header-align-classes="headerAlignClasses"
    :shared-scroll="true"
    :sticky-header="true"
    scroll-class="max-h-[560px]"
    :loading="model.loadingScopeTokens"
    :loading-label="model.t('common.loading')"
    :empty-title="model.t('monitorConfig.scopeTokenEmpty')"
    :rows="model.scopeTokens"
  >
    <template v-for="item in model.scopeTokens" :key="item.id">
      <div :class="monitorConfigScopeTokenTableLayout.rowClass">
        <template v-for="column in monitorConfigScopeTokenColumns" :key="`${item.id}-${column.key}`">
          <span
            class="min-w-0 text-muted"
            :class="[column.key === 'tokenContract' ? 'truncate text-text' : '', column.alignClass]"
            :title="getColumnTitle(column.key, item)"
          >
            {{ getColumnValue(column.key, item) }}
          </span>
        </template>
      </div>
    </template>
  </TableRenderer>

  <SchemaDrawerForm
    :open="model.scopeTokenDrawerOpen"
    :title="model.t('monitorConfig.scopeTokenConfig')"
    :fields="model.scopeTokenDrawerSchema"
    :form-value="model.scopeTokenForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingScopeToken"
    :submit-label="model.creatingScopeToken ? model.t('monitorConfig.scopeTokenCreating') : model.t('common.create')"
    :cancel-label="model.t('common.cancel')"
    :helper-text="model.t('monitorConfig.scopeTokenLatest', { value: model.latestCreatedScopeToken?.id ?? '--' })"
    @close="model.closeScopeTokenDrawer"
    @submit="model.submitScopeTokenDrawer"
    @field-change="model.onScopeTokenFieldChange"
  />
</template>
