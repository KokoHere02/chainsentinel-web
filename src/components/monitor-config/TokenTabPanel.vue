<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer } from '../ui'
import { monitorConfigTokenColumns, monitorConfigTokenTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() => monitorConfigTokenColumns.map((column) => props.model.t(column.headerKey)))
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ model.t('monitorConfig.tokenConfig') }}</p>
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
          <AppButton variant="secondary" class="border-primary/45 bg-primary/12 text-primary hover:bg-primary/16" @click="model.openTokenCreateDrawer">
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
      <div
        v-for="item in model.tokens"
        :key="item.id"
        :class="monitorConfigTokenTableLayout.rowClass"
      >
        <template v-for="column in monitorConfigTokenColumns" :key="`${item.id}-${column.key}`">
          <span
            class="min-w-0"
            :class="[
              column.key === 'tokenContract' || column.key === 'symbol' ? 'truncate' : '',
              column.key === 'tokenContract' ? 'text-text' : 'text-muted',
              column.alignClass,
            ]"
            :title="column.key === 'tokenContract' ? item.tokenContract : column.key === 'symbol' ? item.symbol : undefined"
          >
            {{
              column.key === 'chain'
                ? item.chain
                : column.key === 'tokenContract'
                  ? item.tokenContract
                  : column.key === 'symbol'
                    ? item.symbol
                    : model.getEnabledText(item.enabled)
            }}
          </span>
        </template>
      </div>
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
