<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer, VirtualRows } from '../ui'
import { monitorConfigTokenColumns, monitorConfigTokenTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() => monitorConfigTokenColumns.map((column) => props.model.t(column.headerKey)))

function getColumnTitle(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'tokenContract') return item.tokenContract as string
  if (columnKey === 'symbol') return item.symbol as string
  return undefined
}

function getColumnTextClass(columnKey: string) {
  if (columnKey === 'tokenContract') return 'text-text'
  return 'text-muted'
}

function getColumnValue(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'chain') return item.chain
  if (columnKey === 'tokenContract') return item.tokenContract
  if (columnKey === 'symbol') return item.symbol
  return props.model.getEnabledText(Boolean(item.enabled))
}
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="ui-section-label">{{ model.t('monitorConfig.tokenConfig') }}</p>
      <FilterBar>
        <template #filters>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <AppInput v-model="model.tokenFilters.q" type="text" :placeholder="model.t('monitorConfig.keyword')" />
            <AppInput v-model="model.tokenFilters.chain" type="text" :placeholder="model.t('monitorConfig.tokenChain')" />
            <AppSelect v-model="model.tokenFilters.enabled" :options="model.enabledFilterOptions" />
            <AppInput v-model="model.tokenFilters.limit" type="number" min="1" :placeholder="model.t('monitorConfig.limit')" />
          </div>
        </template>
        <template #actions>
          <AppButton :disabled="model.loadingTokens" @click="model.fetchTokens">{{ model.t('common.search') }}</AppButton>
          <AppButton variant="secondary" class="ui-accent-soft" @click="model.openTokenCreateDrawer">
            {{ model.t('common.create') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.tokenErrorMessage" class="text-sm text-rose-500">{{ model.tokenErrorMessage }}</p>
      <p v-if="model.tokenSuccessMessage" class="text-sm text-emerald-500">{{ model.tokenSuccessMessage }}</p>
    </div>
  </AppCard>

  <div class="overflow-x-auto">
    <TableRenderer
      :columns-class="monitorConfigTokenTableLayout.columnsClass"
      :headers="headers"
      :loading="model.loadingTokens"
      :loading-label="model.t('common.loading')"
      :empty-title="model.t('monitorConfig.tokenEmpty')"
      :rows="model.tokens"
    >
      <VirtualRows :rows="model.tokens" :row-height="56" :max-height="520">
        <template #row="{ row: item }">
          <div :class="monitorConfigTokenTableLayout.rowClass">
            <template v-for="column in monitorConfigTokenColumns" :key="`${item.id}-${column.key}`">
              <span
                class="min-w-0"
                :class="[
                  column.key === 'tokenContract' || column.key === 'symbol' ? 'truncate' : '',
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
    :open="model.tokenDrawerOpen"
    :title="model.t('monitorConfig.tokenConfig')"
    :fields="model.tokenDrawerSchema"
    :form-value="model.tokenForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingToken"
    :submit-label="model.creatingToken ? model.t('monitorConfig.tokenCreating') : model.t('common.create')"
    :cancel-label="model.t('common.cancel')"
    :helper-text="model.t('monitorConfig.tokenLatest', { value: model.latestCreatedToken?.id ?? '--' })"
    @close="model.closeTokenDrawer"
    @submit="model.submitTokenDrawer"
    @field-change="model.onTokenFieldChange"
  />
</template>
