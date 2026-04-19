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
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ model.t('monitorConfig.pricePullTargetConfig') }}</p>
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
          <AppButton variant="secondary" class="border-primary/45 bg-primary/12 text-primary hover:bg-primary/16" @click="model.openPriceCreateDrawer">
            {{ model.t('common.create') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.pricePullTargetErrorMessage" class="text-sm text-rose-500">{{ model.pricePullTargetErrorMessage }}</p>
      <p v-if="model.pricePullTargetSuccessMessage" class="text-sm text-emerald-500">{{ model.pricePullTargetSuccessMessage }}</p>
    </div>
  </AppCard>

  <div class="overflow-x-auto">
    <TableRenderer
      :columns-class="monitorConfigPricePullTargetTableLayout.columnsClass"
      :headers="headers"
      :loading="model.loadingPricePullTargets"
      :loading-label="model.t('common.loading')"
      :empty-title="model.t('monitorConfig.pricePullTargetEmpty')"
      :rows="model.pricePullTargets"
    >
      <div
        v-for="item in model.pricePullTargets"
        :key="item.id"
        :class="monitorConfigPricePullTargetTableLayout.rowClass"
      >
        <template v-for="column in monitorConfigPricePullTargetColumns" :key="`${item.id}-${column.key}`">
          <div v-if="column.key === 'actions'" class="flex items-center gap-2">
            <AppButton
              size="sm"
              variant="secondary"
              :disabled="model.pricePullTargetActionKey === String(item.id)"
              @click="model.openPriceEditDrawer(item)"
            >
              {{ model.t('common.edit') }}
            </AppButton>
            <AppButton
              size="sm"
              variant="danger"
              :disabled="model.pricePullTargetActionKey === String(item.id)"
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
            :title="column.key === 'instId' ? item.instId : column.key === 'quoteSymbol' ? item.quoteSymbol : undefined"
          >
            {{
              column.key === 'id'
                ? item.id
                : column.key === 'assetId'
                  ? item.assetId
                  : column.key === 'providerConfigId'
                    ? item.providerConfigId
                    : column.key === 'instType'
                      ? item.instType
                      : column.key === 'instId'
                        ? item.instId
                        : column.key === 'quoteSymbol'
                          ? item.quoteSymbol
                          : model.getEnabledText(item.enabled)
            }}
          </span>
        </template>
      </div>
    </TableRenderer>
  </div>

  <SchemaDrawerForm
    :open="model.priceDrawerOpen"
    :title="model.editingPricePullTargetId !== null ? model.t('monitorConfig.pricePullTargetUpdate') : model.t('monitorConfig.pricePullTargetCreate')"
    :subtitle="
      model.editingPricePullTargetId !== null
        ? model.t('monitorConfig.pricePullTargetEditing', { id: model.editingPricePullTargetId })
        : ''
    "
    :fields="model.pricePullTargetDrawerSchema"
    :form-value="model.pricePullTargetForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingPricePullTarget"
    :submit-label="
      model.creatingPricePullTarget
        ? model.editingPricePullTargetId !== null
          ? model.t('monitorConfig.pricePullTargetUpdating')
          : model.t('monitorConfig.pricePullTargetCreating')
        : model.editingPricePullTargetId !== null
          ? model.t('monitorConfig.pricePullTargetUpdate')
          : model.t('monitorConfig.pricePullTargetCreate')
    "
    :cancel-label="model.t('common.cancel')"
    max-width-class="max-w-[720px]"
    @close="model.closePriceDrawer"
    @submit="model.submitPriceDrawer"
    @field-change="model.onPricePullTargetFieldChange"
  />
</template>
