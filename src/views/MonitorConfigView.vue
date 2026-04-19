<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AppButton,
  AppCard,
  AppEmptyState,
  FilterBar,
  AppInput,
  AppLoadingState,
  SchemaDrawerForm,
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
import {
  addressDrawerSchemaConfig,
  chainDrawerSchemaConfig,
  pricePullTargetDrawerSchemaConfig,
  tokenDrawerSchemaConfig,
} from '../config/monitorConfigDrawerSchemas'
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
const addressDrawerSchema = computed(() =>
  addressDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const tokenDrawerSchema = computed(() =>
  tokenDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const pricePullTargetDrawerSchema = computed(() =>
  pricePullTargetDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const chainDrawerSchema = computed(() =>
  chainDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)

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

function onAddressFieldChange(payload: { key: string; value: string | boolean }) {
  ;(addressForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onTokenFieldChange(payload: { key: string; value: string | boolean }) {
  ;(tokenForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onPricePullTargetFieldChange(payload: { key: string; value: string | boolean }) {
  ;(pricePullTargetForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onChainFieldChange(payload: { key: string; value: string | boolean }) {
  ;(chainForm.value as Record<string, unknown>)[payload.key] = payload.value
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

      <SchemaDrawerForm
        :open="addressDrawerOpen"
        :title="t('monitorConfig.addressConfig')"
        :fields="addressDrawerSchema"
        :form-value="addressForm as unknown as Record<string, unknown>"
        :enabled-options="enabledOptions"
        :submitting="creatingAddress"
        :submit-label="creatingAddress ? t('monitorConfig.addressCreating') : t('common.create')"
        :cancel-label="t('common.cancel')"
        :helper-text="t('monitorConfig.addressLatest', { value: latestCreatedAddress?.id ?? '--' })"
        @close="closeAddressDrawer"
        @submit="submitAddressDrawer"
        @field-change="onAddressFieldChange"
      />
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

      <SchemaDrawerForm
        :open="tokenDrawerOpen"
        :title="t('monitorConfig.tokenConfig')"
        :fields="tokenDrawerSchema"
        :form-value="tokenForm as unknown as Record<string, unknown>"
        :enabled-options="enabledOptions"
        :submitting="creatingToken"
        :submit-label="creatingToken ? t('monitorConfig.tokenCreating') : t('common.create')"
        :cancel-label="t('common.cancel')"
        :helper-text="t('monitorConfig.tokenLatest', { value: latestCreatedToken?.id ?? '--' })"
        @close="closeTokenDrawer"
        @submit="submitTokenDrawer"
        @field-change="onTokenFieldChange"
      />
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

      <SchemaDrawerForm
        :open="priceDrawerOpen"
        :title="editingPricePullTargetId !== null ? t('monitorConfig.pricePullTargetUpdate') : t('monitorConfig.pricePullTargetCreate')"
        :subtitle="
          editingPricePullTargetId !== null
            ? t('monitorConfig.pricePullTargetEditing', { id: editingPricePullTargetId })
            : ''
        "
        :fields="pricePullTargetDrawerSchema"
        :form-value="pricePullTargetForm as unknown as Record<string, unknown>"
        :enabled-options="enabledOptions"
        :submitting="creatingPricePullTarget"
        :submit-label="
          creatingPricePullTarget
            ? editingPricePullTargetId !== null
              ? t('monitorConfig.pricePullTargetUpdating')
              : t('monitorConfig.pricePullTargetCreating')
            : editingPricePullTargetId !== null
              ? t('monitorConfig.pricePullTargetUpdate')
              : t('monitorConfig.pricePullTargetCreate')
        "
        :cancel-label="t('common.cancel')"
        max-width-class="max-w-[720px]"
        @close="closePriceDrawer"
        @submit="submitPriceDrawer"
        @field-change="onPricePullTargetFieldChange"
      />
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

      <SchemaDrawerForm
        :open="chainDrawerOpen"
        :title="t('monitorConfig.chainConfig')"
        :fields="chainDrawerSchema"
        :form-value="chainForm as unknown as Record<string, unknown>"
        :enabled-options="enabledOptions"
        :submitting="creatingChain"
        :submit-label="creatingChain ? t('monitorConfig.chainCreating') : t('common.create')"
        :cancel-label="t('common.cancel')"
        max-width-class="max-w-[680px]"
        @close="closeChainDrawer"
        @submit="submitChainDrawer"
        @field-change="onChainFieldChange"
      />
    </template>
  </section>
</template>
