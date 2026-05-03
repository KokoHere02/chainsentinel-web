<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer } from '../ui'
import { monitorConfigPricePullTargetColumns, monitorConfigPricePullTargetTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() =>
  monitorConfigPricePullTargetColumns.map((column) => props.model.t(column.headerKey)),
)
const headerAlignClasses = computed(() =>
  monitorConfigPricePullTargetColumns.map((column) => column.alignClass ?? ''),
)

const isEditing = computed(() => props.model.editingPricePullTargetId !== null)
const drawerTitle = computed(() =>
  isEditing.value ? props.model.t('monitorConfig.pricePullTargetUpdate') : props.model.t('monitorConfig.pricePullTargetCreate'),
)
const drawerSubtitle = computed(() =>
  isEditing.value
    ? props.model.t('monitorConfig.pricePullTargetEditing', { id: props.model.editingPricePullTargetId })
    : '',
)
const drawerSubmitLabel = computed(() => {
  if (props.model.creatingPricePullTarget) {
    return isEditing.value
      ? props.model.t('monitorConfig.pricePullTargetUpdating')
      : props.model.t('monitorConfig.pricePullTargetCreating')
  }
  return isEditing.value
    ? props.model.t('monitorConfig.pricePullTargetUpdate')
    : props.model.t('monitorConfig.pricePullTargetCreate')
})

function getColumnTitle(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'instId') return item.instId as string
  if (columnKey === 'quoteSymbol') return item.quoteSymbol as string
  return undefined
}

function getColumnValue(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'id') return item.id
  if (columnKey === 'assetId') return item.assetId
  if (columnKey === 'providerConfigId') return item.providerConfigId
  if (columnKey === 'instType') return item.instType
  if (columnKey === 'instId') return item.instId
  if (columnKey === 'quoteSymbol') return item.quoteSymbol
  return props.model.getEnabledText(Boolean(item.enabled))
}
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="ui-section-label">{{ model.t('monitorConfig.pricePullTargetConfig') }}</p>
      <FilterBar>
        <template #filters>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <AppInput v-model="model.pricePullTargetFilters.q" type="text" :placeholder="model.t('monitorConfig.keyword')" />
            <AppInput
              v-model="model.pricePullTargetFilters.chain"
              type="text"
              :placeholder="model.t('monitorConfig.pricePullTargetProviderConfigId')"
            />
            <AppSelect v-model="model.pricePullTargetFilters.enabled" :options="model.enabledFilterOptions" />
            <AppInput v-model="model.pricePullTargetFilters.limit" type="number" min="1" :placeholder="model.t('monitorConfig.limit')" />
          </div>
        </template>
        <template #actions>
          <AppButton :disabled="model.loadingPricePullTargets" @click="model.fetchPricePullTargets">
            {{ model.t('common.search') }}
          </AppButton>
          <AppButton variant="secondary" class="ui-accent-soft" :disabled="!model.canWriteMonitorConfig" :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''" @click="model.openPriceCreateDrawer">
            {{ model.t('common.create') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.pricePullTargetErrorMessage" class="text-sm text-rose-500">{{ model.pricePullTargetErrorMessage }}</p>
    </div>
  </AppCard>

  <TableRenderer
    :columns-class="monitorConfigPricePullTargetTableLayout.columnsClass"
    :headers="headers"
    :header-align-classes="headerAlignClasses"
    :shared-scroll="true"
    :sticky-header="true"
    scroll-class="max-h-[560px]"
    :loading="model.loadingPricePullTargets"
    :loading-label="model.t('common.loading')"
    :empty-title="model.t('monitorConfig.pricePullTargetEmpty')"
    :rows="model.pricePullTargets"
  >
    <template v-for="item in model.pricePullTargets" :key="item.id">
      <div :class="monitorConfigPricePullTargetTableLayout.rowClass">
        <template v-for="column in monitorConfigPricePullTargetColumns" :key="`${item.id}-${column.key}`">
          <div v-if="column.key === 'actions'" class="flex items-center gap-2">
            <AppButton
              size="sm"
              variant="secondary"
              :disabled="model.pricePullTargetActionKey === String(item.id) || !model.canWriteMonitorConfig"
              :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
              @click="model.openPriceEditDrawer(item)"
            >
              {{ model.t('common.edit') }}
            </AppButton>
            <AppButton
              size="sm"
              variant="danger"
              :disabled="model.pricePullTargetActionKey === String(item.id) || !model.canWriteMonitorConfig"
              :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
              @click="model.removePricePullTarget(item)"
            >
              {{ model.t('common.delete') }}
            </AppButton>
          </div>
          <span
            v-else
            class="min-w-0 text-muted"
            :class="[
              column.key === 'instId' ? 'truncate text-text' : '',
              column.key === 'quoteSymbol' ? 'truncate' : '',
              column.alignClass,
            ]"
            :title="getColumnTitle(column.key, item)"
          >
            {{ getColumnValue(column.key, item) }}
          </span>
        </template>
      </div>
    </template>
  </TableRenderer>

  <SchemaDrawerForm
    :open="model.priceDrawerOpen"
    :title="drawerTitle"
    :subtitle="drawerSubtitle"
    :fields="model.pricePullTargetDrawerSchema"
    :form-value="model.pricePullTargetForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingPricePullTarget"
    :submit-disabled="!model.canWriteMonitorConfig"
    :submit-label="drawerSubmitLabel"
    :cancel-label="model.t('common.cancel')"
    max-width-class="max-w-[720px]"
    @close="model.closePriceDrawer"
    @submit="model.submitPriceDrawer"
    @field-change="model.onPricePullTargetFieldChange"
  />
</template>
