<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AppButton,
  AppCard,
  AppEmptyState,
  FilterBar,
  AppInput,
  AppLoadingState,
  AppSelect,
  DataTableShell,
} from '../components/ui'
import {
  monitorConfigAddressColumns,
  monitorConfigAddressTableLayout,
  monitorConfigChainColumns,
  monitorConfigChainTableLayout,
  monitorConfigPricePullTargetColumns,
  monitorConfigPricePullTargetTableLayout,
  monitorConfigTokenColumns,
  monitorConfigTokenTableLayout,
} from '../config/tableColumns'
import { useMonitorConfigPage } from '../composables/useMonitorConfigPage'

const {
  t,
  loadingAddresses,
  loadingTokens,
  loadingChains,
  loadingPricePullTargets,
  chainActionKey,
  pricePullTargetActionKey,
  creatingAddress,
  creatingToken,
  creatingChain,
  creatingPricePullTarget,
  addressErrorMessage,
  addressSuccessMessage,
  tokenErrorMessage,
  tokenSuccessMessage,
  chainErrorMessage,
  chainSuccessMessage,
  pricePullTargetErrorMessage,
  pricePullTargetSuccessMessage,
  addresses,
  tokens,
  chains,
  pricePullTargets,
  latestCreatedAddress,
  latestCreatedToken,
  latestCreatedChain,
  editingPricePullTargetId,
  addressForm,
  tokenForm,
  chainForm,
  pricePullTargetForm,
  addressFilters,
  tokenFilters,
  pricePullTargetFilters,
  enabledOptions,
  enabledFilterOptions,
  fetchAddresses,
  fetchTokens,
  fetchPricePullTargets,
  submitAddress,
  submitToken,
  fetchChains,
  submitChain,
  submitPricePullTarget,
  startEditPricePullTarget,
  cancelEditPricePullTarget,
  toggleChainEnabled,
  removeChain,
  removePricePullTarget,
  onAddressEnabledModelChange,
  onTokenEnabledModelChange,
  onChainEnabledModelChange,
  onPricePullTargetEnabledModelChange,
} = useMonitorConfigPage()

type MonitorConfigTabKey = 'address' | 'token' | 'price' | 'chain'

const activeTab = ref<MonitorConfigTabKey>('address')
const tabItems = computed(() => [
  { key: 'address' as const, label: t('monitorConfig.addressConfig') },
  { key: 'token' as const, label: t('monitorConfig.tokenConfig') },
  { key: 'price' as const, label: t('monitorConfig.pricePullTargetConfig') },
  { key: 'chain' as const, label: t('monitorConfig.chainConfig') },
])
const addressTableHeaders = computed(() => monitorConfigAddressColumns.map((column) => t(column.headerKey)))
const tokenTableHeaders = computed(() => monitorConfigTokenColumns.map((column) => t(column.headerKey)))
const pricePullTargetTableHeaders = computed(() => monitorConfigPricePullTargetColumns.map((column) => t(column.headerKey)))
const chainTableHeaders = computed(() => monitorConfigChainColumns.map((column) => t(column.headerKey)))

function setActiveTab(key: MonitorConfigTabKey) {
  activeTab.value = key
}

const priceDrawerOpen = ref(false)
const addressDrawerOpen = ref(false)
const tokenDrawerOpen = ref(false)
const chainDrawerOpen = ref(false)
const chainFilterDraft = ref({
  keyword: '',
  enabled: '',
})
const chainFilterApplied = ref({
  keyword: '',
  enabled: '',
})

function openPriceCreateDrawer() {
  cancelEditPricePullTarget()
  priceDrawerOpen.value = true
}

function openPriceEditDrawer(item: (typeof pricePullTargets.value)[number]) {
  startEditPricePullTarget(item)
  priceDrawerOpen.value = true
}

function closePriceDrawer() {
  cancelEditPricePullTarget()
  priceDrawerOpen.value = false
}

async function submitPriceDrawer() {
  await submitPricePullTarget()
  if (!pricePullTargetErrorMessage.value) {
    priceDrawerOpen.value = false
  }
}

function openAddressCreateDrawer() {
  addressDrawerOpen.value = true
}

function closeAddressDrawer() {
  addressDrawerOpen.value = false
}

async function submitAddressDrawer() {
  await submitAddress()
  if (!addressErrorMessage.value) {
    addressDrawerOpen.value = false
  }
}

function openTokenCreateDrawer() {
  tokenDrawerOpen.value = true
}

function closeTokenDrawer() {
  tokenDrawerOpen.value = false
}

async function submitTokenDrawer() {
  await submitToken()
  if (!tokenErrorMessage.value) {
    tokenDrawerOpen.value = false
  }
}

function openChainCreateDrawer() {
  chainDrawerOpen.value = true
}

function closeChainDrawer() {
  chainDrawerOpen.value = false
}

async function submitChainDrawer() {
  await submitChain()
  if (!chainErrorMessage.value) {
    chainDrawerOpen.value = false
  }
}

function applyChainFilter() {
  chainFilterApplied.value = {
    keyword: chainFilterDraft.value.keyword.trim(),
    enabled: chainFilterDraft.value.enabled,
  }
}

function resetChainFilter() {
  chainFilterDraft.value = {
    keyword: '',
    enabled: '',
  }
  chainFilterApplied.value = {
    keyword: '',
    enabled: '',
  }
}

const filteredChains = computed(() => {
  const keyword = chainFilterApplied.value.keyword.toLowerCase()
  const enabled =
    chainFilterApplied.value.enabled === ''
      ? null
      : chainFilterApplied.value.enabled === 'true'

  return chains.value.filter((item) => {
    const keywordMatched =
      keyword === '' ||
      item.chain.toLowerCase().includes(keyword) ||
      item.network.toLowerCase().includes(keyword) ||
      item.rpcUrl.toLowerCase().includes(keyword)
    const enabledMatched = enabled === null || item.enabled === enabled
    return keywordMatched && enabledMatched
  })
})

function getEnabledText(enabled: boolean) {
  return enabled ? t('common.enabled') : t('common.disabled')
}
</script>

<template>
  <section class="space-y-6">
    <AppCard>
      <div class="max-w-3xl">
        <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('monitorConfig.eyebrow') }}</p>
        <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">{{ t('monitorConfig.title') }}</h2>
        <p class="mt-3 text-sm leading-6 text-muted">{{ t('monitorConfig.description') }}</p>
      </div>
    </AppCard>

    <div class="rounded-[1.15rem] border border-border/80 bg-surface/70 px-4 py-3 shadow-soft">
      <div class="flex flex-wrap gap-2">
        <AppButton
          v-for="item in tabItems"
          :key="item.key"
          :variant="activeTab === item.key ? 'primary' : 'secondary'"
          size="sm"
          @click="setActiveTab(item.key)"
        >
          {{ item.label }}
        </AppButton>
      </div>
    </div>

    <template v-if="activeTab === 'address'">
      <AppCard>
        <div class="space-y-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('monitorConfig.addressConfig') }}</p>
          <FilterBar>
            <template #filters>
              <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <AppInput v-model="addressFilters.q" type="text" :placeholder="t('monitorConfig.keyword')" />
                <AppInput v-model="addressFilters.chain" type="text" :placeholder="t('monitorConfig.addressChain')" />
                <AppSelect v-model="addressFilters.enabled" :options="enabledFilterOptions" />
                <AppInput v-model="addressFilters.limit" type="number" min="1" :placeholder="t('monitorConfig.limit')" />
              </div>
            </template>
            <template #actions>
              <AppButton :disabled="loadingAddresses" @click="fetchAddresses(false)">
                {{ t('common.search') }}
              </AppButton>
              <AppButton variant="accent" :disabled="loadingAddresses" @click="fetchAddresses(true)">
                {{ t('monitorConfig.searchExact') }}
              </AppButton>
              <AppButton variant="secondary" class="border-primary/45 bg-primary/12 text-primary hover:bg-primary/16" @click="openAddressCreateDrawer">
                {{ t('common.create') }}
              </AppButton>
            </template>
          </FilterBar>
          <p v-if="addressErrorMessage" class="text-sm text-rose-500">{{ addressErrorMessage }}</p>
          <p v-if="addressSuccessMessage" class="text-sm text-emerald-500">{{ addressSuccessMessage }}</p>
        </div>
      </AppCard>

      <div class="overflow-x-auto">
        <DataTableShell
          :columns-class="monitorConfigAddressTableLayout.columnsClass"
          :headers="addressTableHeaders"
        >
          <AppLoadingState v-if="loadingAddresses" :label="t('common.loading')" />
          <AppEmptyState v-else-if="addresses.length === 0" :title="t('monitorConfig.addressEmpty')" />
          <template v-else>
            <div
              v-for="item in addresses"
              :key="item.id"
              :class="monitorConfigAddressTableLayout.rowClass"
            >
              <template v-for="column in monitorConfigAddressColumns" :key="`${item.id}-${column.key}`">
                <span
                  class="min-w-0"
                  :class="[
                    column.key === 'address' || column.key === 'tag' ? 'truncate' : '',
                    column.key === 'address' ? 'text-text' : 'text-muted',
                    column.alignClass,
                  ]"
                  :title="column.key === 'address' ? item.address : column.key === 'tag' ? item.tag : undefined"
                >
                  {{
                    column.key === 'chain'
                      ? item.chain
                      : column.key === 'address'
                        ? item.address
                        : column.key === 'tag'
                          ? item.tag
                          : getEnabledText(item.enabled)
                  }}
                </span>
              </template>
            </div>
          </template>
        </DataTableShell>
      </div>

      <div class="pointer-events-none fixed inset-0 z-40">
        <Transition
          enter-active-class="transition-opacity duration-300 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition-opacity duration-250 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="addressDrawerOpen"
            class="pointer-events-auto absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]"
            @click="closeAddressDrawer"
          />
        </Transition>
        <Transition
          enter-active-class="transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          enter-from-class="translate-x-full"
          enter-to-class="translate-x-0"
          leave-active-class="transform-gpu transition-transform duration-320 ease-in"
          leave-from-class="translate-x-0"
          leave-to-class="translate-x-full"
        >
          <aside
            v-if="addressDrawerOpen"
            class="pointer-events-auto absolute right-0 top-0 h-full w-full max-w-[640px] border-l border-border/80 bg-surface p-5 shadow-soft"
          >
            <div class="flex items-center justify-between">
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('monitorConfig.addressConfig') }}</p>
              <AppButton variant="secondary" size="sm" @click="closeAddressDrawer">{{ t('common.cancel') }}</AppButton>
            </div>
            <div class="mt-5 grid gap-3">
              <AppInput v-model="addressForm.chain" type="text" :placeholder="t('monitorConfig.addressChain')" />
              <AppInput v-model="addressForm.tag" type="text" :placeholder="t('monitorConfig.addressTag')" />
              <AppInput v-model="addressForm.address" type="text" :placeholder="t('monitorConfig.addressValue')" />
              <AppSelect
                :model-value="addressForm.enabled ? 'true' : 'false'"
                :options="enabledOptions"
                @update:model-value="onAddressEnabledModelChange"
              />
            </div>
            <div class="mt-5 flex gap-2">
              <AppButton :disabled="creatingAddress" @click="submitAddressDrawer">
                {{ creatingAddress ? t('monitorConfig.addressCreating') : t('common.create') }}
              </AppButton>
              <AppButton variant="secondary" :disabled="creatingAddress" @click="closeAddressDrawer">
                {{ t('common.cancel') }}
              </AppButton>
            </div>
            <p class="mt-3 text-xs text-muted">
              {{ t('monitorConfig.addressLatest', { value: latestCreatedAddress?.id ?? '--' }) }}
            </p>
          </aside>
        </Transition>
      </div>
    </template>

    <template v-else-if="activeTab === 'token'">
      <AppCard>
        <div class="space-y-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('monitorConfig.tokenConfig') }}</p>
          <FilterBar>
            <template #filters>
              <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <AppInput v-model="tokenFilters.q" type="text" :placeholder="t('monitorConfig.keyword')" />
                <AppInput v-model="tokenFilters.chain" type="text" :placeholder="t('monitorConfig.tokenChain')" />
                <AppSelect v-model="tokenFilters.enabled" :options="enabledFilterOptions" />
                <AppInput v-model="tokenFilters.limit" type="number" min="1" :placeholder="t('monitorConfig.limit')" />
              </div>
            </template>
            <template #actions>
              <AppButton :disabled="loadingTokens" @click="fetchTokens">
                {{ t('common.search') }}
              </AppButton>
              <AppButton variant="secondary" class="border-primary/45 bg-primary/12 text-primary hover:bg-primary/16" @click="openTokenCreateDrawer">
                {{ t('common.create') }}
              </AppButton>
            </template>
          </FilterBar>
          <p v-if="tokenErrorMessage" class="text-sm text-rose-500">{{ tokenErrorMessage }}</p>
          <p v-if="tokenSuccessMessage" class="text-sm text-emerald-500">{{ tokenSuccessMessage }}</p>
        </div>
      </AppCard>

      <div class="overflow-x-auto">
        <DataTableShell
          :columns-class="monitorConfigTokenTableLayout.columnsClass"
          :headers="tokenTableHeaders"
        >
          <AppLoadingState v-if="loadingTokens" :label="t('common.loading')" />
          <AppEmptyState v-else-if="tokens.length === 0" :title="t('monitorConfig.tokenEmpty')" />
          <template v-else>
            <div
              v-for="item in tokens"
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
                          : getEnabledText(item.enabled)
                  }}
                </span>
              </template>
            </div>
          </template>
        </DataTableShell>
      </div>

      <div class="pointer-events-none fixed inset-0 z-40">
        <Transition
          enter-active-class="transition-opacity duration-300 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition-opacity duration-250 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="tokenDrawerOpen"
            class="pointer-events-auto absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]"
            @click="closeTokenDrawer"
          />
        </Transition>
        <Transition
          enter-active-class="transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          enter-from-class="translate-x-full"
          enter-to-class="translate-x-0"
          leave-active-class="transform-gpu transition-transform duration-320 ease-in"
          leave-from-class="translate-x-0"
          leave-to-class="translate-x-full"
        >
          <aside
            v-if="tokenDrawerOpen"
            class="pointer-events-auto absolute right-0 top-0 h-full w-full max-w-[640px] border-l border-border/80 bg-surface p-5 shadow-soft"
          >
            <div class="flex items-center justify-between">
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('monitorConfig.tokenConfig') }}</p>
              <AppButton variant="secondary" size="sm" @click="closeTokenDrawer">{{ t('common.cancel') }}</AppButton>
            </div>
            <div class="mt-5 grid gap-3">
              <AppInput v-model="tokenForm.chain" type="text" :placeholder="t('monitorConfig.tokenChain')" />
              <AppInput v-model="tokenForm.symbol" type="text" :placeholder="t('monitorConfig.tokenSymbol')" />
              <AppInput v-model="tokenForm.tokenContract" type="text" :placeholder="t('monitorConfig.tokenContract')" />
              <AppSelect
                :model-value="tokenForm.enabled ? 'true' : 'false'"
                :options="enabledOptions"
                @update:model-value="onTokenEnabledModelChange"
              />
            </div>
            <div class="mt-5 flex gap-2">
              <AppButton :disabled="creatingToken" @click="submitTokenDrawer">
                {{ creatingToken ? t('monitorConfig.tokenCreating') : t('common.create') }}
              </AppButton>
              <AppButton variant="secondary" :disabled="creatingToken" @click="closeTokenDrawer">
                {{ t('common.cancel') }}
              </AppButton>
            </div>
            <p class="mt-3 text-xs text-muted">
              {{ t('monitorConfig.tokenLatest', { value: latestCreatedToken?.id ?? '--' }) }}
            </p>
          </aside>
        </Transition>
      </div>
    </template>

    <template v-else-if="activeTab === 'price'">
      <AppCard>
        <div class="space-y-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('monitorConfig.pricePullTargetConfig') }}</p>
          <FilterBar>
            <template #filters>
              <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <AppInput v-model="pricePullTargetFilters.q" type="text" :placeholder="t('monitorConfig.keyword')" />
                <AppInput v-model="pricePullTargetFilters.chain" type="text" :placeholder="t('monitorConfig.pricePullTargetProviderConfigId')" />
                <AppSelect v-model="pricePullTargetFilters.enabled" :options="enabledFilterOptions" />
                <AppInput v-model="pricePullTargetFilters.limit" type="number" min="1" :placeholder="t('monitorConfig.limit')" />
              </div>
            </template>
            <template #actions>
              <AppButton :disabled="loadingPricePullTargets" @click="fetchPricePullTargets">
                {{ t('common.search') }}
              </AppButton>
              <AppButton
                variant="secondary"
                class="border-primary/45 bg-primary/12 text-primary hover:bg-primary/16"
                @click="openPriceCreateDrawer"
              >
                {{ t('common.create') }}
              </AppButton>
            </template>
          </FilterBar>
          <p v-if="pricePullTargetErrorMessage" class="text-sm text-rose-500">{{ pricePullTargetErrorMessage }}</p>
          <p v-if="pricePullTargetSuccessMessage" class="text-sm text-emerald-500">{{ pricePullTargetSuccessMessage }}</p>
        </div>
      </AppCard>

      <div class="overflow-x-auto">
        <DataTableShell
          :columns-class="monitorConfigPricePullTargetTableLayout.columnsClass"
          :headers="pricePullTargetTableHeaders"
        >
          <AppLoadingState v-if="loadingPricePullTargets" :label="t('common.loading')" />
          <AppEmptyState v-else-if="pricePullTargets.length === 0" :title="t('monitorConfig.pricePullTargetEmpty')" />
          <template v-else>
            <div
              v-for="item in pricePullTargets"
              :key="item.id"
              :class="monitorConfigPricePullTargetTableLayout.rowClass"
            >
              <template v-for="column in monitorConfigPricePullTargetColumns" :key="`${item.id}-${column.key}`">
                <div v-if="column.key === 'actions'" class="flex items-center gap-2">
                  <AppButton
                    size="sm"
                    variant="secondary"
                    :disabled="pricePullTargetActionKey === String(item.id)"
                    @click="openPriceEditDrawer(item)"
                  >
                    {{ t('common.edit') }}
                  </AppButton>
                  <AppButton
                    size="sm"
                    variant="danger"
                    :disabled="pricePullTargetActionKey === String(item.id)"
                    @click="removePricePullTarget(item)"
                  >
                    {{ t('common.delete') }}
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
                                : getEnabledText(item.enabled)
                  }}
                </span>
              </template>
            </div>
          </template>
        </DataTableShell>
      </div>

      <div class="pointer-events-none fixed inset-0 z-40">
        <Transition
          enter-active-class="transition-opacity duration-300 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition-opacity duration-250 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="priceDrawerOpen"
            class="pointer-events-auto absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]"
            @click="closePriceDrawer"
          />
        </Transition>
        <Transition
          enter-active-class="transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          enter-from-class="translate-x-full"
          enter-to-class="translate-x-0"
          leave-active-class="transform-gpu transition-transform duration-320 ease-in"
          leave-from-class="translate-x-0"
          leave-to-class="translate-x-full"
        >
          <aside
            v-if="priceDrawerOpen"
            class="pointer-events-auto absolute right-0 top-0 h-full w-full max-w-[720px] border-l border-border/80 bg-surface p-5 shadow-soft will-change-transform"
          >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                {{ editingPricePullTargetId !== null ? t('monitorConfig.pricePullTargetUpdate') : t('monitorConfig.pricePullTargetCreate') }}
              </p>
              <p v-if="editingPricePullTargetId !== null" class="mt-1 text-xs text-primary/90">
                {{ t('monitorConfig.pricePullTargetEditing', { id: editingPricePullTargetId }) }}
              </p>
            </div>
            <AppButton variant="secondary" size="sm" @click="closePriceDrawer">{{ t('common.cancel') }}</AppButton>
          </div>

          <div class="mt-5 grid gap-3 md:grid-cols-2">
            <AppInput v-model="pricePullTargetForm.assetId" type="number" min="1" :placeholder="t('monitorConfig.pricePullTargetAssetId')" />
            <AppInput
              v-model="pricePullTargetForm.providerConfigId"
              type="number"
              min="1"
              :placeholder="t('monitorConfig.pricePullTargetProviderConfigId')"
            />
            <AppInput v-model="pricePullTargetForm.instType" type="text" :placeholder="t('monitorConfig.pricePullTargetInstType')" />
            <AppInput v-model="pricePullTargetForm.instId" type="text" :placeholder="t('monitorConfig.pricePullTargetInstId')" />
            <AppInput v-model="pricePullTargetForm.quoteSymbol" type="text" :placeholder="t('monitorConfig.pricePullTargetQuoteSymbol')" />
            <AppInput
              v-model="pricePullTargetForm.pollIntervalMs"
              type="number"
              min="1"
              :placeholder="t('monitorConfig.pricePullTargetPollIntervalMs')"
            />
            <AppInput v-model="pricePullTargetForm.priority" type="number" min="0" :placeholder="t('monitorConfig.pricePullTargetPriority')" />
            <AppSelect
              :model-value="pricePullTargetForm.enabled ? 'true' : 'false'"
              :options="enabledOptions"
              @update:model-value="onPricePullTargetEnabledModelChange"
            />
          </div>

          <div class="mt-5 flex gap-2">
            <AppButton :disabled="creatingPricePullTarget" @click="submitPriceDrawer">
              {{
                creatingPricePullTarget
                  ? editingPricePullTargetId !== null
                    ? t('monitorConfig.pricePullTargetUpdating')
                    : t('monitorConfig.pricePullTargetCreating')
                  : editingPricePullTargetId !== null
                    ? t('monitorConfig.pricePullTargetUpdate')
                    : t('monitorConfig.pricePullTargetCreate')
              }}
            </AppButton>
            <AppButton variant="secondary" :disabled="creatingPricePullTarget" @click="closePriceDrawer">
              {{ t('common.cancel') }}
            </AppButton>
          </div>
          </aside>
        </Transition>
      </div>
    </template>

    <template v-else>
      <AppCard>
        <div class="space-y-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('monitorConfig.chainConfig') }}</p>
          <p class="text-sm text-muted">{{ t('monitorConfig.chainConfigHint') }}</p>
          <FilterBar>
            <template #filters>
              <div class="grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px]">
                <AppInput
                  v-model="chainFilterDraft.keyword"
                  type="text"
                  :placeholder="`${t('monitorConfig.keyword')} (${t('monitorConfig.chainName')} / ${t('monitorConfig.chainNetwork')} / RPC)`"
                />
                <AppSelect v-model="chainFilterDraft.enabled" :options="enabledFilterOptions" />
              </div>
            </template>
            <template #actions>
              <AppButton @click="applyChainFilter">
                {{ t('common.search') }}
              </AppButton>
              <AppButton variant="secondary" @click="resetChainFilter">
                {{ t('common.reset') }}
              </AppButton>
            </template>
          </FilterBar>
          <div class="flex flex-wrap gap-4">
            <AppButton :disabled="loadingChains" @click="fetchChains">
              {{ t('monitorConfig.chainListRefresh') }}
            </AppButton>
            <AppButton variant="secondary" class="border-primary/45 bg-primary/12 text-primary hover:bg-primary/16" @click="openChainCreateDrawer">
              {{ t('common.create') }}
            </AppButton>
          </div>
          <p v-if="chainErrorMessage" class="text-sm text-rose-500">{{ chainErrorMessage }}</p>
          <p v-if="chainSuccessMessage" class="text-sm text-emerald-500">{{ chainSuccessMessage }}</p>
          <p class="text-xs text-muted">
            {{ t('monitorConfig.chainLatest', { value: latestCreatedChain?.id ?? '--' }) }}
          </p>
        </div>
      </AppCard>

      <div class="overflow-x-auto">
        <DataTableShell
          :columns-class="monitorConfigChainTableLayout.columnsClass"
          :headers="chainTableHeaders"
        >
          <AppLoadingState v-if="loadingChains" :label="t('common.loading')" />
          <AppEmptyState v-else-if="filteredChains.length === 0" :title="t('monitorConfig.chainEmpty')" />
          <template v-else>
            <div
              v-for="item in filteredChains"
              :key="item.id"
              :class="monitorConfigChainTableLayout.rowClass"
            >
              <template v-for="column in monitorConfigChainColumns" :key="`${item.id}-${column.key}`">
                <div v-if="column.key === 'actions'" class="flex gap-2">
                  <AppButton
                    size="sm"
                    variant="secondary"
                    :disabled="chainActionKey === `${item.chain}::${item.network}`"
                    @click="toggleChainEnabled(item)"
                  >
                    {{ item.enabled ? t('common.disabled') : t('common.enabled') }}
                  </AppButton>
                  <AppButton
                    size="sm"
                    variant="danger"
                    :disabled="chainActionKey === `${item.chain}::${item.network}`"
                    @click="removeChain(item)"
                  >
                    {{ t('common.delete') }}
                  </AppButton>
                </div>
                <span
                  v-else
                  class="min-w-0 text-muted"
                  :class="[
                    column.key === 'chain' ? 'text-text' : '',
                    column.key === 'rpcUrl' ? 'truncate' : '',
                    column.alignClass,
                  ]"
                  :title="column.key === 'rpcUrl' ? item.rpcUrl : undefined"
                >
                  {{
                    column.key === 'chain'
                      ? item.chain
                      : column.key === 'network'
                        ? item.network
                        : column.key === 'rpcUrl'
                          ? item.rpcUrl
                          : column.key === 'confirmRequired'
                            ? item.confirmRequired
                            : getEnabledText(item.enabled)
                  }}
                </span>
              </template>
            </div>
          </template>
        </DataTableShell>
      </div>

      <div class="pointer-events-none fixed inset-0 z-40">
        <Transition
          enter-active-class="transition-opacity duration-300 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition-opacity duration-250 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="chainDrawerOpen"
            class="pointer-events-auto absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]"
            @click="closeChainDrawer"
          />
        </Transition>
        <Transition
          enter-active-class="transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          enter-from-class="translate-x-full"
          enter-to-class="translate-x-0"
          leave-active-class="transform-gpu transition-transform duration-320 ease-in"
          leave-from-class="translate-x-0"
          leave-to-class="translate-x-full"
        >
          <aside
            v-if="chainDrawerOpen"
            class="pointer-events-auto absolute right-0 top-0 h-full w-full max-w-[680px] border-l border-border/80 bg-surface p-5 shadow-soft"
          >
            <div class="flex items-center justify-between">
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('monitorConfig.chainConfig') }}</p>
              <AppButton variant="secondary" size="sm" @click="closeChainDrawer">{{ t('common.cancel') }}</AppButton>
            </div>
            <div class="mt-5 grid gap-3">
              <AppInput v-model="chainForm.chain" type="text" :placeholder="t('monitorConfig.chainName')" />
              <AppInput v-model="chainForm.network" type="text" :placeholder="t('monitorConfig.chainNetwork')" />
              <AppInput v-model="chainForm.rpcUrl" type="text" :placeholder="t('monitorConfig.chainRpcUrl')" />
              <AppInput v-model="chainForm.confirmRequired" type="number" min="0" :placeholder="t('monitorConfig.chainConfirmRequired')" />
              <AppSelect
                :model-value="chainForm.enabled ? 'true' : 'false'"
                :options="enabledOptions"
                @update:model-value="onChainEnabledModelChange"
              />
            </div>
            <div class="mt-5 flex gap-2">
              <AppButton :disabled="creatingChain" @click="submitChainDrawer">
                {{ creatingChain ? t('monitorConfig.chainCreating') : t('common.create') }}
              </AppButton>
              <AppButton variant="secondary" :disabled="creatingChain" @click="closeChainDrawer">
                {{ t('common.cancel') }}
              </AppButton>
            </div>
          </aside>
        </Transition>
      </div>
    </template>
  </section>
</template>
