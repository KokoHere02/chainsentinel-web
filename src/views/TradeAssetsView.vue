<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { AppButton, AppCard, AppEmptyState, AppLoadingState, AppSelect } from '../components/ui'
import {
  executeApi,
  getTradeAccountBalances,
  getTradeAccountPositions,
  getTradeAccountWsStatus,
  getTradeAccounts,
  syncTradeAccountAssets,
} from '../api'
import { useAppStore } from '../stores/app'
import {
  formatDateTime as formatDateTimeValue,
  formatNumber as formatNumberValue,
} from '../utils/formatters'

import type {
  TradeAccount,
  TradeAccountWsStatus,
  TradeBalanceSnapshot,
  TradePositionSnapshot,
} from '../types/domain'

const { t, locale } = useI18n()
const appStore = useAppStore()

const loadingAccounts = ref(false)
const loadingAssets = ref(false)
const syncing = ref(false)
const selectedAccountId = ref('')
const accounts = ref<TradeAccount[]>([])
const balances = ref<TradeBalanceSnapshot[]>([])
const positions = ref<TradePositionSnapshot[]>([])
const wsStatus = ref<TradeAccountWsStatus | null>(null)

const selectedAccount = computed(() =>
  accounts.value.find((item) => String(item.id) === selectedAccountId.value) ?? null,
)
const accountOptions = computed(() =>
  accounts.value.map((item) => ({
    label: `${item.name} (#${item.id})`,
    value: String(item.id),
  })),
)
const healthyWs = computed(() => Boolean(wsStatus.value?.connected && wsStatus.value?.loggedIn))
const totalBalanceAmount = computed(() =>
  balances.value.reduce((sum, item) => sum + toNumber(item.total), 0),
)
const totalMarketValue = computed(() =>
  positions.value.reduce((sum, item) => sum + toNumber(item.marketValue), 0),
)
const positivePnlCount = computed(() =>
  positions.value.filter((item) => toNumber(item.unrealizedPnl) >= 0).length,
)
const negativePnlCount = computed(() => Math.max(0, positions.value.length - positivePnlCount.value))
const latestSnapshotTime = computed(() => {
  const timestamps = [...balances.value, ...positions.value]
    .map((item) => new Date(item.snapshotTime).getTime())
    .filter(Number.isFinite)
  if (timestamps.length === 0) return null
  return new Date(Math.max(...timestamps)).toISOString()
})
const assetMetrics = computed(() => [
  { label: t('trade.totalBalances'), value: balances.value.length, tone: 'border-border/70 bg-surface text-muted' },
  { label: t('trade.totalPositions'), value: positions.value.length, tone: 'border-border/70 bg-surface text-muted' },
  { label: t('trade.wsHealthy'), value: healthyWs.value ? t('trade.connected') : t('trade.disconnected'), tone: healthyWs.value ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300' : 'border-amber-500/20 bg-amber-500/5 text-amber-700 dark:text-amber-300' },
])

function toNumber(value?: string | number | null) {
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

function formatDateTime(value?: string | null) {
  return formatDateTimeValue(value, { locale: locale.value, hour12: false })
}

function formatNumber(value?: string | number | null) {
  return formatNumberValue(value, {
    locale: locale.value,
    maximumFractionDigits: 8,
  })
}

async function fetchAccounts() {
  loadingAccounts.value = true

  await executeApi({
    request: () => getTradeAccounts({ enabled: true, limit: 200 }),
    fallbackMessage: t('trade.loadAccountsFailed'),
    onSuccess: (data) => {
      accounts.value = data
      if (!selectedAccountId.value && data[0]) {
        selectedAccountId.value = String(data[0].id)
      }
      if (selectedAccountId.value && !data.some((item) => String(item.id) === selectedAccountId.value)) {
        selectedAccountId.value = data[0] ? String(data[0].id) : ''
      }
    },
    onFinally: () => {
      loadingAccounts.value = false
    },
  })
}

async function fetchAssets() {
  if (!selectedAccountId.value) {
    balances.value = []
    positions.value = []
    wsStatus.value = null
    return
  }

  loadingAssets.value = true
  const accountId = Number(selectedAccountId.value)

  await executeApi({
    request: async () => {
      const [balanceList, positionList, accountWsStatus] = await Promise.all([
        getTradeAccountBalances(accountId),
        getTradeAccountPositions(accountId),
        getTradeAccountWsStatus(accountId),
      ])

      return { balanceList, positionList, accountWsStatus }
    },
    fallbackMessage: t('trade.loadAssetsFailed'),
    onSuccess: ({ balanceList, positionList, accountWsStatus }) => {
      balances.value = balanceList
      positions.value = positionList
      wsStatus.value = accountWsStatus
    },
    onFinally: () => {
      loadingAssets.value = false
    },
  })
}

async function handleSyncAssets() {
  if (!selectedAccountId.value) return
  syncing.value = true

  await executeApi({
    request: () => syncTradeAccountAssets(Number(selectedAccountId.value)),
    fallbackMessage: t('trade.syncAssetsFailed'),
    onSuccess: async () => {
      appStore.pushToast(t('trade.syncAssetsSuccess'), 'success', 2400, t('toastSources.trade'))
      await fetchAssets()
    },
    onFinally: () => {
      syncing.value = false
    },
  })
}

function getWsTone() {
  if (healthyWs.value) return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
  if (wsStatus.value?.connected) return 'border-amber-500/25 bg-amber-500/10 text-amber-600'
  return 'border-rose-500/20 bg-rose-500/10 text-rose-600'
}

function getPnlTone(value?: string | number | null) {
  return toNumber(value) >= 0 ? 'text-emerald-600' : 'text-rose-600'
}

watch(selectedAccountId, () => {
  void fetchAssets()
})

onMounted(async () => {
  await fetchAccounts()
  await fetchAssets()
})
</script>

<template>
  <section class="space-y-5 pb-10">
    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('trade.assetOverview') }}</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-[-0.02em] text-text">{{ t('trade.assetsTitle') }}</h2>
        <p class="mt-2 max-w-3xl text-sm leading-6 text-muted">{{ t('trade.assetsDescription') }}</p>
      </div>
      <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
        <span
          v-for="metric in assetMetrics"
          :key="metric.label"
          class="rounded-full border px-3 py-1 text-xs font-medium"
          :class="metric.tone"
        >
          {{ metric.label }}: <span class="text-text">{{ metric.value }}</span>
        </span>
      </div>
    </div>

    <div class="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)] xl:items-start">
      <div class="space-y-6 xl:sticky xl:top-24">
        <AppCard class="overflow-hidden">
          <div class="space-y-4">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.selectedAccount') }}</p>
              <h3 class="mt-2 text-lg font-semibold text-text">{{ selectedAccount?.name || t('trade.selectAccount') }}</h3>
            </div>

            <AppSelect
              v-model="selectedAccountId"
              :options="accountOptions"
              :disabled="loadingAccounts || accountOptions.length === 0"
            />

            <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
              <AppButton variant="secondary" :disabled="loadingAssets || !selectedAccountId" @click="fetchAssets">
                {{ t('trade.refreshData') }}
              </AppButton>
              <AppButton :disabled="syncing || !selectedAccountId" @click="handleSyncAssets">
                {{ syncing ? t('common.updating') : t('trade.syncAssets') }}
              </AppButton>
            </div>
          </div>
        </AppCard>

        <AppCard class="overflow-hidden">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.currentWsState') }}</p>
              <p class="mt-2 text-sm text-muted">{{ selectedAccount?.provider || '--' }} | {{ selectedAccount?.envType || '--' }}</p>
            </div>
            <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getWsTone()">
              {{ healthyWs ? t('trade.connected') : t('trade.disconnected') }}
            </span>
          </div>

          <div class="mt-4 grid gap-3">
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.wsOrderSubscription') }}</p>
              <p class="mt-2 text-sm font-medium text-text">{{ wsStatus?.orderSubscribed ? t('trade.yes') : t('trade.no') }}</p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.wsAssetSubscription') }}</p>
              <p class="mt-2 text-sm font-medium text-text">{{ wsStatus?.assetSubscribed ? t('trade.yes') : t('trade.no') }}</p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.snapshotTime') }}</p>
              <p class="mt-2 text-sm font-medium text-text">{{ formatDateTime(wsStatus?.lastMessageAt) }}</p>
            </div>
          </div>
        </AppCard>
      </div>

      <div class="min-w-0 space-y-6">
        <div v-if="loadingAccounts || loadingAssets" class="py-12">
          <AppLoadingState />
        </div>

        <AppEmptyState v-else-if="!selectedAccount" :title="t('trade.selectAccount')" />

        <template v-else>
          <AppCard class="overflow-hidden">
            <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.assetOverview') }}</p>
                <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ selectedAccount.name }}</h3>
                <p class="mt-2 text-sm text-muted">#{{ selectedAccount.id }} | {{ selectedAccount.provider }} | {{ selectedAccount.envType }}</p>
              </div>
              <span class="rounded-full border px-3 py-1 text-xs font-medium" :class="getWsTone()">
                {{ healthyWs ? t('trade.connected') : t('trade.disconnected') }}
              </span>
            </div>

            <div class="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalBalanceValue') }}</p>
                <p class="mt-2 text-lg font-semibold text-text">{{ formatNumber(totalBalanceAmount) }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalPositionValue') }}</p>
                <p class="mt-2 text-lg font-semibold text-text">{{ formatNumber(totalMarketValue) }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.positions') }}</p>
                <p class="mt-2 text-sm font-medium text-text">{{ positivePnlCount }} / {{ negativePnlCount }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.balances') }}</p>
                <p class="mt-2 text-sm font-medium text-text">{{ balances.length }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.snapshotTime') }}</p>
                <p class="mt-2 text-sm font-medium text-text">{{ formatDateTime(latestSnapshotTime) }}</p>
              </div>
            </div>
          </AppCard>

          <div class="grid gap-6 2xl:grid-cols-2">
            <AppCard class="overflow-hidden">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.balances') }}</p>
                  <h3 class="mt-2 text-lg font-semibold text-text">{{ balances.length }}</h3>
                </div>
              </div>

              <AppEmptyState v-if="balances.length === 0" class="pt-8" :title="t('trade.noAssets')" />

              <div v-else class="mt-4 overflow-x-auto rounded-[1.2rem] border border-border/70">
                <table class="w-full min-w-[720px] table-fixed text-left">
                  <thead class="sticky top-0 z-[1]">
                    <tr class="border-b border-border/70 bg-surface text-[11px] uppercase tracking-wide text-muted shadow-[0_1px_0_rgba(148,163,184,0.14)]">
                      <th class="px-3 py-3">{{ t('trade.asset') }}</th>
                      <th class="px-3 py-3">{{ t('trade.source') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.available') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.frozen') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.total') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.snapshotTime') }}</th>
                    </tr>
                  </thead>
                  <tbody class="text-sm">
                    <tr v-for="item in balances" :key="item.id" class="border-b border-border/50 last:border-0 hover:bg-surface-muted/25">
                      <td class="px-3 py-3 font-semibold text-text">{{ item.asset }}</td>
                      <td class="px-3 py-3 text-muted">{{ item.source }}</td>
                      <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.available) }}</td>
                      <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.frozen) }}</td>
                      <td class="px-3 py-3 text-right font-medium text-text">{{ formatNumber(item.total) }}</td>
                      <td class="px-3 py-3 text-right text-muted">{{ formatDateTime(item.snapshotTime) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </AppCard>

            <AppCard class="overflow-hidden">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.positions') }}</p>
                  <h3 class="mt-2 text-lg font-semibold text-text">{{ positions.length }}</h3>
                </div>
              </div>

              <AppEmptyState v-if="positions.length === 0" class="pt-8" :title="t('trade.noPositions')" />

              <div v-else class="mt-4 overflow-x-auto rounded-[1.2rem] border border-border/70">
                <table class="w-full min-w-[1080px] table-fixed text-left">
                  <thead class="sticky top-0 z-[1]">
                    <tr class="border-b border-border/70 bg-surface text-[11px] uppercase tracking-wide text-muted shadow-[0_1px_0_rgba(148,163,184,0.14)]">
                      <th class="px-3 py-3">{{ t('trade.symbol') }}</th>
                      <th class="px-3 py-3">{{ t('trade.source') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.quantity') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.avgCost') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.marketPrice') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.marketValue') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.unrealizedPnl') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.unrealizedPnlRatio') }}</th>
                      <th class="px-3 py-3 text-right">{{ t('trade.snapshotTime') }}</th>
                    </tr>
                  </thead>
                  <tbody class="text-sm">
                    <tr v-for="item in positions" :key="item.id" class="border-b border-border/50 last:border-0 hover:bg-surface-muted/25">
                      <td class="px-3 py-3">
                        <p class="font-semibold text-text">{{ item.symbol }}</p>
                        <p class="mt-1 text-xs text-muted">{{ item.baseAsset }} / {{ item.quoteAsset }}</p>
                      </td>
                      <td class="px-3 py-3 text-muted">{{ item.source }}</td>
                      <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.quantity) }}</td>
                      <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.avgCost) }}</td>
                      <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.marketPrice) }}</td>
                      <td class="px-3 py-3 text-right font-medium text-text">{{ formatNumber(item.marketValue) }}</td>
                      <td class="px-3 py-3 text-right font-medium" :class="getPnlTone(item.unrealizedPnl)">
                        {{ formatNumber(item.unrealizedPnl) }}
                      </td>
                      <td class="px-3 py-3 text-right font-medium" :class="getPnlTone(item.unrealizedPnlRatio)">
                        {{ formatNumber(Number(item.unrealizedPnlRatio) * 100) }}%
                      </td>
                      <td class="px-3 py-3 text-right text-muted">{{ formatDateTime(item.snapshotTime) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </AppCard>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>
