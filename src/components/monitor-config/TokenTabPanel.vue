<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer } from '../ui'
import { monitorConfigTokenColumns, monitorConfigTokenTableLayout } from '../../config/tableColumns'

const props = defineProps<{
  model: Record<string, any>
}>()

const headers = computed(() => monitorConfigTokenColumns.map((column) => props.model.t(column.headerKey)))
const headerAlignClasses = computed(() => monitorConfigTokenColumns.map((column) => column.alignClass ?? ''))
const tokenTouched = ref<Record<string, boolean>>({})
const tokenSubmitAttempted = ref(false)

function hasWhitespace(value: string) {
  return /\s/.test(value)
}

function isValidTokenContract(value: string) {
  return value.length > 0 && !hasWhitespace(value)
}

function getTokenValidationErrors() {
  const errors: Record<string, string> = {}
  const chain = String(props.model.tokenForm?.chain ?? '').trim()
  const tokenContract = String(props.model.tokenForm?.tokenContract ?? '').trim()
  const symbol = String(props.model.tokenForm?.symbol ?? '').trim()

  if (!chain) {
    errors.chain = props.model.t('monitorConfig.validationChainRequired')
  }

  if (!tokenContract) {
    errors.tokenContract = props.model.t('monitorConfig.validationTokenContractRequired')
  } else if (!isValidTokenContract(tokenContract)) {
    errors.tokenContract = props.model.t('monitorConfig.validationTokenContractFormat')
  }

  if (!symbol) {
    errors.symbol = props.model.t('monitorConfig.validationSymbolRequired')
  }

  return errors
}

const tokenFieldErrors = computed(() => {
  const rawErrors = getTokenValidationErrors()
  const visible: Record<string, string> = {}
  for (const [key, message] of Object.entries(rawErrors)) {
    if (tokenSubmitAttempted.value || tokenTouched.value[key]) {
      visible[key] = message
    }
  }
  return visible
})

function onTokenFieldChangeWithValidation(payload: { key: string; value: string | boolean }) {
  tokenTouched.value = { ...tokenTouched.value, [payload.key]: true }
  props.model.onTokenFieldChange(payload)
}

async function submitTokenDrawerWithValidation() {
  tokenSubmitAttempted.value = true
  if (Object.keys(getTokenValidationErrors()).length > 0) {
    return
  }
  await props.model.submitTokenDrawer()
}

watch(
  () => props.model.tokenDrawerOpen,
  (open) => {
    if (!open) {
      tokenTouched.value = {}
      tokenSubmitAttempted.value = false
    }
  },
)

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
          <AppButton variant="secondary" class="ui-accent-soft" :disabled="!model.canWriteMonitorConfig" :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''" @click="model.openTokenCreateDrawer">
            {{ model.t('common.create') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.tokenErrorMessage" class="text-sm text-rose-500">{{ model.tokenErrorMessage }}</p>
    </div>
  </AppCard>

  <TableRenderer
    :columns-class="monitorConfigTokenTableLayout.columnsClass"
    :headers="headers"
    :header-align-classes="headerAlignClasses"
    :shared-scroll="true"
    :sticky-header="true"
    scroll-class="max-h-[560px]"
    :loading="model.loadingTokens"
    :loading-label="model.t('common.loading')"
    :empty-title="model.t('monitorConfig.tokenEmpty')"
    :rows="model.tokens"
  >
    <template v-for="item in model.tokens" :key="item.id">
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
  </TableRenderer>

  <SchemaDrawerForm
    :open="model.tokenDrawerOpen"
    :title="model.t('monitorConfig.tokenConfig')"
    :fields="model.tokenDrawerSchema"
    :form-value="model.tokenForm"
    :field-errors="tokenFieldErrors"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingToken"
    :submit-disabled="!model.canWriteMonitorConfig"
    :submit-label="model.creatingToken ? model.t('monitorConfig.tokenCreating') : model.t('common.create')"
    :cancel-label="model.t('common.cancel')"
    :helper-text="model.t('monitorConfig.tokenLatest', { value: model.latestCreatedToken?.id ?? '--' })"
    @close="model.closeTokenDrawer"
    @submit="submitTokenDrawerWithValidation"
    @field-change="onTokenFieldChangeWithValidation"
  />
</template>
