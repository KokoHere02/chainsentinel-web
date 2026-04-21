<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer, VirtualRows } from '../ui'
import { monitorConfigAddressColumns, monitorConfigAddressTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() => monitorConfigAddressColumns.map((column) => props.model.t(column.headerKey)))

function getColumnTitle(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'address') return item.address as string
  if (columnKey === 'tag') return item.tag as string
  return undefined
}

function getColumnTextClass(columnKey: string) {
  if (columnKey === 'address') return 'text-text'
  return 'text-muted'
}

function getColumnValue(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'chain') return item.chain
  if (columnKey === 'address') return item.address
  if (columnKey === 'tag') return item.tag
  return props.model.getEnabledText(Boolean(item.enabled))
}
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="ui-section-label">{{ model.t('monitorConfig.addressConfig') }}</p>
      <FilterBar>
        <template #filters>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <AppInput v-model="model.addressFilters.q" type="text" :placeholder="model.t('monitorConfig.keyword')" />
            <AppInput v-model="model.addressFilters.chain" type="text" :placeholder="model.t('monitorConfig.addressChain')" />
            <AppSelect v-model="model.addressFilters.enabled" :options="model.enabledFilterOptions" />
            <AppInput v-model="model.addressFilters.limit" type="number" min="1" :placeholder="model.t('monitorConfig.limit')" />
          </div>
        </template>
        <template #actions>
          <AppButton :disabled="model.loadingAddresses" @click="model.fetchAddresses(false)">{{ model.t('common.search') }}</AppButton>
          <AppButton variant="accent" :disabled="model.loadingAddresses" @click="model.fetchAddresses(true)">
            {{ model.t('monitorConfig.searchExact') }}
          </AppButton>
          <AppButton variant="secondary" class="ui-accent-soft" @click="model.openAddressCreateDrawer">
            {{ model.t('common.create') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.addressErrorMessage" class="text-sm text-rose-500">{{ model.addressErrorMessage }}</p>
      <p v-if="model.addressSuccessMessage" class="text-sm text-emerald-500">{{ model.addressSuccessMessage }}</p>
    </div>
  </AppCard>

  <div class="overflow-x-auto">
    <TableRenderer
      :columns-class="monitorConfigAddressTableLayout.columnsClass"
      :headers="headers"
      :loading="model.loadingAddresses"
      :loading-label="model.t('common.loading')"
      :empty-title="model.t('monitorConfig.addressEmpty')"
      :rows="model.addresses"
    >
      <VirtualRows :rows="model.addresses" :row-height="56" :max-height="520">
        <template #row="{ row: item }">
          <div :class="monitorConfigAddressTableLayout.rowClass">
            <template v-for="column in monitorConfigAddressColumns" :key="`${item.id}-${column.key}`">
              <span
                class="min-w-0"
                :class="[
                  column.key === 'address' || column.key === 'tag' ? 'truncate' : '',
                  getColumnTextClass(column.key),
                  column.alignClass,
                ]"
                :title="getColumnTitle(column.key, item)"
              >
                {{ getColumnValue(column.key, item) }}
              </span>
            </template>
          </div>
        </template>
      </VirtualRows>
    </TableRenderer>
  </div>

  <SchemaDrawerForm
    :open="model.addressDrawerOpen"
    :title="model.t('monitorConfig.addressConfig')"
    :fields="model.addressDrawerSchema"
    :form-value="model.addressForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingAddress"
    :submit-label="model.creatingAddress ? model.t('monitorConfig.addressCreating') : model.t('common.create')"
    :cancel-label="model.t('common.cancel')"
    :helper-text="model.t('monitorConfig.addressLatest', { value: model.latestCreatedAddress?.id ?? '--' })"
    @close="model.closeAddressDrawer"
    @submit="model.submitAddressDrawer"
    @field-change="model.onAddressFieldChange"
  />
</template>
