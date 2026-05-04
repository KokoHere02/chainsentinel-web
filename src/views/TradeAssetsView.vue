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
  balances.value.reduce((sum, item) => sum + (Number(item.total) || 0), 0),
)
const totalMarketValue = computed(() =>
  positions.value.reduce((sum, item) => sum + (Number(item.marketValue) || 0), 0),
)

function formatDateTime(value?: string | null) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(locale.value === 'zh-CN' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

function formatNumber(value?: string | number | null) {
  if (value === null || value === undefined || value === '') return '--'
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  return num.toLocaleString(locale.value === 'zh-CN' ? 'zh-CN' : 'en-US', {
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
    },
    onFinally: () => {
      loadingAccounts.value = false
    },
  })
}

async function fetchAssets() {
  if (!selectedAccountId.value) return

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

watch(selectedAccountId, () => {
  void fetchAssets()
})

onMounted(async () => {
  await fetchAccounts()
  await fetchAssets()
})
</script>

<template>
  <section class="space-y-6 pb-10">
    <AppCard class="overflow-hidden">
      <div class="relative">
        <div class="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.14),transparent_72%)] lg:block"></div>
        <div class="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-3xl">
            <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">
              {{ t('trade.accountEyebrow') }}
            </p>
            <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
              {{ t('trade.assetsTitle') }}
            </h2>
            <p class="mt-3 text-sm leading-7 text-muted">
              {{ t('trade.assetsDescription') }}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/70 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalBalances') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ balances.length }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/70 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalPositions') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ positions.length }}</p>
            </div>
            <div class="rounded-[1.35rem] border px-4 py-4" :class="healthyWs ? 'border-emerald-500/15 bg-emerald-500/5' : 'border-amber-500/15 bg-amber-500/5'">
              <p class="text-[11px] uppercase tracking-[0.18em]" :class="healthyWs ? 'text-emerald-600/80' : 'text-amber-600/80'">{{ t('trade.wsHealthy') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ healthyWs ? t('trade.connected') : t('trade.disconnected') }}</p>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <AppCard class="overflow-hidden border-border/80 bg-surface/88 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
      <div class="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
        <AppSelect v-model="selectedAccountId" :options="accountOptions" :disabled="loadingAccounts || accountOptions.length === 0" />
        <AppButton variant="secondary" :disabled="loadingAssets || !selectedAccountId" @click="fetchAssets">
          {{ t('trade.refreshData') }}
        </AppButton>
        <AppButton :disabled="syncing || !selectedAccountId" @click="handleSyncAssets">
          {{ syncing ? t('common.updating') : t('trade.syncAssets') }}
        </AppButton>
      </div>
    </AppCard>

    <div v-if="loadingAccounts || loadingAssets" class="py-12">
      <AppLoadingState />
    </div>

    <AppEmptyState v-else-if="!selectedAccount" :title="t('trade.selectAccount')" />

    <div v-else class="space-y-6">
      <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.selectedAccount') }}</p>
            <h3 class="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text">{{ selectedAccount.name }}</h3>
            <p class="mt-2 text-sm text-muted">#{{ selectedAccount.id }} | {{ selectedAccount.provider }} | {{ selectedAccount.envType }}</p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.currentWsState') }}</p>
              <p class="mt-2 text-sm font-semibold text-text">
                {{ wsStatus?.connected ? t('trade.connected') : t('trade.disconnected') }}
              </p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.snapshotTime') }}</p>
              <p class="mt-2 text-sm font-semibold text-text">{{ formatDateTime(wsStatus?.lastMessageAt) }}</p>
            </div>
          </div>
        </div>
      </AppCard>

      <div class="grid gap-6 xl:grid-cols-2">
        <AppCard class="border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)] xl:col-span-2">
          <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.assetOverview') }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ selectedAccount.name }}</h3>
              <p class="mt-2 text-sm text-muted">#{{ selectedAccount.id }} | {{ selectedAccount.provider }} | {{ selectedAccount.envType }}</p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalBalanceValue') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ formatNumber(totalBalanceAmount) }}</p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalPositionValue') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ formatNumber(totalMarketValue) }}</p>
            </div>
          </div>
        </AppCard>

        <AppCard class="border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="flex items-center justify-between gap-3">
            <h3 class="text-lg font-semibold text-text">{{ t('trade.balances') }}</h3>
            <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
              {{ balances.length }}
            </span>
          </div>

          <AppEmptyState v-if="balances.length === 0" class="pt-8" :title="t('trade.noAssets')" />

          <div v-else class="mt-4 overflow-x-auto rounded-[1.2rem] border border-border/70">
            <table class="w-full min-w-[720px] table-fixed text-left">
              <thead>
                <tr class="border-b border-border/70 bg-surface-muted/45 text-[11px] uppercase tracking-wide text-muted">
                  <th class="px-3 py-3">{{ t('trade.asset') }}</th>
                  <th class="px-3 py-3">{{ t('trade.source') }}</th>
                  <th class="px-3 py-3 text-right">{{ t('trade.available') }}</th>
                  <th class="px-3 py-3 text-right">{{ t('trade.frozen') }}</th>
                  <th class="px-3 py-3 text-right">{{ t('trade.total') }}</th>
                  <th class="px-3 py-3 text-right">{{ t('trade.snapshotTime') }}</th>
                </tr>
              </thead>
              <tbody class="text-sm">
                <tr v-for="item in balances" :key="item.id" class="border-b border-border/50 last:border-0">
                  <td class="px-3 py-3 font-semibold text-text">{{ item.asset }}</td>
                  <td class="px-3 py-3 text-muted">{{ item.source }}</td>
                  <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.available) }}</td>
                  <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.frozen) }}</td>
                  <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.total) }}</td>
                  <td class="px-3 py-3 text-right text-muted">{{ formatDateTime(item.snapshotTime) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </AppCard>

        <AppCard class="border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="flex items-center justify-between gap-3">
            <h3 class="text-lg font-semibold text-text">{{ t('trade.positions') }}</h3>
            <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
              {{ positions.length }}
            </span>
          </div>

          <AppEmptyState v-if="positions.length === 0" class="pt-8" :title="t('trade.noPositions')" />

          <div v-else class="mt-4 overflow-x-auto rounded-[1.2rem] border border-border/70">
            <table class="w-full min-w-[1080px] table-fixed text-left">
              <thead>
                <tr class="border-b border-border/70 bg-surface-muted/45 text-[11px] uppercase tracking-wide text-muted">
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
                <tr v-for="item in positions" :key="item.id" class="border-b border-border/50 last:border-0">
                  <td class="px-3 py-3 font-semibold text-text">{{ item.symbol }}</td>
                  <td class="px-3 py-3 text-muted">{{ item.source }}</td>
                  <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.quantity) }}</td>
                  <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.avgCost) }}</td>
                  <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.marketPrice) }}</td>
                  <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.marketValue) }}</td>
                  <td class="px-3 py-3 text-right" :class="Number(item.unrealizedPnl || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'">
                    {{ formatNumber(item.unrealizedPnl) }}
                  </td>
                  <td class="px-3 py-3 text-right" :class="Number(item.unrealizedPnlRatio || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'">
                    {{ formatNumber(Number(item.unrealizedPnlRatio) * 100) }}%
                  </td>
                  <td class="px-3 py-3 text-right text-muted">{{ formatDateTime(item.snapshotTime) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </AppCard>
      </div>
    </div>
  </section>
</template>
