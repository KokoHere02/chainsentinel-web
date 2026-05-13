<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer } from '../ui'
import { monitorConfigPriceProviderColumns, monitorConfigPriceProviderTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() =>
  monitorConfigPriceProviderColumns.map((column) => props.model.t(column.headerKey)),
)
const headerAlignClasses = computed(() =>
  monitorConfigPriceProviderColumns.map((column) => column.alignClass ?? ''),
)
const isEditing = computed(() => props.model.editingPriceProviderConfigId !== null)
const drawerTitle = computed(() =>
  isEditing.value ? props.model.t('monitorConfig.priceProviderUpdate') : props.model.t('monitorConfig.priceProviderCreate'),
)
const drawerSubtitle = computed(() =>
  isEditing.value
    ? props.model.t('monitorConfig.priceProviderEditing', { id: props.model.editingPriceProviderConfigId })
    : '',
)
const drawerSubmitLabel = computed(() => {
  if (props.model.creatingPriceProviderConfig) {
    return isEditing.value
      ? props.model.t('monitorConfig.priceProviderUpdating')
      : props.model.t('monitorConfig.priceProviderCreating')
  }

  return isEditing.value
    ? props.model.t('monitorConfig.priceProviderUpdate')
    : props.model.t('monitorConfig.priceProviderCreate')
})

function getColumnTitle(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'baseUrl') return item.baseUrl as string
  return undefined
}

function getColumnValue(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'id') return item.id
  if (columnKey === 'providerName') return item.providerName
  if (columnKey === 'baseUrl') return item.baseUrl
  if (columnKey === 'priority') return item.priority
  if (columnKey === 'timeoutMs') return item.timeoutMs
  return props.model.getEnabledText(Boolean(item.enabled))
}
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="ui-section-label">{{ model.t('monitorConfig.priceProviderConfig') }}</p>
      <p v-if="model.t('monitorConfig.priceProviderConfigHint')" class="text-sm text-muted">
        {{ model.t('monitorConfig.priceProviderConfigHint') }}
      </p>
      <FilterBar>
        <template #filters>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <AppInput v-model="model.priceProviderFilters.q" type="text" :placeholder="model.t('monitorConfig.keyword')" />
            <AppSelect v-model="model.priceProviderFilters.enabled" :options="model.enabledFilterOptions" />
            <AppInput v-model="model.priceProviderFilters.limit" type="number" min="1" :placeholder="model.t('monitorConfig.limit')" />
          </div>
        </template>
        <template #actions>
          <AppButton :disabled="model.loadingPriceProviderConfigs" @click="model.fetchPriceProviderConfigs">
            {{ model.t('common.search') }}
          </AppButton>
          <AppButton variant="secondary" class="ui-accent-soft" :disabled="!model.canWriteMonitorConfig" :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''" @click="model.openPriceProviderCreateDrawer">
            {{ model.t('common.create') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.priceProviderConfigErrorMessage" class="text-sm text-rose-500">{{ model.priceProviderConfigErrorMessage }}</p>
    </div>
  </AppCard>

  <TableRenderer
    :columns-class="monitorConfigPriceProviderTableLayout.columnsClass"
    :headers="headers"
    :header-align-classes="headerAlignClasses"
    header-gap-class="gap-3"
    :shared-scroll="true"
    :sticky-header="true"
    scroll-class="max-h-[560px]"
    :loading="model.loadingPriceProviderConfigs"
    :loading-label="model.t('common.loading')"
    :empty-title="model.t('monitorConfig.priceProviderEmpty')"
    :rows="model.priceProviderConfigs"
  >
    <template v-for="item in model.priceProviderConfigs" :key="item.id">
      <div :class="monitorConfigPriceProviderTableLayout.rowClass">
        <template v-for="column in monitorConfigPriceProviderColumns" :key="`${item.id}-${column.key}`">
          <div v-if="column.key === 'actions'" class="flex flex-nowrap items-center justify-end gap-2">
            <AppButton
              size="sm"
              variant="secondary"
              :disabled="model.priceProviderConfigActionKey === String(item.id) || !model.canWriteMonitorConfig"
              :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
              @click="model.togglePriceProviderConfigEnabled(item)"
            >
              {{ item.enabled ? model.t('common.disabled') : model.t('common.enabled') }}
            </AppButton>
            <AppButton
              size="sm"
              variant="secondary"
              :disabled="model.priceProviderConfigActionKey === String(item.id) || !model.canWriteMonitorConfig"
              :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
              @click="model.openPriceProviderEditDrawer(item)"
            >
              {{ model.t('common.edit') }}
            </AppButton>
            <AppButton
              size="sm"
              variant="danger"
              :disabled="model.priceProviderConfigActionKey === String(item.id) || !model.canWriteMonitorConfig"
              :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
              @click="model.removePriceProviderConfig(item)"
            >
              {{ model.t('common.delete') }}
            </AppButton>
          </div>
          <span
            v-else
            class="min-w-0 text-muted"
            :class="[
              column.key === 'providerName' ? 'text-text' : '',
              column.key === 'baseUrl' ? 'truncate' : '',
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
    :open="model.priceProviderDrawerOpen"
    :title="drawerTitle"
    :subtitle="drawerSubtitle"
    :fields="model.priceProviderDrawerSchema"
    :form-value="model.priceProviderConfigForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingPriceProviderConfig"
    :submit-disabled="!model.canWriteMonitorConfig"
    :submit-label="drawerSubmitLabel"
    :cancel-label="model.t('common.cancel')"
    max-width-class="max-w-[720px]"
    @close="model.closePriceProviderDrawer"
    @submit="model.submitPriceProviderDrawer"
    @field-change="model.onPriceProviderConfigFieldChange"
  />
</template>
