<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useRouter } from 'vue-router'
import { AppAlert, AppButton, AppCard } from '../components/ui'
import { useAuthStore } from '../stores/auth'
import {
  addressDrawerSchemaConfig,
  addressScopeDrawerSchemaConfig,
  chainDrawerSchemaConfig,
  priceProviderDrawerSchemaConfig,
  pricePullTargetDrawerSchemaConfig,
  scopeTokenDrawerSchemaConfig,
  tokenDrawerSchemaConfig,
} from '../config/monitorConfigDrawerSchemas'
import AddressTabPanel from '../components/monitor-config/AddressTabPanel.vue'
import TokenTabPanel from '../components/monitor-config/TokenTabPanel.vue'
import PriceTabPanel from '../components/monitor-config/PriceTabPanel.vue'
import PriceProviderTabPanel from '../components/monitor-config/PriceProviderTabPanel.vue'
import ChainTabPanel from '../components/monitor-config/ChainTabPanel.vue'
import { useMonitorConfigPage } from '../composables/useMonitorConfigPage'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const canWriteMonitorConfig = computed(() => authStore.hasAnyPermission(['monitor:write']))
const searchFeedback = computed(() => {
  const q = typeof route.query.q === 'string' ? route.query.q.trim() : ''
  return q
})

const {
  t,
  loadingAddresses,
  loadingAddressHoldings,
  loadingAddressScopes,
  loadingScopeTokens,
  loadingTokens,
  loadingChains,
  loadingPricePullTargets,
  loadingPriceProviderConfigs,
  chainActionKey,
  pricePullTargetActionKey,
  priceProviderConfigActionKey,
  creatingAddress,
  creatingAddressScope,
  creatingScopeToken,
  creatingToken,
  creatingChain,
  creatingPricePullTarget,
  creatingPriceProviderConfig,
  addressErrorMessage,
  addressHoldingErrorMessage,
  addressScopeErrorMessage,
  scopeTokenErrorMessage,
  tokenErrorMessage,
  chainErrorMessage,
  pricePullTargetErrorMessage,
  priceProviderConfigErrorMessage,
  addresses,
  addressScopes,
  scopeTokens,
  tokens,
  pricePullTargets,
  priceProviderConfigs,
  latestCreatedAddress,
  latestCreatedAddressScope,
  latestCreatedScopeToken,
  latestCreatedToken,
  latestCreatedChain,
  editingAddressId,
  editingAddressScopeId,
  editingScopeTokenId,
  editingPricePullTargetId,
  editingPriceProviderConfigId,
  addressForm,
  addressScopeForm,
  scopeTokenForm,
  tokenForm,
  chainForm,
  pricePullTargetForm,
  priceProviderConfigForm,
  addressFilters,
  tokenFilters,
  pricePullTargetFilters,
  priceProviderFilters,
  chainFilterDraft,
  filteredChains,
  addressOptions,
  addressScopeOptions,
  enabledOptions,
  enabledFilterOptions,
  cancelRequestsForTabSwitch,
  fetchAddresses,
  fetchAddressHoldings,
  formatAddressHoldingBalance,
  formatAddressHoldingUpdatedAt,
  formatTokenHoldingBalance,
  formatTokenHoldingUpdatedAt,
  fetchAddressScopes,
  fetchScopeTokens,
  fetchTokens,
  fetchPricePullTargets,
  fetchPriceProviderConfigs,
  applyChainFilter,
  resetChainFilter,
  submitAddress,
  submitAddressScope,
  submitScopeToken,
  submitToken,
  fetchChains,
  submitChain,
  submitPricePullTarget,
  submitPriceProviderConfig,
  openAddressCreateDrawer,
  openAddressScopeCreateDrawer,
  openAddressScopeCreateDrawerForAddress,
  openScopeTokenCreateDrawer,
  openScopeTokenCreateDrawerForScope,
  closeAddressDrawer,
  closeAddressScopeDrawer,
  closeScopeTokenDrawer,
  startEditPricePullTarget,
  cancelEditPricePullTarget,
  startEditPriceProviderConfig,
  cancelEditPriceProviderConfig,
  toggleChainEnabled,
  removeChain,
  removePricePullTarget,
  togglePriceProviderConfigEnabled,
  removePriceProviderConfig,
  openAddressEditDrawer,
  openAddressScopeEditDrawer,
  openScopeTokenEditDrawer,
  removeMonitorAddress,
  removeAddressScope,
  removeScopeToken,
  addressDrawerOpen,
  addressScopeDrawerOpen,
  scopeTokenDrawerOpen,
} = useMonitorConfigPage()

type MonitorConfigTabKey = 'address' | 'token' | 'price' | 'provider' | 'chain'

const activeTab = ref<MonitorConfigTabKey>('address')
const tabItems = computed(() => [
  { key: 'address' as const, label: t('monitorConfig.addressConfig') },
  { key: 'token' as const, label: t('monitorConfig.tokenConfig') },
  { key: 'price' as const, label: t('monitorConfig.pricePullTargetConfig') },
  { key: 'provider' as const, label: t('monitorConfig.priceProviderConfig') },
  { key: 'chain' as const, label: t('monitorConfig.chainConfig') },
])
const addressDrawerSchema = computed(() =>
  addressDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const addressScopeDrawerSchema = computed(() =>
  addressScopeDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const scopeTokenDrawerSchema = computed(() =>
  scopeTokenDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const tokenDrawerSchema = computed(() =>
  tokenDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const pricePullTargetDrawerSchema = computed(() =>
  pricePullTargetDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const priceProviderDrawerSchema = computed(() =>
  priceProviderDrawerSchemaConfig.map((field) => ({ ...field, placeholder: t(field.placeholderKey) })),
)
const chainDrawerSchema = computed(() =>
  chainDrawerSchemaConfig.map((field) => {
    if (field.key === 'balanceProtocol') {
      return {
        ...field,
        type: 'text',
        options: [
          { label: 'HTTP', value: 'HTTP' },
          { label: 'WS', value: 'WS' },
        ],
        placeholder: t(field.placeholderKey),
      }
    }
    return { ...field, placeholder: t(field.placeholderKey) }
  }),
)

function setActiveTab(key: MonitorConfigTabKey) {
  cancelRequestsForTabSwitch(key)
  activeTab.value = key
}

function getTabButtonClass(key: MonitorConfigTabKey) {
  return activeTab.value === key
    ? 'bg-primary text-white shadow-md'
    : 'text-muted hover:text-text'
}

const priceDrawerOpen = ref(false)
const tokenDrawerOpen = ref(false)
const chainDrawerOpen = ref(false)
const priceProviderDrawerOpen = ref(false)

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

function openPriceProviderCreateDrawer() {
  cancelEditPriceProviderConfig()
  priceProviderDrawerOpen.value = true
}

function openPriceProviderEditDrawer(item: (typeof priceProviderConfigs.value)[number]) {
  startEditPriceProviderConfig(item)
  priceProviderDrawerOpen.value = true
}

function closePriceProviderDrawer() {
  cancelEditPriceProviderConfig()
  priceProviderDrawerOpen.value = false
}

async function submitPriceProviderDrawer() {
  await submitPriceProviderConfig()
  if (!priceProviderConfigErrorMessage.value) {
    priceProviderDrawerOpen.value = false
  }
}

async function submitAddressDrawer() {
  await submitAddress()
  if (!addressErrorMessage.value) {
    closeAddressDrawer()
  }
}

async function submitAddressScopeDrawer() {
  await submitAddressScope()
  if (!addressScopeErrorMessage.value) {
    closeAddressScopeDrawer()
  }
}

async function submitScopeTokenDrawer() {
  await submitScopeToken()
  if (!scopeTokenErrorMessage.value) {
    closeScopeTokenDrawer()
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

function getEnabledText(enabled: boolean) {
  return enabled ? t('common.enabled') : t('common.disabled')
}

onMounted(() => {
  const keywordRaw = route.query.q
  const tabRaw = route.query.tab

  if (typeof tabRaw === 'string') {
    if (tabRaw === 'address' || tabRaw === 'token' || tabRaw === 'price' || tabRaw === 'provider' || tabRaw === 'chain') {
      setActiveTab(tabRaw)
    }
  }

  if (typeof keywordRaw === 'string' && keywordRaw.trim()) {
    const keyword = keywordRaw.trim()
    addressFilters.value.q = keyword
    tokenFilters.value.q = keyword
    pricePullTargetFilters.value.q = keyword
    priceProviderFilters.value.q = keyword
    void fetchAddresses()
    void fetchTokens()
    void fetchPricePullTargets()
    void fetchPriceProviderConfigs()
  }
})

function clearSearchFeedback() {
  addressFilters.value.q = ''
  tokenFilters.value.q = ''
  pricePullTargetFilters.value.q = ''
  priceProviderFilters.value.q = ''
  void fetchAddresses()
  void fetchTokens()
  void fetchPricePullTargets()
  void fetchPriceProviderConfigs()
  void router.replace({
    query: {
      ...route.query,
      q: undefined,
    },
  })
}

function onAddressFieldChange(payload: { key: string; value: string | boolean }) {
  ;(addressForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onAddressScopeFieldChange(payload: { key: string; value: string | boolean }) {
  ;(addressScopeForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onScopeTokenFieldChange(payload: { key: string; value: string | boolean }) {
  ;(scopeTokenForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onTokenFieldChange(payload: { key: string; value: string | boolean }) {
  ;(tokenForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onPricePullTargetFieldChange(payload: { key: string; value: string | boolean }) {
  ;(pricePullTargetForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onPriceProviderConfigFieldChange(payload: { key: string; value: string | boolean }) {
  ;(priceProviderConfigForm.value as Record<string, unknown>)[payload.key] = payload.value
}

function onChainFieldChange(payload: { key: string; value: string | boolean }) {
  ;(chainForm.value as Record<string, unknown>)[payload.key] = payload.value
}

const addressPanelModel = computed(() => ({
  t,
  addressFilters: addressFilters.value,
  enabledFilterOptions: enabledFilterOptions.value,
  loadingAddresses: loadingAddresses.value,
  loadingAddressHoldings: loadingAddressHoldings.value,
  fetchAddresses,
  fetchAddressHoldings,
  openAddressCreateDrawer,
  addressErrorMessage: addressErrorMessage.value,
  addressHoldingErrorMessage: addressHoldingErrorMessage.value,
  addresses: addresses.value,
  addressScopes: addressScopes.value,
  scopeTokens: scopeTokens.value,
  loadingAddressScopes: loadingAddressScopes.value,
  loadingScopeTokens: loadingScopeTokens.value,
  addressScopeErrorMessage: addressScopeErrorMessage.value,
  scopeTokenErrorMessage: scopeTokenErrorMessage.value,
  formatAddressHoldingBalance,
  formatAddressHoldingUpdatedAt,
  formatTokenHoldingBalance,
  formatTokenHoldingUpdatedAt,
  fetchAddressScopes,
  fetchScopeTokens,
  openAddressScopeCreateDrawer,
  openAddressScopeCreateDrawerForAddress,
  openScopeTokenCreateDrawer,
  openScopeTokenCreateDrawerForScope,
  getEnabledText,
  addressDrawerOpen: addressDrawerOpen.value,
  closeAddressDrawer,
  addressDrawerSchema: addressDrawerSchema.value,
  addressForm: addressForm.value,
  addressScopeForm: addressScopeForm.value,
  scopeTokenForm: scopeTokenForm.value,
  addressOptions: addressOptions.value,
  addressScopeOptions: addressScopeOptions.value,
  enabledOptions: enabledOptions.value,
  creatingAddress: creatingAddress.value,
  creatingAddressScope: creatingAddressScope.value,
  creatingScopeToken: creatingScopeToken.value,
  submitAddressDrawer,
  submitAddressScopeDrawer,
  submitScopeTokenDrawer,
  latestCreatedAddress: latestCreatedAddress.value,
  latestCreatedAddressScope: latestCreatedAddressScope.value,
  latestCreatedScopeToken: latestCreatedScopeToken.value,
  editingAddressId: editingAddressId.value,
  editingAddressScopeId: editingAddressScopeId.value,
  editingScopeTokenId: editingScopeTokenId.value,
  addressScopeDrawerOpen: addressScopeDrawerOpen.value,
  scopeTokenDrawerOpen: scopeTokenDrawerOpen.value,
  closeAddressScopeDrawer,
  closeScopeTokenDrawer,
  addressScopeDrawerSchema: addressScopeDrawerSchema.value,
  scopeTokenDrawerSchema: scopeTokenDrawerSchema.value,
  onAddressFieldChange,
  onAddressScopeFieldChange,
  onScopeTokenFieldChange,
  openAddressEditDrawer,
  openAddressScopeEditDrawer,
  openScopeTokenEditDrawer,
  removeMonitorAddress,
  removeAddressScope,
  removeScopeToken,
  canWriteMonitorConfig: canWriteMonitorConfig.value,
}))

const tokenPanelModel = computed(() => ({
  t,
  tokenFilters: tokenFilters.value,
  enabledFilterOptions: enabledFilterOptions.value,
  loadingTokens: loadingTokens.value,
  fetchTokens,
  openTokenCreateDrawer,
  tokenErrorMessage: tokenErrorMessage.value,
  tokens: tokens.value,
  getEnabledText,
  tokenDrawerOpen: tokenDrawerOpen.value,
  closeTokenDrawer,
  tokenDrawerSchema: tokenDrawerSchema.value,
  tokenForm: tokenForm.value,
  enabledOptions: enabledOptions.value,
  creatingToken: creatingToken.value,
  submitTokenDrawer,
  latestCreatedToken: latestCreatedToken.value,
  onTokenFieldChange,
  canWriteMonitorConfig: canWriteMonitorConfig.value,
}))

const pricePanelModel = computed(() => ({
  t,
  pricePullTargetFilters: pricePullTargetFilters.value,
  enabledFilterOptions: enabledFilterOptions.value,
  loadingPricePullTargets: loadingPricePullTargets.value,
  fetchPricePullTargets,
  openPriceCreateDrawer,
  openPriceEditDrawer,
  pricePullTargetErrorMessage: pricePullTargetErrorMessage.value,
  pricePullTargets: pricePullTargets.value,
  getEnabledText,
  pricePullTargetActionKey: pricePullTargetActionKey.value,
  removePricePullTarget,
  priceDrawerOpen: priceDrawerOpen.value,
  closePriceDrawer,
  editingPricePullTargetId: editingPricePullTargetId.value,
  pricePullTargetDrawerSchema: pricePullTargetDrawerSchema.value,
  pricePullTargetForm: pricePullTargetForm.value,
  enabledOptions: enabledOptions.value,
  creatingPricePullTarget: creatingPricePullTarget.value,
  submitPriceDrawer,
  onPricePullTargetFieldChange,
  canWriteMonitorConfig: canWriteMonitorConfig.value,
}))

const chainPanelModel = computed(() => ({
  t,
  chainFilterDraft: chainFilterDraft.value,
  enabledFilterOptions: enabledFilterOptions.value,
  applyChainFilter,
  resetChainFilter,
  loadingChains: loadingChains.value,
  fetchChains,
  openChainCreateDrawer,
  chainErrorMessage: chainErrorMessage.value,
  latestCreatedChain: latestCreatedChain.value,
  filteredChains: filteredChains.value,
  getEnabledText,
  chainActionKey: chainActionKey.value,
  toggleChainEnabled,
  removeChain,
  chainDrawerOpen: chainDrawerOpen.value,
  closeChainDrawer,
  chainDrawerSchema: chainDrawerSchema.value,
  chainForm: chainForm.value,
  enabledOptions: enabledOptions.value,
  creatingChain: creatingChain.value,
  submitChainDrawer,
  onChainFieldChange,
  canWriteMonitorConfig: canWriteMonitorConfig.value,
}))

const providerPanelModel = computed(() => ({
  t,
  priceProviderFilters: priceProviderFilters.value,
  enabledFilterOptions: enabledFilterOptions.value,
  loadingPriceProviderConfigs: loadingPriceProviderConfigs.value,
  fetchPriceProviderConfigs,
  openPriceProviderCreateDrawer,
  openPriceProviderEditDrawer,
  priceProviderConfigErrorMessage: priceProviderConfigErrorMessage.value,
  priceProviderConfigs: priceProviderConfigs.value,
  getEnabledText,
  priceProviderConfigActionKey: priceProviderConfigActionKey.value,
  togglePriceProviderConfigEnabled,
  removePriceProviderConfig,
  priceProviderDrawerOpen: priceProviderDrawerOpen.value,
  closePriceProviderDrawer,
  editingPriceProviderConfigId: editingPriceProviderConfigId.value,
  priceProviderDrawerSchema: priceProviderDrawerSchema.value,
  priceProviderConfigForm: priceProviderConfigForm.value,
  enabledOptions: enabledOptions.value,
  creatingPriceProviderConfig: creatingPriceProviderConfig.value,
  submitPriceProviderDrawer,
  onPriceProviderConfigFieldChange,
  canWriteMonitorConfig: canWriteMonitorConfig.value,
}))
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
    <AppAlert v-if="searchFeedback" variant="info">
      <div class="flex items-center justify-between gap-3">
        <span>{{ t('common.searchApplied', { value: `q=${searchFeedback}` }) }}</span>
        <AppButton size="sm" variant="secondary" @click="clearSearchFeedback">{{ t('common.clear') }}</AppButton>
      </div>
    </AppAlert>

    <nav class="ui-pill-nav mx-auto flex max-w-5xl flex-wrap justify-center">
      <button
        v-for="item in tabItems"
        :key="item.key"
        class="ui-pill-nav-button"
        :class="getTabButtonClass(item.key)"
        @click="setActiveTab(item.key)"
      >
        {{ item.label }}
      </button>
    </nav>

    <AddressTabPanel v-if="activeTab === 'address'" :model="addressPanelModel" />
    <TokenTabPanel v-else-if="activeTab === 'token'" :model="tokenPanelModel" />
    <PriceTabPanel v-else-if="activeTab === 'price'" :model="pricePanelModel" />
    <PriceProviderTabPanel v-else-if="activeTab === 'provider'" :model="providerPanelModel" />
    <ChainTabPanel v-else :model="chainPanelModel" />
  </section>
</template>
