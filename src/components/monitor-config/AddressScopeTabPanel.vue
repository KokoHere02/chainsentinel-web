<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer } from '../ui'
import { monitorConfigAddressScopeColumns, monitorConfigAddressScopeTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() => monitorConfigAddressScopeColumns.map((column) => props.model.t(column.headerKey)))
const headerAlignClasses = computed(() => monitorConfigAddressScopeColumns.map((column) => column.alignClass ?? ''))

function getColumnValue(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'monitorAddressId') return item.monitorAddressId
  if (columnKey === 'chain') return item.chain
  if (columnKey === 'network') return item.network
  return props.model.getEnabledText(Boolean(item.enabled))
}
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="ui-section-label">{{ model.t('monitorConfig.scopeConfig') }}</p>
      <FilterBar>
        <template #filters>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <AppInput v-model="model.addressScopeFilters.monitorAddressId" type="number" min="1" :placeholder="model.t('monitorConfig.scopeMonitorAddressId')" />
            <AppInput v-model="model.addressScopeFilters.chain" type="text" :placeholder="model.t('monitorConfig.scopeChain')" />
            <AppInput v-model="model.addressScopeFilters.network" type="text" :placeholder="model.t('monitorConfig.scopeNetwork')" />
            <AppSelect v-model="model.addressScopeFilters.enabled" :options="model.enabledFilterOptions" />
            <AppInput v-model="model.addressScopeFilters.limit" type="number" min="1" :placeholder="model.t('monitorConfig.limit')" />
          </div>
        </template>
        <template #actions>
          <AppButton :disabled="model.loadingAddressScopes" @click="model.fetchAddressScopes">{{ model.t('common.search') }}</AppButton>
          <AppButton variant="secondary" class="ui-accent-soft" @click="model.openAddressScopeCreateDrawer">
            {{ model.t('common.create') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.addressScopeErrorMessage" class="text-sm text-rose-500">{{ model.addressScopeErrorMessage }}</p>
      <p v-if="model.addressScopeSuccessMessage" class="text-sm text-emerald-500">{{ model.addressScopeSuccessMessage }}</p>
    </div>
  </AppCard>

  <TableRenderer
    :columns-class="monitorConfigAddressScopeTableLayout.columnsClass"
    :headers="headers"
    :header-align-classes="headerAlignClasses"
    :shared-scroll="true"
    :sticky-header="true"
    scroll-class="max-h-[560px]"
    :loading="model.loadingAddressScopes"
    :loading-label="model.t('common.loading')"
    :empty-title="model.t('monitorConfig.scopeEmpty')"
    :rows="model.addressScopes"
  >
    <template v-for="item in model.addressScopes" :key="item.id">
      <div :class="monitorConfigAddressScopeTableLayout.rowClass">
        <template v-for="column in monitorConfigAddressScopeColumns" :key="`${item.id}-${column.key}`">
          <span class="min-w-0 text-muted" :class="[column.key === 'chain' ? 'text-text' : '', column.alignClass]">
            {{ getColumnValue(column.key, item) }}
          </span>
        </template>
      </div>
    </template>
  </TableRenderer>

  <SchemaDrawerForm
    :open="model.addressScopeDrawerOpen"
    :title="model.t('monitorConfig.scopeConfig')"
    :fields="model.addressScopeDrawerSchema"
    :form-value="model.addressScopeForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingAddressScope"
    :submit-label="model.creatingAddressScope ? model.t('monitorConfig.scopeCreating') : model.t('common.create')"
    :cancel-label="model.t('common.cancel')"
    :helper-text="model.t('monitorConfig.scopeLatest', { value: model.latestCreatedAddressScope?.id ?? '--' })"
    @close="model.closeAddressScopeDrawer"
    @submit="model.submitAddressScopeDrawer"
    @field-change="model.onAddressScopeFieldChange"
  />
</template>
