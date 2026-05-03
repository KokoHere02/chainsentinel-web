<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { AppButton, AppCard, FilterBar, AppInput, AppSelect, SchemaDrawerForm, TableRenderer } from '../ui'

const props = defineProps<{ model: Record<string, any> }>()

type TreeRow =
  | {
      rowType: 'address'
      key: string
      depth: 0
      id: number
      address: string
      tag: string
      chain: string
      enabled: boolean
    }
  | {
      rowType: 'scope'
      key: string
      depth: 1
      id: number
      parentAddressId: number
      chain: string
      network: string
      enabled: boolean
    }
  | {
      rowType: 'token'
      key: string
      depth: 2
      id: number
      parentScopeId: number
      tokenContract: string
      symbol?: string
      decimals?: number
      enabled: boolean
    }

const headers = computed(() => [
  props.model.t('monitorConfig.treeNode'),
  props.model.t('monitorConfig.treeType'),
  props.model.t('monitorConfig.treeContext'),
  props.model.t('monitorConfig.treeBalance'),
  props.model.t('monitorConfig.treeUpdatedAt'),
  props.model.t('monitorConfig.chainEnabled'),
  props.model.t('common.actions'),
])

const treeColumnsClass =
  'grid min-w-[1160px] grid-cols-[minmax(320px,1fr)_100px_160px_160px_160px_90px_100px] gap-4'
const treeRowClass =
  'grid min-w-[1160px] grid-cols-[minmax(320px,1fr)_100px_160px_160px_160px_90px_100px] items-center gap-4 border-b border-border/60 px-5 py-3 text-sm last:border-b-0'

const expandedAddressIds = ref<Set<number>>(new Set())
const expandedScopeIds = ref<Set<number>>(new Set())
const selectedAddressId = ref<number | null>(null)
const selectedScopeId = ref<number | null>(null)
const lockedAddressId = ref<number | null>(null)
const lockedScopeId = ref<number | null>(null)
const batchAddressDrawerOpen = ref(false)

const scopesByAddressId = computed(() => {
  const map = new Map<number, Array<Record<string, unknown>>>()
  for (const scope of props.model.addressScopes as Array<Record<string, unknown>>) {
    const parentId = Number(scope.monitorAddressId)
    const current = map.get(parentId) || []
    current.push(scope)
    map.set(parentId, current)
  }
  return map
})

const tokensByScopeId = computed(() => {
  const map = new Map<number, Array<Record<string, unknown>>>()
  for (const token of props.model.scopeTokens as Array<Record<string, unknown>>) {
    const parentId = Number(token.monitorScopeId)
    const current = map.get(parentId) || []
    current.push(token)
    map.set(parentId, current)
  }
  return map
})

const addressesById = computed(() => {
  const map = new Map<number, Record<string, unknown>>()
  for (const address of props.model.addresses as Array<Record<string, unknown>>) {
    map.set(Number(address.id), address)
  }
  return map
})

const scopesById = computed(() => {
  const map = new Map<number, Record<string, unknown>>()
  for (const scope of props.model.addressScopes as Array<Record<string, unknown>>) {
    map.set(Number(scope.id), scope)
  }
  return map
})

function getScopeHoldingInput(row: Extract<TreeRow, { rowType: 'scope' }>) {
  const parentAddress = addressesById.value.get(row.parentAddressId)
  if (!parentAddress) return null
  const address = String(parentAddress.address || '')
  if (!address) return null
  return { chain: row.chain, address }
}

function getTokenHoldingInput(row: Extract<TreeRow, { rowType: 'token' }>) {
  const parentScope = scopesById.value.get(row.parentScopeId)
  if (!parentScope) return null
  const parentAddressId = Number(parentScope.monitorAddressId)
  const parentAddress = addressesById.value.get(parentAddressId)
  if (!parentAddress) return null
  const address = String(parentAddress.address || '')
  const chain = String(parentScope.chain || '')
  if (!address || !chain) return null
  return { chain, address, tokenContract: row.tokenContract }
}

const treeRows = computed<TreeRow[]>(() => {
  const rows: TreeRow[] = []
  for (const address of props.model.addresses as Array<Record<string, unknown>>) {
    const addressId = Number(address.id)
    rows.push({
      rowType: 'address',
      key: `a-${addressId}`,
      depth: 0,
      id: addressId,
      address: String(address.address || ''),
      tag: String(address.tag || ''),
      chain: String(address.chain || ''),
      enabled: Boolean(address.enabled),
    })

    if (!expandedAddressIds.value.has(addressId)) continue
    const scopes = scopesByAddressId.value.get(addressId) || []
    for (const scope of scopes) {
      const scopeId = Number(scope.id)
      rows.push({
        rowType: 'scope',
        key: `s-${scopeId}`,
        depth: 1,
        id: scopeId,
        parentAddressId: addressId,
        chain: String(scope.chain || ''),
        network: String(scope.network || ''),
        enabled: Boolean(scope.enabled),
      })

      if (!expandedScopeIds.value.has(scopeId)) continue
      const tokens = tokensByScopeId.value.get(scopeId) || []
      for (const token of tokens) {
        const tokenId = Number(token.id)
        rows.push({
          rowType: 'token',
          key: `t-${tokenId}`,
          depth: 2,
          id: tokenId,
          parentScopeId: scopeId,
          tokenContract: String(token.tokenContract || ''),
          symbol: token.symbol ? String(token.symbol) : undefined,
          decimals: typeof token.decimals === 'number' ? token.decimals : undefined,
          enabled: Boolean(token.enabled),
        })
      }
    }
  }
  return rows
})

function toggleAddress(id: number) {
  const next = new Set(expandedAddressIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expandedAddressIds.value = next
  selectedAddressId.value = id
}

function toggleScope(id: number) {
  const next = new Set(expandedScopeIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expandedScopeIds.value = next
  selectedScopeId.value = id
}

function getRowLabel(row: TreeRow) {
  if (row.rowType === 'address') return row.address
  if (row.rowType === 'scope') return `${row.chain} / ${row.network}`
  return row.symbol ? `${row.symbol} (${row.tokenContract})` : row.tokenContract
}

function getTypeCell(row: TreeRow) {
  if (row.rowType === 'address') return props.model.t('monitorConfig.treeTypeAddress')
  if (row.rowType === 'scope') return props.model.t('monitorConfig.treeTypeScope')
  return props.model.t('monitorConfig.treeTypeToken')
}

function getContextCell(row: TreeRow) {
  if (row.rowType === 'address') return row.tag || '--'
  if (row.rowType === 'scope') return `${row.chain} / ${row.network}`
  const parentScope = scopesById.value.get(row.parentScopeId)
  if (!parentScope) return `Scope#${row.parentScopeId}`
  return `${String(parentScope.chain || '--')} / ${String(parentScope.network || '--')}`
}

function getPrimaryCell(row: TreeRow) {
  if (row.rowType === 'scope') {
    const input = getScopeHoldingInput(row)
    return input ? props.model.formatAddressHoldingBalance(input) : '--'
  }
  if (row.rowType === 'token') {
    const input = getTokenHoldingInput(row)
    return input ? props.model.formatTokenHoldingBalance(input) : '--'
  }
  return '--'
}

function getSecondaryCell(row: TreeRow) {
  if (row.rowType === 'token') {
    const input = getTokenHoldingInput(row)
    const updatedAt = input ? props.model.formatTokenHoldingUpdatedAt(input) : '--'
    if (updatedAt !== '--') return updatedAt
    return row.decimals ?? '--'
  }
  if (row.rowType === 'scope') {
    const input = getScopeHoldingInput(row)
    return input ? props.model.formatAddressHoldingUpdatedAt(input) : '--'
  }
  return '--'
}

function openAddressScopeDrawerForAddress(addressId: number) {
  selectedAddressId.value = addressId
  lockedAddressId.value = addressId
  props.model.openAddressScopeCreateDrawerForAddress(addressId)
}

function openScopeTokenDrawerForScope(scopeId: number) {
  selectedScopeId.value = scopeId
  lockedScopeId.value = scopeId
  props.model.openScopeTokenCreateDrawerForScope(scopeId)
}

const addressScopeDrawerSchemaWithOptions = computed(() => {
  const addressOptions = props.model.addressOptions ?? []
  return props.model.addressScopeDrawerSchema.map((field: any) => {
    if (field.key === 'monitorAddressId') {
      const options =
        lockedAddressId.value === null
          ? addressOptions
          : addressOptions.filter(
              (item: { value: string | number }) => Number(item.value) === lockedAddressId.value,
            )
      return {
        ...field,
        type: 'text',
        options,
        disabled: lockedAddressId.value !== null,
        placeholder: props.model.t('monitorConfig.selectParentAddress'),
      }
    }
    return field
  })
})

const scopeTokenDrawerSchemaWithOptions = computed(() => {
  const scopeOptions = props.model.addressScopeOptions ?? []
  return props.model.scopeTokenDrawerSchema.map((field: any) => {
    if (field.key === 'monitorScopeId') {
      const options =
        lockedScopeId.value === null
          ? scopeOptions
          : scopeOptions.filter(
              (item: { value: string | number }) => Number(item.value) === lockedScopeId.value,
            )
      return {
        ...field,
        type: 'text',
        options,
        disabled: lockedScopeId.value !== null,
        placeholder: props.model.t('monitorConfig.selectParentScope'),
      }
    }
    return field
  })
})

const addressModeLabel = computed(() =>
  props.model.editingAddressId != null ? props.model.t('common.edit') : props.model.t('common.create'),
)
const scopeModeLabel = computed(() =>
  props.model.editingAddressScopeId != null ? props.model.t('common.edit') : props.model.t('common.create'),
)
const tokenModeLabel = computed(() =>
  props.model.editingScopeTokenId != null ? props.model.t('common.edit') : props.model.t('common.create'),
)

const scopeParentAddressId = computed(() => {
  const id = String(props.model.addressScopeForm?.monitorAddressId ?? '').trim()
  return id || '--'
})

const tokenParentScopeId = computed(() => {
  const id = String(props.model.scopeTokenForm?.monitorScopeId ?? '').trim()
  return id || '--'
})

const addressDrawerTitle = computed(
  () => `${addressModeLabel.value} · ${props.model.t('monitorConfig.treeTypeAddress')}`,
)
const addressSubmitLabel = computed(() =>
  props.model.creatingAddress 
    ? props.model.t('monitorConfig.addressCreating') 
    : (props.model.editingAddressId != null ? props.model.t('common.save') : props.model.t('common.create'))
)

const scopeDrawerTitle = computed(() =>
  `${scopeModeLabel.value} · ${props.model.t('monitorConfig.treeTypeScope')} · Address#${scopeParentAddressId.value}`,
)
const scopeSubmitLabel = computed(() =>
  props.model.creatingAddressScope
    ? props.model.t('monitorConfig.scopeCreating')
    : (props.model.editingAddressScopeId != null ? props.model.t('common.save') : props.model.t('common.create'))
)

const tokenDrawerTitle = computed(() =>
  `${tokenModeLabel.value} · ${props.model.t('monitorConfig.treeTypeToken')} · Scope#${tokenParentScopeId.value}`,
)
const tokenSubmitLabel = computed(() =>
  props.model.creatingScopeToken
    ? props.model.t('monitorConfig.scopeTokenCreating')
    : (props.model.editingScopeTokenId != null ? props.model.t('common.save') : props.model.t('common.create'))
)

const treeTableLoading = computed(
  () => Boolean(props.model.loadingAddresses) && treeRows.value.length === 0,
)
const addressTouched = ref<Record<string, boolean>>({})
const addressSubmitAttempted = ref(false)
const scopeTokenTouched = ref<Record<string, boolean>>({})
const scopeTokenSubmitAttempted = ref(false)

function getScopeCount(addressId: number) {
  return scopesByAddressId.value.get(addressId)?.length ?? 0
}

function getTokenCount(scopeId: number) {
  return tokensByScopeId.value.get(scopeId)?.length ?? 0
}

function hasWhitespace(value: string) {
  return /\s/.test(value)
}

function isValidAddress(value: string) {
  return value.length > 0 && !hasWhitespace(value)
}

function isValidTokenContract(value: string) {
  return value.length > 0 && !hasWhitespace(value)
}

function getAddressValidationErrors() {
  const errors: Record<string, string> = {}
  const address = String(props.model.addressForm?.address ?? '').trim()
  const tag = String(props.model.addressForm?.tag ?? '').trim()

  if (!address) {
    errors.address = props.model.t('monitorConfig.validationAddressRequired')
  } else if (!isValidAddress(address)) {
    errors.address = props.model.t('monitorConfig.validationAddressFormat')
  }

  if (!tag) {
    errors.tag = props.model.t('monitorConfig.validationTagRequired')
  }

  return errors
}

function getScopeTokenValidationErrors() {
  const errors: Record<string, string> = {}
  const tokenContract = String(props.model.scopeTokenForm?.tokenContract ?? '').trim()
  const decimalsRaw = String(props.model.scopeTokenForm?.decimals ?? '').trim()

  if (!tokenContract) {
    errors.tokenContract = props.model.t('monitorConfig.validationTokenContractRequired')
  } else if (!isValidTokenContract(tokenContract)) {
    errors.tokenContract = props.model.t('monitorConfig.validationTokenContractFormat')
  }

  if (decimalsRaw) {
    const decimals = Number.parseInt(decimalsRaw, 10)
    if (!/^\d+$/.test(decimalsRaw)) {
      errors.decimals = props.model.t('monitorConfig.validationDecimalsInteger')
    } else if (!Number.isFinite(decimals) || decimals < 0 || decimals > 255) {
      errors.decimals = props.model.t('monitorConfig.validationDecimalsRange')
    }
  }

  return errors
}

const addressFieldErrors = computed(() => {
  const rawErrors = getAddressValidationErrors()
  const visible: Record<string, string> = {}
  for (const [key, message] of Object.entries(rawErrors)) {
    if (addressSubmitAttempted.value || addressTouched.value[key]) {
      visible[key] = message
    }
  }
  return visible
})

const scopeTokenFieldErrors = computed(() => {
  const rawErrors = getScopeTokenValidationErrors()
  const visible: Record<string, string> = {}
  for (const [key, message] of Object.entries(rawErrors)) {
    if (scopeTokenSubmitAttempted.value || scopeTokenTouched.value[key]) {
      visible[key] = message
    }
  }
  return visible
})

async function submitAddressDrawerWithValidation() {
  addressSubmitAttempted.value = true
  if (Object.keys(getAddressValidationErrors()).length > 0) {
    return
  }
  await props.model.submitAddressDrawer()
}

async function submitScopeTokenDrawerWithValidation() {
  scopeTokenSubmitAttempted.value = true
  if (Object.keys(getScopeTokenValidationErrors()).length > 0) {
    return
  }
  await props.model.submitScopeTokenDrawer()
}

function onAddressFieldChangeWithValidation(payload: { key: string; value: string | boolean }) {
  addressTouched.value = { ...addressTouched.value, [payload.key]: true }
  props.model.onAddressFieldChange(payload)
}

function onScopeTokenFieldChangeWithValidation(payload: { key: string; value: string | boolean }) {
  scopeTokenTouched.value = { ...scopeTokenTouched.value, [payload.key]: true }
  props.model.onScopeTokenFieldChange(payload)
}

async function submitBatchAddress() {
  const success = await props.model.submitBatchAddress()
  if (success) {
    batchAddressDrawerOpen.value = false
  }
}

function onEdit(row: TreeRow) {
  lockedAddressId.value = null
  lockedScopeId.value = null
  if (row.rowType === 'address') {
    props.model.openAddressEditDrawer(row)
  } else if (row.rowType === 'scope') {
    props.model.openAddressScopeEditDrawer({
      id: row.id,
      monitorAddressId: row.parentAddressId,
      chain: row.chain,
      network: row.network,
      enabled: row.enabled,
    })
  } else if (row.rowType === 'token') {
    props.model.openScopeTokenEditDrawer({
      id: row.id,
      monitorScopeId: row.parentScopeId,
      tokenContract: row.tokenContract,
      symbol: row.symbol,
      decimals: row.decimals,
      enabled: row.enabled,
    })
  }
}

watch(
  () => props.model.addressDrawerOpen,
  (open) => {
    if (!open) {
      addressTouched.value = {}
      addressSubmitAttempted.value = false
    }
  },
)

watch(
  () => props.model.addressScopeDrawerOpen,
  (open) => {
    if (!open) {
      lockedAddressId.value = null
    }
  },
)

watch(
  () => props.model.scopeTokenDrawerOpen,
  (open) => {
    if (!open) {
      lockedScopeId.value = null
      scopeTokenTouched.value = {}
      scopeTokenSubmitAttempted.value = false
    }
  },
)

function onDelete(row: TreeRow) {
  if (row.rowType === 'address') {
    void props.model.removeMonitorAddress(row.id)
  } else if (row.rowType === 'scope') {
    void props.model.removeAddressScope(row.id)
  } else if (row.rowType === 'token') {
    void props.model.removeScopeToken(row.id)
  }
}
</script>

<template>
  <AddressMonitorDrawer
    v-if="batchAddressDrawerOpen"
    v-model="model.batchAddressForm"
    :chains="model.chains"
    :submitting="model.creatingAddress"
    @close="batchAddressDrawerOpen = false"
    @submit="submitBatchAddress"
  />

  <AppCard>
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <p class="ui-section-label">{{ model.t('monitorConfig.addressConfig') }}</p>
        <AppButton variant="secondary" class="ui-accent-soft" :disabled="!model.canWriteMonitorConfig" :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''" @click="batchAddressDrawerOpen = true">
          <span class="mr-2">+</span> {{ model.t('monitorConfig.batchAddressTitle') }}
        </AppButton>
      </div>
      <FilterBar>
        <template #filters>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <AppInput v-model="model.addressFilters.q" type="text" :placeholder="model.t('monitorConfig.keyword')" />
            <AppSelect v-model="model.addressFilters.enabled" :options="model.enabledFilterOptions" />
            <AppInput v-model="model.addressFilters.limit" type="number" min="1" :placeholder="model.t('monitorConfig.limit')" />
          </div>
        </template>
        <template #actions>
          <AppButton :disabled="model.loadingAddresses" @click="model.fetchAddresses(false)">{{ model.t('common.search') }}</AppButton>
          <AppButton variant="accent" :disabled="model.loadingAddresses" @click="model.fetchAddresses(true)">
            {{ model.t('monitorConfig.searchExact') }}
          </AppButton>
          <AppButton variant="secondary" :disabled="model.loadingAddressHoldings" @click="model.fetchAddressHoldings()">
            {{ model.t('monitorConfig.addressBalanceRefresh') }}
          </AppButton>
        </template>
      </FilterBar>
      <p v-if="model.addressErrorMessage" class="text-sm text-rose-500">{{ model.addressErrorMessage }}</p>
      <p v-if="model.addressHoldingErrorMessage" class="text-sm text-rose-500">{{ model.addressHoldingErrorMessage }}</p>
    </div>
  </AppCard>

  <AppCard>
    <div class="flex flex-wrap items-center gap-4">
      <div class="flex-1 min-w-[200px]">
        <p class="text-sm font-semibold text-text">{{ model.t('monitorConfig.treeNode') }}</p>
        <p class="mt-1 text-xs text-muted">{{ model.t('monitorConfig.treeCreateAddressHint') }}</p>
      </div>
      <div class="flex items-center gap-2">
        <AppButton size="sm" variant="secondary" :disabled="!model.canWriteMonitorConfig" :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''" @click="model.openAddressCreateDrawer">
          {{ model.t('monitorConfig.treeTypeAddress') }}
        </AppButton>
      </div>
    </div>

    <p v-if="model.addressScopeErrorMessage" class="mt-2 text-sm text-rose-500">{{ model.addressScopeErrorMessage }}</p>
    <p v-if="model.scopeTokenErrorMessage" class="mt-2 text-sm text-rose-500">{{ model.scopeTokenErrorMessage }}</p>
  </AppCard>

  <TableRenderer
    :columns-class="treeColumnsClass"
    :headers="headers"
    :shared-scroll="true"
    :sticky-header="true"
    scroll-class="max-h-[760px]"
    :loading="treeTableLoading"
    :loading-label="model.t('common.loading')"
    :empty-title="model.t('monitorConfig.addressEmpty')"
    :rows="treeRows"
  >
    <template v-for="row in treeRows" :key="row.key">
      <div
        :class="[
          treeRowClass,
          row.rowType === 'address' ? 'bg-surface-muted/30 border-l-4 border-l-primary' : '',
          row.rowType === 'scope' ? 'bg-surface-muted/15 border-l-4 border-l-primary/40' : '',
          row.rowType === 'token' ? 'border-l-4 border-l-transparent' : '',
        ]"
      >
        <div class="min-w-0 truncate flex items-center" :style="{ paddingLeft: `${row.depth * 1.5}rem` }">
          <button v-if="row.rowType === 'address'" class="mr-2 flex h-5 w-5 items-center justify-center rounded bg-primary/10 text-[10px] text-primary hover:bg-primary/20" @click="toggleAddress(row.id)">
            {{ expandedAddressIds.has(row.id) ? '−' : '+' }}
          </button>
          <button v-else-if="row.rowType === 'scope'" class="mr-2 flex h-4 w-4 items-center justify-center rounded bg-primary/5 text-[10px] text-primary/70 hover:bg-primary/10" @click="toggleScope(row.id)">
            {{ expandedScopeIds.has(row.id) ? '−' : '+' }}
          </button>
          <div v-else class="mr-2 w-4 flex justify-center">
            <span class="h-1 w-1 rounded-full bg-muted-foreground/30"></span>
          </div>
          <span :class="[
            'truncate',
            row.rowType === 'token' ? 'text-muted text-xs' : 'text-text font-medium'
          ]">{{ getRowLabel(row) }}</span>
        </div>
        <span class="min-w-0 text-xs font-mono text-muted uppercase tracking-tight">{{ getTypeCell(row) }}</span>
        <span class="min-w-0 truncate text-xs text-muted/80">{{ getContextCell(row) }}</span>
        <span class="min-w-0 text-sm">{{ getPrimaryCell(row) }}</span>
        <span class="min-w-0 text-sm text-muted">{{ getSecondaryCell(row) }}</span>
        <div class="flex items-center">
          <span :class="[
            'inline-block h-2 w-2 rounded-full mr-2',
            row.enabled ? 'bg-emerald-500' : 'bg-rose-500'
          ]"></span>
          <span class="min-w-0 text-xs text-muted">{{ model.getEnabledText(Boolean(row.enabled)) }}</span>
        </div>
        <div class="flex items-center gap-3">
          <button
            v-if="row.rowType === 'address'"
            class="text-muted transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            :title="model.t('monitorConfig.treeTypeScope')"
            :disabled="!model.canWriteMonitorConfig"
            :aria-label="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : model.t('monitorConfig.treeTypeScope')"
            @click.stop="openAddressScopeDrawerForAddress(row.id)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
          <button
            v-if="row.rowType === 'scope'"
            class="text-muted transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            :title="model.t('monitorConfig.treeTypeToken')"
            :disabled="!model.canWriteMonitorConfig"
            :aria-label="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : model.t('monitorConfig.treeTypeToken')"
            @click.stop="openScopeTokenDrawerForScope(row.id)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
          <button class="text-muted transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40" :disabled="!model.canWriteMonitorConfig" :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : model.t('common.edit')" @click.stop="onEdit(row)">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </button>
          <button class="text-muted transition-colors hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40" :disabled="!model.canWriteMonitorConfig" :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : model.t('common.delete')" @click.stop="onDelete(row)">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
          </button>
        </div>
      </div>
      <div
        v-if="row.rowType === 'address' && expandedAddressIds.has(row.id) && (model.loadingAddressScopes || getScopeCount(row.id) === 0)"
        :class="[treeRowClass, 'bg-surface-muted/10']"
      >
        <div class="col-span-7 min-w-0 pl-9 flex items-center justify-between gap-3">
          <span class="truncate text-xs text-muted">
            {{ model.loadingAddressScopes ? model.t('common.loading') : model.t('monitorConfig.scopeEmpty') }}
          </span>
          <AppButton
            v-if="!model.loadingAddressScopes"
            size="sm"
            variant="secondary"
            class="h-7 px-2 text-[11px]"
            :disabled="!model.canWriteMonitorConfig"
            :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
            @click.stop="openAddressScopeDrawerForAddress(row.id)"
          >
            + {{ model.t('monitorConfig.treeTypeScope') }}
          </AppButton>
        </div>
      </div>
      <div
        v-if="row.rowType === 'scope' && expandedScopeIds.has(row.id) && (model.loadingScopeTokens || getTokenCount(row.id) === 0)"
        :class="[treeRowClass, 'bg-surface-muted/5']"
      >
        <div class="col-span-7 min-w-0 pl-14 flex items-center justify-between gap-3">
          <span class="truncate text-xs text-muted">
            {{ model.loadingScopeTokens ? model.t('common.loading') : model.t('monitorConfig.scopeTokenEmpty') }}
          </span>
          <AppButton
            v-if="!model.loadingScopeTokens"
            size="sm"
            variant="secondary"
            class="h-7 px-2 text-[11px]"
            :disabled="!model.canWriteMonitorConfig"
            :title="!model.canWriteMonitorConfig ? model.t('monitorConfig.writeForbidden') : ''"
            @click.stop="openScopeTokenDrawerForScope(row.id)"
          >
            + {{ model.t('monitorConfig.treeTypeToken') }}
          </AppButton>
        </div>
      </div>
    </template>
  </TableRenderer>

  <SchemaDrawerForm
    :open="model.addressDrawerOpen"
    :title="addressDrawerTitle"
    :subtitle="model.t('monitorConfig.treeFormAddressSubtitle')"
    :fields="model.addressDrawerSchema"
    :form-value="model.addressForm"
    :field-errors="addressFieldErrors"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingAddress"
    :submit-disabled="!model.canWriteMonitorConfig"
    :submit-label="addressSubmitLabel"
    :cancel-label="model.t('common.cancel')"
    :helper-text="model.t('monitorConfig.addressLatest', { value: model.latestCreatedAddress?.id ?? '--' })"
    @close="model.closeAddressDrawer"
    @submit="submitAddressDrawerWithValidation"
    @field-change="onAddressFieldChangeWithValidation"
  />

  <SchemaDrawerForm
    :open="model.addressScopeDrawerOpen"
    :title="scopeDrawerTitle"
    :subtitle="model.t('monitorConfig.treeFormScopeSubtitle', { id: scopeParentAddressId })"
    :fields="addressScopeDrawerSchemaWithOptions"
    :form-value="model.addressScopeForm"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingAddressScope"
    :submit-disabled="!model.canWriteMonitorConfig"
    :submit-label="scopeSubmitLabel"
    :cancel-label="model.t('common.cancel')"
    :helper-text="model.t('monitorConfig.scopeLatest', { value: model.latestCreatedAddressScope?.id ?? '--' })"
    @close="model.closeAddressScopeDrawer"
    @submit="model.submitAddressScopeDrawer"
    @field-change="model.onAddressScopeFieldChange"
  />

  <SchemaDrawerForm
    :open="model.scopeTokenDrawerOpen"
    :title="tokenDrawerTitle"
    :subtitle="model.t('monitorConfig.treeFormTokenSubtitle', { id: tokenParentScopeId })"
    :fields="scopeTokenDrawerSchemaWithOptions"
    :form-value="model.scopeTokenForm"
    :field-errors="scopeTokenFieldErrors"
    :enabled-options="model.enabledOptions"
    :submitting="model.creatingScopeToken"
    :submit-disabled="!model.canWriteMonitorConfig"
    :submit-label="tokenSubmitLabel"
    :cancel-label="model.t('common.cancel')"
    :helper-text="model.t('monitorConfig.scopeTokenLatest', { value: model.latestCreatedScopeToken?.id ?? '--' })"
    @close="model.closeScopeTokenDrawer"
    @submit="submitScopeTokenDrawerWithValidation"
    @field-change="onScopeTokenFieldChangeWithValidation"
  />
</template>
