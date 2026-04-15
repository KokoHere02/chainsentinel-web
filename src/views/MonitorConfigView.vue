<script setup lang="ts">
import {
  AppButton,
  AppCard,
  AppEmptyState,
  AppInput,
  AppLoadingState,
  AppSelect,
  DataTableShell,
} from '../components/ui'
import ConfigSectionCard from '../components/monitor-config/ConfigSectionCard.vue'
import MonitorListFilterCard from '../components/monitor-config/MonitorListFilterCard.vue'
import { useMonitorConfigPage } from '../composables/useMonitorConfigPage'

const {
  t,
  loadingAddresses,
  loadingTokens,
  loadingChains,
  chainActionKey,
  creatingAddress,
  creatingToken,
  creatingChain,
  addressErrorMessage,
  addressSuccessMessage,
  tokenErrorMessage,
  tokenSuccessMessage,
  chainErrorMessage,
  chainSuccessMessage,
  addresses,
  tokens,
  chains,
  latestCreatedAddress,
  latestCreatedToken,
  latestCreatedChain,
  addressForm,
  tokenForm,
  chainForm,
  addressFilters,
  tokenFilters,
  enabledOptions,
  enabledFilterOptions,
  fetchAddresses,
  fetchTokens,
  submitAddress,
  submitToken,
  fetchChains,
  submitChain,
  toggleChainEnabled,
  removeChain,
  onAddressEnabledModelChange,
  onTokenEnabledModelChange,
  onChainEnabledModelChange,
} = useMonitorConfigPage()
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

    <div class="grid gap-4 xl:grid-cols-2">
      <ConfigSectionCard
        :title="t('monitorConfig.addressConfig')"
        :description="t('monitorConfig.addressConfigHint')"
        :error-message="addressErrorMessage"
        :success-message="addressSuccessMessage"
      >
        <div class="grid gap-3 md:grid-cols-2">
          <AppInput v-model="addressForm.chain" type="text" :placeholder="t('monitorConfig.addressChain')" />
          <AppInput v-model="addressForm.tag" type="text" :placeholder="t('monitorConfig.addressTag')" />
        </div>
        <div class="grid gap-3 md:grid-cols-[1fr_180px_auto]">
          <AppInput v-model="addressForm.address" type="text" :placeholder="t('monitorConfig.addressValue')" />
          <AppSelect
            :model-value="addressForm.enabled ? 'true' : 'false'"
            :options="enabledOptions"
            @update:model-value="onAddressEnabledModelChange"
          />
          <AppButton :disabled="creatingAddress" @click="submitAddress">
            {{ creatingAddress ? t('monitorConfig.addressCreating') : t('monitorConfig.addressCreate') }}
          </AppButton>
        </div>

        <p class="text-xs text-muted">
          {{ t('monitorConfig.addressLatest', { value: latestCreatedAddress?.id ?? '--' }) }}
        </p>
      </ConfigSectionCard>

      <ConfigSectionCard
        :title="t('monitorConfig.tokenConfig')"
        :description="t('monitorConfig.tokenConfigHint')"
        :error-message="tokenErrorMessage"
        :success-message="tokenSuccessMessage"
      >
        <div class="grid gap-3 md:grid-cols-2">
          <AppInput v-model="tokenForm.chain" type="text" :placeholder="t('monitorConfig.tokenChain')" />
          <AppInput v-model="tokenForm.symbol" type="text" :placeholder="t('monitorConfig.tokenSymbol')" />
        </div>
        <div class="grid gap-3 md:grid-cols-[1fr_180px_auto]">
          <AppInput v-model="tokenForm.tokenContract" type="text" :placeholder="t('monitorConfig.tokenContract')" />
          <AppSelect
            :model-value="tokenForm.enabled ? 'true' : 'false'"
            :options="enabledOptions"
            @update:model-value="onTokenEnabledModelChange"
          />
          <AppButton :disabled="creatingToken" @click="submitToken">
            {{ creatingToken ? t('monitorConfig.tokenCreating') : t('monitorConfig.tokenCreate') }}
          </AppButton>
        </div>

        <p class="text-xs text-muted">
          {{ t('monitorConfig.tokenLatest', { value: latestCreatedToken?.id ?? '--' }) }}
        </p>
      </ConfigSectionCard>
    </div>

    <div class="grid gap-4 xl:grid-cols-2">
      <MonitorListFilterCard
        v-model="addressFilters"
        :loading="loadingAddresses"
        :show-exact-search="true"
        :enabled-options="enabledFilterOptions"
        :keyword-placeholder="t('monitorConfig.keyword')"
        :chain-placeholder="t('monitorConfig.addressChain')"
        :limit-placeholder="t('monitorConfig.limit')"
        :search-label="t('common.search')"
        :exact-search-label="t('monitorConfig.searchExact')"
        @search="fetchAddresses(false)"
        @search-exact="fetchAddresses(true)"
      />

      <MonitorListFilterCard
        v-model="tokenFilters"
        :loading="loadingTokens"
        :enabled-options="enabledFilterOptions"
        :keyword-placeholder="t('monitorConfig.keyword')"
        :chain-placeholder="t('monitorConfig.tokenChain')"
        :limit-placeholder="t('monitorConfig.limit')"
        :search-label="t('common.search')"
        @search="fetchTokens"
      />
    </div>

    <div class="grid gap-4 xl:grid-cols-2">
      <DataTableShell
        columns-class="grid grid-cols-[100px_minmax(260px,1fr)_140px_100px]"
        :headers="[t('monitorConfig.chainName'), t('monitorConfig.addressValue'), t('monitorConfig.addressTag'), t('monitorConfig.chainEnabled')]"
      >
        <AppLoadingState v-if="loadingAddresses" :label="t('common.loading')" />
        <AppEmptyState v-else-if="addresses.length === 0" :title="t('monitorConfig.addressEmpty')" />
        <template v-else>
          <div
            v-for="item in addresses"
            :key="item.id"
            class="grid grid-cols-[100px_minmax(260px,1fr)_140px_100px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
          >
            <span class="text-muted">{{ item.chain }}</span>
            <span class="truncate text-text" :title="item.address">{{ item.address }}</span>
            <span class="truncate text-muted" :title="item.tag">{{ item.tag }}</span>
            <span class="text-muted">{{ item.enabled ? t('common.enabled') : t('common.disabled') }}</span>
          </div>
        </template>
      </DataTableShell>

      <DataTableShell
        columns-class="grid grid-cols-[100px_minmax(260px,1fr)_120px_100px]"
        :headers="[t('monitorConfig.chainName'), t('monitorConfig.tokenContract'), t('monitorConfig.tokenSymbol'), t('monitorConfig.chainEnabled')]"
      >
        <AppLoadingState v-if="loadingTokens" :label="t('common.loading')" />
        <AppEmptyState v-else-if="tokens.length === 0" :title="t('monitorConfig.tokenEmpty')" />
        <template v-else>
          <div
            v-for="item in tokens"
            :key="item.id"
            class="grid grid-cols-[100px_minmax(260px,1fr)_120px_100px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
          >
            <span class="text-muted">{{ item.chain }}</span>
            <span class="truncate text-text" :title="item.tokenContract">{{ item.tokenContract }}</span>
            <span class="truncate text-muted" :title="item.symbol">{{ item.symbol }}</span>
            <span class="text-muted">{{ item.enabled ? t('common.enabled') : t('common.disabled') }}</span>
          </div>
        </template>
      </DataTableShell>
    </div>

    <ConfigSectionCard
      :title="t('monitorConfig.chainConfig')"
      :description="t('monitorConfig.chainConfigHint')"
      :error-message="chainErrorMessage"
      :success-message="chainSuccessMessage"
    >
      <div class="grid gap-3 md:grid-cols-6">
        <AppInput v-model="chainForm.chain" type="text" :placeholder="t('monitorConfig.chainName')" />
        <AppInput v-model="chainForm.network" type="text" :placeholder="t('monitorConfig.chainNetwork')" />
        <AppInput v-model="chainForm.rpcUrl" type="text" :placeholder="t('monitorConfig.chainRpcUrl')" />
        <AppInput v-model="chainForm.confirmRequired" type="number" min="0" :placeholder="t('monitorConfig.chainConfirmRequired')" />
        <AppSelect
          :model-value="chainForm.enabled ? 'true' : 'false'"
          :options="enabledOptions"
          @update:model-value="onChainEnabledModelChange"
        />
        <AppButton :disabled="creatingChain" @click="submitChain">
          {{ creatingChain ? t('monitorConfig.chainCreating') : t('monitorConfig.chainCreate') }}
        </AppButton>
      </div>

      <div class="flex">
        <AppButton variant="secondary" :disabled="loadingChains" @click="fetchChains">
          {{ t('monitorConfig.chainListRefresh') }}
        </AppButton>
      </div>

      <p class="text-xs text-muted">
        {{ t('monitorConfig.chainLatest', { value: latestCreatedChain?.id ?? '--' }) }}
      </p>
    </ConfigSectionCard>

    <DataTableShell
      columns-class="grid grid-cols-[100px_120px_minmax(220px,1fr)_120px_100px_220px]"
      :headers="[
        t('monitorConfig.chainName'),
        t('monitorConfig.chainNetwork'),
        t('monitorConfig.chainRpcUrl'),
        t('monitorConfig.chainConfirmRequired'),
        t('monitorConfig.chainEnabled'),
        t('alerts.action'),
      ]"
    >
      <AppEmptyState v-if="chains.length === 0" :title="t('monitorConfig.chainEmpty')" />
      <template v-else>
        <div
          v-for="item in chains"
          :key="item.id"
          class="grid grid-cols-[100px_120px_minmax(220px,1fr)_120px_100px_220px] gap-4 border-b border-border/60 px-5 py-4 text-sm last:border-b-0"
        >
          <span class="text-text">{{ item.chain }}</span>
          <span class="text-muted">{{ item.network }}</span>
          <span class="truncate text-muted" :title="item.rpcUrl">{{ item.rpcUrl }}</span>
          <span class="text-muted">{{ item.confirmRequired }}</span>
          <span class="text-muted">{{ item.enabled ? t('common.enabled') : t('common.disabled') }}</span>
          <div class="flex gap-2">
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
        </div>
      </template>
    </DataTableShell>
  </section>
</template>

