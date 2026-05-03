<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer } from '../ui'
import { monitorConfigChainColumns, monitorConfigChainTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() => monitorConfigChainColumns.map((column) => props.model.t(column.headerKey)))
const headerAlignClasses = computed(() => monitorConfigChainColumns.map((column) => column.alignClass ?? ''))
const latestChainIdText = computed(() =>
  props.model.t('monitorConfig.chainLatest', { value: props.model.latestCreatedChain?.id ?? '--' }),
)

function getColumnTitle(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'rpcHttpUrl') return (item.rpcHttpUrl || item.rpcUrl) as string
  return undefined
}

function getColumnValue(columnKey: string, item: Record<string, unknown>) {
  if (columnKey === 'chain') return item.chain
  if (columnKey === 'network') return item.network
  if (columnKey === 'rpcHttpUrl') return item.rpcHttpUrl || item.rpcUrl || '--'
  if (columnKey === 'balanceProtocol') return item.balanceProtocol || 'HTTP'
  if (columnKey === 'confirmRequired') return item.confirmRequired
  return props.model.getEnabledText(Boolean(item.enabled))
}
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="ui-section-label">{{ model.t('monitorConfig.chainConfig') }}</p>
      <p class="text-sm text-muted">{{ model.t('monitorConfig.chainConfigHint') }}</p>
      <FilterBar>
        <template #filters>
          <div class="grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px]">
            <AppInput
              v-model="model.chainFilterDraft.keyword"
              type="text"
              :placeholder="`${model.t('monitorConfig.keyword')} (${model.t('monitorConfig.chainName')} / ${model.t('monitorConfig.chainNetwork')} / HTTP RPC / ${model.t('monitorConfig.chainBalanceProtocol')})`"
            />
            <AppSelect v-model="model.chainFilterDraft.enabled" :options="model.enabledFilterOptions" />
          </div>
        </template>
        <template #actions>
          <AppButton @click="model.applyChainFilter">{{ model.t('common.search') }}</AppButton>
          <AppButton variant="secondary" @click="model.resetChainFilter">{{ model.t('common.reset') }}</AppButton>
        </template>
      </FilterBar>
      <div class="flex flex-wrap gap-4">
        <AppButton :disabled="model.loadingChains" @click="model.fetchChains">{{ model.t('monitorConfig.chainListRefresh') }}</AppButton>
        <AppButton variant="secondary" class="ui-accent-soft" :disabled="!model.canWriteMonitorConfig" :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''" @click="model.openChainCreateDrawer">
          {{ model.t('common.create') }}
        </AppButton>
      </div>
      <p v-if="model.chainErrorMessage" class="text-sm text-rose-500">{{ model.chainErrorMessage }}</p>
      <p class="text-xs text-muted">
        {{ latestChainIdText }}
      </p>
    </div>
  </AppCard>

  <TableRenderer
    :columns-class="monitorConfigChainTableLayout.columnsClass"
    :headers="headers"
    :header-align-classes="headerAlignClasses"
    :shared-scroll="true"
    :sticky-header="true"
    scroll-class="max-h-[560px]"
    :loading="model.loadingChains"
    :loading-label="model.t('common.loading')"
    :empty-title="model.t('monitorConfig.chainEmpty')"
    :rows="model.filteredChains"
  >
    <template v-for="item in model.filteredChains" :key="item.id">
      <div :class="monitorConfigChainTableLayout.rowClass">
        <template v-for="column in monitorConfigChainColumns" :key="`${item.id}-${column.key}`">
          <div v-if="column.key === 'actions'" class="flex gap-2">
            <AppButton
              size="sm"
              variant="secondary"
              :disabled="model.chainActionKey === `${item.chain}::${item.network}` || !model.canWriteMonitorConfig"
              :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
              @click="model.toggleChainEnabled(item)"
            >
              {{ item.enabled ? model.t('common.disabled') : model.t('common.enabled') }}
            </AppButton>
            <AppButton
              size="sm"
              variant="danger"
              :disabled="model.chainActionKey === `${item.chain}::${item.network}` || !model.canWriteMonitorConfig"
              :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
              @click="model.removeChain(item)"
            >
              {{ model.t('common.delete') }}
            </AppButton>
          </div>
          <span
            v-else
            class="min-w-0 text-muted"
            :class="[column.key === 'chain' ? 'text-text' : '', column.key === 'rpcHttpUrl' ? 'truncate' : '', column.alignClass]"
            :title="getColumnTitle(column.key, item)"
          >
            {{ getColumnValue(column.key, item) }}
          </span>
        </template>
      </div>
    </template>
  </TableRenderer>

  <SchemaDrawerForm
    :open="model.chainDrawerOpen"
    :title="model.t('monitorConfig.chainConfig')"
    :fields="model.chainDrawerSchema"
    :form-value="model.chainForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingChain"
    :submit-disabled="!model.canWriteMonitorConfig"
    :submit-label="model.creatingChain ? model.t('monitorConfig.chainCreating') : model.t('common.create')"
    :cancel-label="model.t('common.cancel')"
    max-width-class="max-w-[680px]"
    @close="model.closeChainDrawer"
    @submit="model.submitChainDrawer"
    @field-change="model.onChainFieldChange"
  />
</template>
