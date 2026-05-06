<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import PriceKlineChart from '../components/dashboard/PriceKlineChart.vue'
import { AppAlert, AppButton, AppCard, AppEmptyState, AppInput, AppLoadingState, AppSelect } from '../components/ui'
import { useMarketKline } from '../composables/useMarketKline'
import {
  cancelTradeOrder,
  createTradeOrder,
  executeApi,
  getTradeOrderById,
  getTradeOrderFills,
  getTradeAccountBalances,
  getTradeOrders,
  getTradeAccounts,
  refreshTradeOrder,
} from '../api'
import { useAppStore } from '../stores/app'

import type { TradeAccount, TradeBalanceSnapshot, TradeOrder, TradeOrderFill } from '../types/domain'

const { t, locale } = useI18n()
const appStore = useAppStore()
const route = useRoute()

const loading = ref(false)
const creating = ref(false)
const actingOrderId = ref<number | null>(null)
const accountOptionsLoaded = ref(false)
const accounts = ref<TradeAccount[]>([])
const balances = ref<TradeBalanceSnapshot[]>([])
const balancesLoading = ref(false)
const orders = ref<TradeOrder[]>([])
const fills = ref<TradeOrderFill[]>([])
const selectedOrder = ref<TradeOrder | null>(null)
const selectedOrderLoading = ref(false)
const recentSubmission = ref<{
  id: number
  symbol: string
  status: string
} | null>(null)
const accountFilter = ref('')
const statusFilter = ref('')
const symbolFilter = ref('')
const limit = ref('100')

const form = reactive({
  accountId: '',
  symbol: '',
  side: 'BUY',
  orderType: 'LIMIT',
  price: '',
  quantity: '',
  quoteAmount: '',
})

const {
  livePriceValue,
  livePriceHint,
  reconnectPriceSocket,
  klineCandles,
  klineIntervalMs,
  latestCandle,
  klineChangePercent,
  formatPrice,
  formatKlineChangePercent,
  instOptions,
  selectedInstId,
  onSelectedInstIdChange,
  selectedKlineInterval,
  klineIntervalOptions,
  onSelectedKlineIntervalChange,
  klineLoading,
  klineErrorMessage,
  canLoadOlderHistory,
  loadingOlderHistory,
  loadOlderHistoryCandles,
} = useMarketKline({ t })

const accountOptions = computed(() => [
  { label: t('trade.selectAccount'), value: '' },
  ...accounts.value.map((item) => ({
    label: `${item.name} (#${item.id})`,
    value: String(item.id),
  })),
])
const statusOptions = computed(() => [
  { label: t('common.total'), value: '' },
  { label: t('trade.quickFilterActive'), value: 'ACTIVE' },
  { label: 'PENDING_SUBMIT', value: 'PENDING_SUBMIT' },
  { label: 'SUBMITTED', value: 'SUBMITTED' },
  { label: 'PARTIALLY_FILLED', value: 'PARTIALLY_FILLED' },
  { label: 'FILLED', value: 'FILLED' },
  { label: t('trade.quickFilterFailed'), value: 'FAILED_GROUP' },
  { label: 'CANCELED', value: 'CANCELED' },
  { label: 'FAILED', value: 'FAILED' },
])
const activeOrderCount = computed(() =>
  orders.value.filter((item) => ['PENDING_SUBMIT', 'SUBMITTED', 'PARTIALLY_FILLED'].includes(String(item.status))).length,
)
const filledOrderCount = computed(() =>
  orders.value.filter((item) => String(item.status) === 'FILLED').length,
)
const failedOrderCount = computed(() =>
  orders.value.filter((item) => ['FAILED', 'CANCELED'].includes(String(item.status))).length,
)
const selectedAccountName = computed(() => {
  const account = accounts.value.find((item) => String(item.id) === accountFilter.value)
  return account?.name ?? '--'
})
const selectedOrderId = computed(() => selectedOrder.value?.id ?? null)
const visibleOrders = computed(() => {
  if (!statusFilter.value) return orders.value
  if (statusFilter.value === 'ACTIVE') {
    return orders.value.filter((item) =>
      ['PENDING_SUBMIT', 'SUBMITTED', 'PARTIALLY_FILLED'].includes(String(item.status)),
    )
  }
  if (statusFilter.value === 'FAILED_GROUP') {
    return orders.value.filter((item) => ['FAILED', 'CANCELED'].includes(String(item.status)))
  }
  return orders.value.filter((item) => String(item.status) === statusFilter.value)
})
const quickStatusFilters = computed(() => [
  { key: '', label: t('common.total'), count: orders.value.length },
  { key: 'ACTIVE', label: t('trade.quickFilterActive'), count: activeOrderCount.value },
  { key: 'FILLED', label: t('trade.filledOrders'), count: filledOrderCount.value },
  { key: 'FAILED_GROUP', label: t('trade.quickFilterFailed'), count: failedOrderCount.value },
])
const selectedInstLabel = computed(() => selectedInstId.value || '--')
const symbolAssets = computed(() => {
  const symbol = (form.symbol || selectedInstId.value || '').toUpperCase().trim()
  if (!symbol) return { baseAsset: '', quoteAsset: '' }
  const parts = symbol.split(/[-_/]/).filter(Boolean)
  if (parts.length >= 2) {
    return { baseAsset: parts[0], quoteAsset: parts[1] }
  }
  return { baseAsset: symbol.slice(0, 3), quoteAsset: symbol.slice(3) }
})
const baseAssetBalance = computed(() =>
  balances.value.find((item) => item.asset.toUpperCase() === symbolAssets.value.baseAsset)?.available ?? null,
)
const quoteAssetBalance = computed(() =>
  balances.value.find((item) => item.asset.toUpperCase() === symbolAssets.value.quoteAsset)?.available ?? null,
)
const previewPriceLabel = computed(() =>
  form.orderType === 'MARKET' ? t('dashboard.signalLabel') : t('trade.price'),
)
const previewQuantityLabel = computed(() =>
  form.side === 'BUY'
    ? `预计买入 ${symbolAssets.value.baseAsset || t('trade.quantity')}`
    : `预计卖出 ${symbolAssets.value.baseAsset || t('trade.quantity')}`,
)
const previewAmountLabel = computed(() =>
  form.side === 'BUY'
    ? `预计消耗 ${symbolAssets.value.quoteAsset || t('trade.quoteAmount')}`
    : `预计获得 ${symbolAssets.value.quoteAsset || t('trade.quoteAmount')}`,
)
const previewIntentText = computed(() => {
  const sideText = form.side === 'BUY' ? '买入' : '卖出'
  const typeText = form.orderType === 'MARKET' ? '按市价成交' : '按限价挂单'
  return `${sideText} ${form.symbol || '--'}，${typeText}`
})
const effectivePreviewPrice = computed(() => {
  if (form.orderType === 'MARKET') return latestCandle.value?.close ?? null
  return form.price || latestCandle.value?.close || null
})
const estimatedNotional = computed(() => {
  const quantity = toPositiveNumber(form.quantity)
  const price = toPositiveNumber(effectivePreviewPrice.value)
  if (!quantity || !price) return null
  return quantity * price
})
const estimatedBalanceUsage = computed(() => {
  const quoteAvailable = toPositiveNumber(quoteAssetBalance.value)
  if (!quoteAvailable) return null
  const amount = toPositiveNumber(form.quoteAmount) ?? estimatedNotional.value
  if (!amount) return null
  return Math.min((amount / quoteAvailable) * 100, 999.99)
})
const orderPanelTitle = computed(() => (form.side === 'BUY' ? '买入面板' : '卖出面板'))
const orderPanelHint = computed(() =>
  form.side === 'BUY'
    ? `准备买入 ${form.symbol || selectedInstLabel.value || '--'}`
    : `准备卖出 ${form.symbol || selectedInstLabel.value || '--'}`,
)
const createOrderButtonLabel = computed(() => {
  const action = form.side === 'BUY' ? '买入' : '卖出'
  const symbol = form.symbol || selectedInstLabel.value || '--'
  return `${action} ${symbol}`
})
const detailTimeline = computed(() => {
  if (!selectedOrder.value) return []

  const nodes: Array<{
    key: string
    title: string
    time: string | null | undefined
    tone: string
    marker: string
    category: string
    description: string
    expanded?: boolean
    extra?: string | null
  }> = []

  nodes.push({
    key: 'created',
    title: t('trade.timelineCreated'),
    time: selectedOrder.value.createdAt,
    tone: 'border-sky-500/20 bg-sky-500/10 text-sky-600',
    marker: 'C',
    category: t('trade.timelineCategoryLifecycle'),
    description: `${selectedOrder.value.symbol} | ${selectedOrder.value.side} | ${selectedOrder.value.orderType}`,
  })

  fills.value
    .slice()
    .sort((a, b) => new Date(a.filledAt).getTime() - new Date(b.filledAt).getTime())
    .forEach((fill, index) => {
      nodes.push({
        key: `fill-${fill.id}`,
        title: `${t('trade.timelineFill')} ${index + 1}`,
        time: fill.filledAt,
        tone: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600',
        marker: 'F',
        category: t('trade.timelineCategoryExecution'),
        description: `${formatNumber(fill.quantity)} @ ${formatNumber(fill.price)}`,
        extra: fill.fee || fill.feeCurrency ? `${t('trade.fee')}: ${formatNumber(fill.fee)} ${fill.feeCurrency || ''}`.trim() : null,
      })
    })

  nodes.push({
    key: 'updated',
    title: t('trade.timelineUpdated'),
    time: selectedOrder.value.updatedAt,
    tone:
      selectedOrder.value.status === 'FILLED'
        ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600'
        : ['FAILED', 'CANCELED'].includes(String(selectedOrder.value.status))
          ? 'border-rose-500/20 bg-rose-500/10 text-rose-600'
          : 'border-amber-500/20 bg-amber-500/10 text-amber-600',
    marker: ['FAILED', 'CANCELED'].includes(String(selectedOrder.value.status))
      ? '!'
      : selectedOrder.value.status === 'FILLED'
        ? 'D'
        : 'U',
    category: ['FAILED', 'CANCELED'].includes(String(selectedOrder.value.status))
      ? t('trade.timelineCategoryRisk')
      : t('trade.timelineCategoryLifecycle'),
    description: selectedOrder.value.errorMessage || String(selectedOrder.value.status),
    expanded: ['FAILED', 'CANCELED'].includes(String(selectedOrder.value.status)),
    extra: selectedOrder.value.errorCode
      ? `${t('trade.errorCode')}: ${selectedOrder.value.errorCode}`
      : null,
  })

  return nodes.filter((item) => item.time)
})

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

function getStatusTone(status?: string) {
  const normalized = String(status || '').toUpperCase()
  if (normalized === 'FILLED') return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600'
  if (normalized === 'FAILED' || normalized === 'CANCELED') return 'border-rose-500/20 bg-rose-500/10 text-rose-600'
  if (normalized === 'PARTIALLY_FILLED') return 'border-amber-500/20 bg-amber-500/10 text-amber-600'
  return 'border-sky-500/20 bg-sky-500/10 text-sky-600'
}

function normalizeNullableNumber(value: string) {
  const normalized = value.trim()
  if (!normalized) return null
  return Number(normalized)
}

function formatCompactNumber(value?: string | number | null) {
  if (value === null || value === undefined || value === '') return '--'
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  return num.toLocaleString(locale.value === 'zh-CN' ? 'zh-CN' : 'en-US', {
    maximumFractionDigits: 8,
  })
}

function toPositiveNumber(value?: string | number | null) {
  const num = Number(value)
  return Number.isFinite(num) && num > 0 ? num : null
}

function applySelectedInstToOrderForm() {
  if (!selectedInstId.value) {
    return
  }
  form.symbol = selectedInstId.value
  applyLatestPriceToOrderForm(true)
}

function applyLatestPriceToOrderForm(force = false) {
  const close = latestCandle.value?.close
  if (close === undefined || close === null) {
    return
  }
  if (!force && form.price.trim()) {
    return
  }
  form.price = String(close)
}

function resetOrderFormToMarketContext() {
  form.side = 'BUY'
  form.orderType = 'LIMIT'
  form.quantity = ''
  form.quoteAmount = ''
  applySelectedInstToOrderForm()
}

function applyPercentToField(field: 'quantity' | 'quoteAmount', percent: number) {
  if (field === 'quoteAmount') {
    const quoteAvailable = toPositiveNumber(quoteAssetBalance.value)
    if (!quoteAvailable) return
    form.quoteAmount = String(Number((quoteAvailable * percent).toFixed(8)))
    return
  }

  const latestPrice = toPositiveNumber(form.price) ?? toPositiveNumber(latestCandle.value?.close)
  if (form.side === 'BUY') {
    const quoteAvailable = toPositiveNumber(quoteAssetBalance.value)
    if (!quoteAvailable || !latestPrice) return
    form.quantity = String(Number(((quoteAvailable * percent) / latestPrice).toFixed(8)))
    form.quoteAmount = String(Number((quoteAvailable * percent).toFixed(8)))
    return
  }

  const baseAvailable = toPositiveNumber(baseAssetBalance.value)
  if (!baseAvailable) return
  form.quantity = String(Number((baseAvailable * percent).toFixed(8)))
}

async function fetchAccounts() {
  accountOptionsLoaded.value = false

  await executeApi({
    request: () => getTradeAccounts({ enabled: true, limit: 200 }),
    fallbackMessage: t('trade.loadAccountsFailed'),
    onSuccess: (data) => {
      accounts.value = data
      if (!form.accountId && data[0]) {
        form.accountId = String(data[0].id)
      }
    },
    onFinally: () => {
      accountOptionsLoaded.value = true
    },
  })
}

async function fetchBalances(accountId: string) {
  const normalized = Number(accountId)
  if (!normalized) {
    balances.value = []
    return
  }

  balancesLoading.value = true
  await executeApi({
    request: () => getTradeAccountBalances(normalized),
    fallbackMessage: t('trade.loadAccountsFailed'),
    onSuccess: (data) => {
      balances.value = data
    },
    onFinally: () => {
      balancesLoading.value = false
    },
  })
}

async function fetchOrders() {
  loading.value = true

  await executeApi({
    request: () =>
      getTradeOrders({
        accountId: accountFilter.value ? Number(accountFilter.value) : undefined,
        symbol: symbolFilter.value.trim() || undefined,
        limit: Number(limit.value),
      }),
    fallbackMessage: t('trade.loadOrdersFailed'),
    onSuccess: (data) => {
      orders.value = data
      if (selectedOrder.value && !data.some((item) => item.id === selectedOrder.value?.id)) {
        selectedOrder.value = null
        fills.value = []
      }
    },
    onFinally: () => {
      loading.value = false
    },
  })
}

async function handleInspectOrder(item: TradeOrder) {
  if (selectedOrderId.value === item.id && !selectedOrderLoading.value) {
    return
  }
  await fetchOrderDetail(item.id)
}

async function handleInspectRecentSubmission() {
  if (!recentSubmission.value) {
    return
  }
  const target = orders.value.find((item) => item.id === recentSubmission.value?.id)
  if (target) {
    await handleInspectOrder(target)
    return
  }
  await fetchOrderDetail(recentSubmission.value.id)
}

function applyQuickStatusFilter(nextStatus: string) {
  statusFilter.value = nextStatus
}

async function fetchOrderDetail(orderId: number) {
  selectedOrderLoading.value = true

  await executeApi({
    request: async () => {
      const [order, orderFills] = await Promise.all([
        getTradeOrderById(orderId),
        getTradeOrderFills(orderId),
      ])
      return { order, orderFills }
    },
    fallbackMessage: t('trade.loadOrderDetailFailed'),
    onSuccess: ({ order, orderFills }) => {
      selectedOrder.value = order
      fills.value = orderFills
    },
    onFinally: () => {
      selectedOrderLoading.value = false
    },
  })
}

async function handleCreateOrder() {
  if (!form.accountId) {
    appStore.pushToast(t('trade.validationOrderAccount'), 'error', 2800, t('toastSources.trade'))
    return
  }
  if (!form.symbol.trim()) {
    appStore.pushToast(t('trade.validationOrderSymbol'), 'error', 2800, t('toastSources.trade'))
    return
  }

  const quantity = normalizeNullableNumber(form.quantity)
  const price = normalizeNullableNumber(form.price)
  const quoteAmount = normalizeNullableNumber(form.quoteAmount)
  const finalPrice = form.orderType === 'LIMIT' ? price : null

  if (!quantity || quantity <= 0) {
    appStore.pushToast(t('trade.validationOrderQuantity'), 'error', 2800, t('toastSources.trade'))
    return
  }

  if (form.orderType === 'LIMIT' && (!price || price <= 0)) {
    appStore.pushToast(t('trade.validationOrderPrice'), 'error', 2800, t('toastSources.trade'))
    return
  }

  creating.value = true

  await executeApi({
    request: () =>
      createTradeOrder({
        accountId: Number(form.accountId),
        symbol: form.symbol.trim(),
        side: form.side,
        orderType: form.orderType,
        price: finalPrice,
        quantity,
        quoteAmount,
      }),
    fallbackMessage: t('trade.createOrderFailed'),
    onSuccess: async (data) => {
      appStore.pushToast(t('trade.createOrderSuccess'), 'success', 2200, t('toastSources.trade'))
      recentSubmission.value = {
        id: data.id,
        symbol: data.symbol,
        status: data.status,
      }
      resetOrderFormToMarketContext()
      await fetchOrders()
      await fetchOrderDetail(data.id)
    },
    onFinally: () => {
      creating.value = false
    },
  })
}

async function handleCancelOrder(item: TradeOrder) {
  actingOrderId.value = item.id

  await executeApi({
    request: () => cancelTradeOrder(item.id),
    fallbackMessage: t('trade.cancelOrderFailed'),
    onSuccess: async () => {
      appStore.pushToast(t('trade.cancelOrderSuccess'), 'success', 2200, t('toastSources.trade'))
      await fetchOrders()
      await fetchOrderDetail(item.id)
    },
    onFinally: () => {
      actingOrderId.value = null
    },
  })
}

async function handleRefreshOrder(item: TradeOrder) {
  actingOrderId.value = item.id

  await executeApi({
    request: () => refreshTradeOrder(item.id),
    fallbackMessage: t('trade.refreshOrderFailed'),
    onSuccess: async () => {
      appStore.pushToast(t('trade.refreshOrderSuccess'), 'success', 2200, t('toastSources.trade'))
      await fetchOrders()
      await fetchOrderDetail(item.id)
    },
    onFinally: () => {
      actingOrderId.value = null
    },
  })
}

onMounted(async () => {
  const instIdRaw = route.query.instId
  if (typeof instIdRaw === 'string' && instIdRaw.trim()) {
    const normalized = instIdRaw.trim().toUpperCase()
    form.symbol = normalized
    onSelectedInstIdChange(normalized)
  }
  await fetchAccounts()
  await fetchOrders()
  if (form.accountId) {
    await fetchBalances(form.accountId)
  }
  if (!form.symbol) {
    applySelectedInstToOrderForm()
  }
  applyLatestPriceToOrderForm()
})

watch(selectedInstId, () => {
  applySelectedInstToOrderForm()
})

watch(latestCandle, () => {
  applyLatestPriceToOrderForm()
})

watch(
  () => form.accountId,
  async (value) => {
    await fetchBalances(value)
  },
)

watch(
  () => [form.symbol, form.side, form.orderType],
  () => {
    if (recentSubmission.value) {
      recentSubmission.value = null
    }
  },
)
</script>

<template>
  <section class="space-y-6 pb-10">
    <AppCard class="overflow-hidden">
      <div class="relative">
        <div class="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.14),transparent_72%)] lg:block"></div>
        <div class="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-3xl">
            <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">
              {{ t('trade.accountEyebrow') }}
            </p>
            <h2 class="mt-3 text-[2rem] font-semibold tracking-[-0.045em] text-text">
              {{ t('trade.ordersTitle') }}
            </h2>
            <p class="mt-2 text-sm leading-6 text-muted">
              {{ t('trade.ordersDescription') }}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-3 xl:min-w-[21rem]">
            <div class="rounded-[1.2rem] border border-border/70 bg-surface-muted/70 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalOrders') }}</p>
              <p class="mt-2 text-xl font-semibold text-text">{{ orders.length }}</p>
            </div>
            <div class="rounded-[1.2rem] border border-sky-500/15 bg-sky-500/5 px-4 py-3.5">
              <p class="text-[11px] uppercase tracking-[0.18em] text-sky-600/80">{{ t('trade.activeOrders') }}</p>
              <p class="mt-2 text-xl font-semibold text-text">{{ activeOrderCount }}</p>
            </div>
            <div class="rounded-[1.2rem] border border-rose-500/15 bg-rose-500/5 px-4 py-3.5">
              <p class="text-[11px] uppercase tracking-[0.18em] text-rose-600/80">{{ t('trade.failedOrders') }}</p>
              <p class="mt-2 text-xl font-semibold text-text">{{ failedOrderCount }}</p>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <div class="space-y-6">
      <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
        <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-2xl">
            <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">
              {{ t('marketAnalysis.eyebrow') }}
            </p>
            <h3 class="mt-3 text-2xl font-semibold tracking-[-0.03em] text-text">
              {{ t('trade.tradeDeskTitle') }}
            </h3>
            <p class="mt-2 text-sm leading-6 text-muted">
              {{ t('trade.tradeDeskDescription') }}
            </p>
          </div>

          <div class="rounded-[1.15rem] border border-border/80 bg-surface-muted/78 px-4 py-3.5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('dashboard.signalLabel') }}</p>
                <p class="mt-2 text-lg font-semibold text-text">{{ livePriceValue }}</p>
                <p class="mt-1 text-xs leading-5 text-muted">{{ livePriceHint }}</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <AppButton size="sm" variant="secondary" @click="reconnectPriceSocket">
                  {{ t('dashboard.reconnectWs') }}
                </AppButton>
                <AppButton size="sm" @click="applySelectedInstToOrderForm">
                  {{ t('trade.useCurrentInst') }}
                </AppButton>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-6 rounded-[1.5rem] border border-slate-800 bg-[linear-gradient(180deg,rgba(2,6,23,0.96),rgba(15,23,42,0.9))] p-4 text-slate-100">
          <div class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div class="grid gap-3 sm:grid-cols-2">
              <div class="min-w-[180px]">
                <p class="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{{ t('dashboard.selectInst') }}</p>
                <AppSelect :model-value="selectedInstId" :options="instOptions" @update:model-value="onSelectedInstIdChange" />
              </div>
              <div class="min-w-[120px]">
                <p class="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{{ t('dashboard.klineInterval') }}</p>
                <AppSelect :model-value="selectedKlineInterval" :options="klineIntervalOptions" @update:model-value="onSelectedKlineIntervalChange" />
              </div>
            </div>

            <div class="flex flex-wrap gap-3">
              <div class="rounded-[1rem] border border-slate-700 bg-slate-900/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-slate-400">{{ t('trade.currentOrderSymbol') }}</p>
                <p class="mt-2 text-sm font-semibold text-slate-100">{{ form.symbol || '--' }}</p>
              </div>
              <div class="rounded-[1rem] border border-slate-700 bg-slate-900/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-slate-400">{{ t('dashboard.klineChange') }}</p>
                <p class="mt-2 text-sm font-semibold" :class="klineChangePercent !== null && klineChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'">
                  {{ formatKlineChangePercent(klineChangePercent) }}
                </p>
              </div>
            </div>
          </div>

          <div class="mt-4 overflow-x-auto rounded-[1rem] border border-slate-800 bg-slate-950/45">
            <div class="flex min-w-max items-center gap-0">
              <div class="px-4 py-2.5">
                <p class="text-[10px] uppercase tracking-[0.16em] text-slate-500">{{ t('dashboard.klineOpen') }}</p>
                <p class="mt-1 text-sm font-semibold text-slate-100">{{ formatPrice(latestCandle?.open) }}</p>
              </div>
              <div class="h-8 w-px bg-slate-800"></div>
              <div class="px-4 py-2.5">
                <p class="text-[10px] uppercase tracking-[0.16em] text-slate-500">{{ t('dashboard.klineHigh') }}</p>
                <p class="mt-1 text-sm font-semibold text-slate-100">{{ formatPrice(latestCandle?.high) }}</p>
              </div>
              <div class="h-8 w-px bg-slate-800"></div>
              <div class="px-4 py-2.5">
                <p class="text-[10px] uppercase tracking-[0.16em] text-slate-500">{{ t('dashboard.klineLow') }}</p>
                <p class="mt-1 text-sm font-semibold text-slate-100">{{ formatPrice(latestCandle?.low) }}</p>
              </div>
              <div class="h-8 w-px bg-slate-800"></div>
              <div class="px-4 py-2.5">
                <p class="text-[10px] uppercase tracking-[0.16em] text-slate-500">{{ t('dashboard.klineClose') }}</p>
                <p class="mt-1 text-sm font-semibold text-slate-100">{{ formatPrice(latestCandle?.close) }}</p>
              </div>
              <div class="h-8 w-px bg-slate-800"></div>
              <div class="px-4 py-2.5">
                <p class="text-[10px] uppercase tracking-[0.16em] text-slate-500">{{ t('trade.marketPanelRange') }}</p>
                <p class="mt-1 text-sm font-semibold text-slate-100">{{ formatPrice(latestCandle?.low) }} ~ {{ formatPrice(latestCandle?.high) }}</p>
              </div>
            </div>
          </div>

          <p v-if="klineErrorMessage" class="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {{ klineErrorMessage }}
          </p>
          <p v-if="klineLoading" class="mt-4 text-xs text-slate-400">
            {{ t('dashboard.klineLoading') }}
          </p>

          <div class="mt-5 space-y-4">
            <div class="rounded-[1.35rem] border border-slate-800 bg-slate-950/95 p-2">
              <PriceKlineChart
                v-if="klineCandles.length > 0"
                :candles="klineCandles"
                :interval-ms="klineIntervalMs"
                :can-load-older="canLoadOlderHistory"
                :loading-older="loadingOlderHistory"
                @request-older="loadOlderHistoryCandles"
              />
              <div v-else class="flex min-h-[620px] items-center justify-center rounded-[1.25rem] px-4 py-16 text-center text-sm text-slate-300">
                {{ t('dashboard.klineWaiting') }}
              </div>
            </div>

            <div
              class="rounded-[1.35rem] border p-4 transition-colors duration-300"
              :class="form.side === 'BUY'
                ? 'border-emerald-500/30 bg-[linear-gradient(180deg,rgba(6,78,59,0.20),rgba(15,23,42,0.82))]'
                : 'border-rose-500/30 bg-[linear-gradient(180deg,rgba(127,29,29,0.18),rgba(15,23,42,0.82))]'"
            >
              <div class="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_320px]">
                <div
                  class="rounded-[1.15rem] border p-4 transition-colors duration-300"
                  :class="form.side === 'BUY'
                    ? 'border-emerald-500/20 bg-[linear-gradient(180deg,rgba(6,95,70,0.14),rgba(2,6,23,0.55))]'
                    : 'border-rose-500/20 bg-[linear-gradient(180deg,rgba(127,29,29,0.14),rgba(2,6,23,0.55))]'"
                >
                  <div class="flex flex-col gap-3">
                    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div class="transition-all duration-300" :class="form.side === 'BUY' ? 'translate-y-0 opacity-100' : 'translate-y-0 opacity-100'">
                        <p
                          class="text-[11px] uppercase tracking-[0.18em]"
                          :class="form.side === 'BUY' ? 'text-emerald-300/80' : 'text-rose-300/80'"
                        >
                          {{ orderPanelTitle }}
                        </p>
                        <h4 class="mt-1 text-lg font-semibold text-slate-100">{{ form.symbol || selectedInstLabel }}</h4>
                        <p class="mt-1 text-xs" :class="form.side === 'BUY' ? 'text-emerald-200/70' : 'text-rose-200/70'">
                          {{ orderPanelHint }} | {{ livePriceValue }}
                        </p>
                      </div>

                      <div
                        class="grid grid-cols-2 gap-2 rounded-[1rem] border bg-slate-950/80 p-1 transition-colors duration-300"
                        :class="form.side === 'BUY' ? 'border-emerald-500/20' : 'border-rose-500/20'"
                      >
                        <button
                          type="button"
                          class="rounded-[0.85rem] px-4 py-2 text-sm font-semibold transition-colors duration-200"
                          :class="form.side === 'BUY' ? 'bg-emerald-500 text-white shadow-[0_10px_24px_rgba(16,185,129,0.28)]' : 'text-slate-300 hover:bg-slate-800/80'"
                          @click="form.side = 'BUY'"
                        >
                          {{ t('trade.sideBuy') }}
                        </button>
                        <button
                          type="button"
                          class="rounded-[0.85rem] px-4 py-2 text-sm font-semibold transition-colors duration-200"
                          :class="form.side === 'SELL' ? 'bg-rose-500 text-white shadow-[0_10px_24px_rgba(244,63,94,0.28)]' : 'text-slate-300 hover:bg-slate-800/80'"
                          @click="form.side = 'SELL'"
                        >
                          {{ t('trade.sideSell') }}
                        </button>
                      </div>
                    </div>

                    <div class="flex flex-wrap gap-2">
                      <button
                        type="button"
                        class="rounded-full border bg-slate-900/70 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition-colors duration-200 hover:text-slate-100"
                        :class="form.side === 'BUY' ? 'border-emerald-500/20 hover:border-emerald-400/50' : 'border-rose-500/20 hover:border-rose-400/50'"
                        @click="applyLatestPriceToOrderForm(true)"
                      >
                        {{ t('trade.price') }}: {{ formatPrice(latestCandle?.close) }}
                      </button>
                      <button
                        type="button"
                        class="rounded-full border bg-slate-900/70 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition-colors duration-200 hover:text-slate-100"
                        :class="form.side === 'BUY' ? 'border-emerald-500/20 hover:border-emerald-400/50' : 'border-rose-500/20 hover:border-rose-400/50'"
                        @click="applySelectedInstToOrderForm"
                      >
                        {{ t('trade.useCurrentInst') }}
                      </button>
                    </div>

                    <div
                      v-if="form.orderType === 'MARKET'"
                      class="rounded-[1rem] border px-3 py-2 text-xs transition-colors duration-300"
                      :class="form.side === 'BUY'
                        ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-100'
                        : 'border-rose-500/20 bg-rose-500/10 text-rose-100'"
                    >
                      {{ form.side === 'BUY'
                        ? '市价买入将按当前最优卖盘成交，最终成交均价以撮合结果为准。'
                        : '市价卖出将按当前最优买盘成交，最终成交均价以撮合结果为准。' }}
                    </div>

                    <div class="grid gap-2 md:grid-cols-2">
                      <div
                        class="rounded-[0.9rem] border bg-slate-950/45 px-3 py-2 transition-colors duration-300"
                        :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                      >
                        <p class="text-[10px] uppercase tracking-[0.18em] text-slate-500">
                          {{ symbolAssets.baseAsset || 'BASE' }} Available
                        </p>
                        <p class="mt-1 text-sm font-semibold text-slate-200">
                          {{ balancesLoading ? '...' : formatCompactNumber(baseAssetBalance) }}
                        </p>
                      </div>
                      <div
                        class="rounded-[0.9rem] border bg-slate-950/45 px-3 py-2 transition-colors duration-300"
                        :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                      >
                        <p class="text-[10px] uppercase tracking-[0.18em] text-slate-500">
                          {{ symbolAssets.quoteAsset || 'QUOTE' }} Available
                        </p>
                        <p class="mt-1 text-sm font-semibold text-slate-200">
                          {{ balancesLoading ? '...' : formatCompactNumber(quoteAssetBalance) }}
                        </p>
                      </div>
                    </div>

                    <div class="grid gap-3 md:grid-cols-2">
                      <div
                        class="space-y-2.5 rounded-[1rem] border bg-slate-900/52 p-3 transition-colors duration-300"
                        :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                      >
                        <div>
                          <p class="mb-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">Account</p>
                          <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">{{ t('trade.accountFilter') }}</p>
                          <AppSelect v-if="accounts.length > 0" v-model="form.accountId" :options="accountOptions" :disabled="!accountOptionsLoaded" />
                          <AppInput v-else v-model="form.accountId" type="number" :placeholder="t('trade.accountId')" />
                        </div>
                        <div>
                          <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">{{ t('trade.symbol') }}</p>
                          <AppInput v-model="form.symbol" :placeholder="t('trade.orderSymbolPlaceholder')" />
                        </div>
                        <div>
                          <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">{{ t('trade.orderType') }}</p>
                          <div
                            class="grid grid-cols-2 gap-2 rounded-[1rem] border bg-slate-950/80 p-1 transition-colors duration-300"
                            :class="form.side === 'BUY' ? 'border-emerald-500/20' : 'border-rose-500/20'"
                          >
                            <button
                              type="button"
                              class="rounded-[0.85rem] px-4 py-2 text-sm font-semibold transition-colors duration-200"
                              :class="form.orderType === 'LIMIT'
                                ? (form.side === 'BUY'
                                  ? 'bg-emerald-500 text-white shadow-[0_10px_24px_rgba(16,185,129,0.24)]'
                                  : 'bg-rose-500 text-white shadow-[0_10px_24px_rgba(244,63,94,0.24)]')
                                : 'text-slate-300 hover:bg-slate-800/80'"
                              @click="form.orderType = 'LIMIT'"
                            >
                              {{ t('trade.orderTypeLimit') }}
                            </button>
                            <button
                              type="button"
                              class="rounded-[0.85rem] px-4 py-2 text-sm font-semibold transition-colors duration-200"
                              :class="form.orderType === 'MARKET'
                                ? (form.side === 'BUY'
                                  ? 'bg-emerald-500 text-white shadow-[0_10px_24px_rgba(16,185,129,0.24)]'
                                  : 'bg-rose-500 text-white shadow-[0_10px_24px_rgba(244,63,94,0.24)]')
                                : 'text-slate-300 hover:bg-slate-800/80'"
                              @click="form.orderType = 'MARKET'"
                            >
                              {{ t('trade.orderTypeMarket') }}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div
                        class="space-y-2.5 rounded-[1rem] border bg-slate-900/52 p-3 transition-colors duration-300"
                        :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                      >
                        <div>
                          <p class="mb-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">Params</p>
                          <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">{{ t('trade.price') }}</p>
                          <AppInput
                            v-model="form.price"
                            type="number"
                            :placeholder="form.orderType === 'MARKET' ? formatPrice(latestCandle?.close) : t('trade.price')"
                            :disabled="form.orderType === 'MARKET'"
                          />
                          <p v-if="form.orderType === 'MARKET'" class="mt-2 text-xs text-slate-500">
                            {{ livePriceHint }}
                          </p>
                        </div>
                        <div>
                          <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">{{ t('trade.quantity') }}</p>
                          <AppInput v-model="form.quantity" type="number" :placeholder="t('trade.quantity')" />
                          <div class="mt-2 flex flex-wrap gap-2">
                            <button
                              v-for="percent in [0.25, 0.5, 0.75, 1]"
                              :key="`qty-${percent}`"
                              type="button"
                              class="rounded-full border bg-slate-950/70 px-2.5 py-1 text-[10px] font-medium text-slate-400 transition-colors duration-200 hover:text-slate-100"
                              :class="form.side === 'BUY' ? 'border-emerald-500/20 hover:border-emerald-400/50' : 'border-rose-500/20 hover:border-rose-400/50'"
                              @click="applyPercentToField('quantity', percent)"
                            >
                              {{ Math.round(percent * 100) }}%
                            </button>
                          </div>
                        </div>
                        <div>
                          <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">{{ t('trade.quoteAmount') }}</p>
                          <AppInput v-model="form.quoteAmount" type="number" :placeholder="t('trade.quoteAmount')" />
                          <div class="mt-2 flex flex-wrap gap-2">
                            <button
                              v-for="percent in [0.25, 0.5, 0.75, 1]"
                              :key="`quote-${percent}`"
                              type="button"
                              class="rounded-full border bg-slate-950/70 px-2.5 py-1 text-[10px] font-medium text-slate-400 transition-colors duration-200 hover:text-slate-100"
                              :class="form.side === 'BUY' ? 'border-emerald-500/20 hover:border-emerald-400/50' : 'border-rose-500/20 hover:border-rose-400/50'"
                              @click="applyPercentToField('quoteAmount', percent)"
                            >
                              {{ Math.round(percent * 100) }}%
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <AppAlert
                      v-if="recentSubmission"
                      class="mt-1"
                      :class="form.side === 'BUY' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-100' : 'border-rose-500/20 bg-rose-500/10 text-rose-100'"
                    >
                      <div class="flex flex-wrap items-center justify-between gap-3">
                        <span>{{ `订单已提交 #${recentSubmission.id} | ${recentSubmission.symbol} | ${recentSubmission.status}` }}</span>
                        <button
                          type="button"
                          class="rounded-full border border-current/25 px-3 py-1 text-xs font-medium transition-colors duration-200 hover:bg-white/10"
                          @click="handleInspectRecentSubmission"
                        >
                          查看订单详情
                        </button>
                      </div>
                    </AppAlert>

                    <div class="flex flex-wrap items-center gap-3">
                      <AppButton
                        :disabled="creating"
                        class="min-w-[132px] text-white shadow-[0_12px_28px_rgba(15,23,42,0.28)] transition-all duration-300"
                        :class="form.side === 'BUY'
                          ? 'bg-emerald-500 hover:bg-emerald-400 hover:shadow-[0_16px_32px_rgba(16,185,129,0.30)]'
                          : 'bg-rose-500 hover:bg-rose-400 hover:shadow-[0_16px_32px_rgba(244,63,94,0.30)]'"
                        @click="handleCreateOrder"
                      >
                        <span class="transition-all duration-300">{{ creating ? t('common.saving') : createOrderButtonLabel }}</span>
                      </AppButton>
                      <AppButton
                        variant="secondary"
                        class="border-slate-700 bg-slate-950/55 text-slate-200 hover:bg-slate-900/75"
                        @click="applySelectedInstToOrderForm"
                      >
                        {{ t('trade.useCurrentInst') }}
                      </AppButton>
                      <p class="text-xs text-slate-500">
                        {{ form.orderType }} | {{ form.side }} | {{ form.symbol || '--' }}
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  class="rounded-[1.15rem] border p-4 transition-colors duration-300"
                  :class="form.side === 'BUY'
                    ? 'border-emerald-500/20 bg-[linear-gradient(180deg,rgba(6,95,70,0.22),rgba(2,6,23,0.9))]'
                    : 'border-rose-500/20 bg-[linear-gradient(180deg,rgba(127,29,29,0.2),rgba(2,6,23,0.9))]'"
                >
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <p
                        class="text-[11px] uppercase tracking-[0.18em]"
                        :class="form.side === 'BUY' ? 'text-emerald-300/80' : 'text-rose-300/80'"
                      >
                        确认单
                      </p>
                      <h5 class="mt-2 text-lg font-semibold text-slate-100">{{ form.symbol || selectedInstLabel }}</h5>
                      <p class="mt-1 text-xs text-slate-400">{{ previewIntentText }}</p>
                    </div>
                    <span class="rounded-full border border-slate-700 bg-slate-800/75 px-3 py-1 text-[11px] font-medium text-slate-300">
                      {{ form.side }} / {{ form.orderType }}
                    </span>
                  </div>

                  <div
                    class="mt-4 rounded-[1rem] border bg-slate-950/70 px-4 py-4 transition-colors duration-300"
                    :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                  >
                    <p class="text-[10px] uppercase tracking-[0.18em] text-slate-400">{{ previewPriceLabel }}</p>
                    <p class="mt-2 text-2xl font-semibold text-slate-100">{{ formatCompactNumber(effectivePreviewPrice) }}</p>
                    <p class="mt-1 text-xs text-slate-400">{{ livePriceHint }}</p>
                  </div>

                  <div class="mt-4 space-y-3">
                    <div
                      class="rounded-[1rem] border bg-slate-950/75 px-4 py-3 transition-colors duration-300"
                      :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                    >
                      <div class="flex items-center justify-between gap-3 text-[11px] text-slate-400">
                        <span>{{ previewQuantityLabel }}</span>
                        <span>{{ formatCompactNumber(form.quantity) }}</span>
                      </div>
                    </div>
                    <div
                      class="rounded-[1rem] border bg-slate-950/75 px-4 py-3 transition-colors duration-300"
                      :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                    >
                      <div class="flex items-center justify-between gap-3 text-[11px] text-slate-400">
                        <span>{{ previewAmountLabel }}</span>
                        <span>{{ formatCompactNumber(form.quoteAmount) }}</span>
                      </div>
                    </div>
                    <div
                      class="rounded-[1rem] border bg-slate-950/75 px-4 py-3 transition-colors duration-300"
                      :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                    >
                      <div class="flex items-center justify-between gap-3 text-[11px] text-slate-400">
                        <span>预计成交额</span>
                        <span>{{ formatCompactNumber(estimatedNotional) }}</span>
                      </div>
                    </div>
                    <div
                      class="rounded-[1rem] border bg-slate-950/75 px-4 py-3 transition-colors duration-300"
                      :class="form.side === 'BUY' ? 'border-emerald-500/15' : 'border-rose-500/15'"
                    >
                      <div class="flex items-center justify-between gap-3 text-[11px] text-slate-400">
                        <span>报价资产占用</span>
                        <span>{{ estimatedBalanceUsage === null ? '--' : `${estimatedBalanceUsage.toFixed(2)}%` }}</span>
                      </div>
                    </div>
                  </div>

                  <div
                    class="mt-4 rounded-[1rem] border border-dashed bg-slate-950/45 px-4 py-3 transition-colors duration-300"
                    :class="form.side === 'BUY' ? 'border-emerald-500/20' : 'border-rose-500/20'"
                  >
                    <p class="text-[10px] uppercase tracking-[0.18em] text-slate-400">账户基数</p>
                    <p class="mt-2 text-sm text-slate-300">
                      {{ symbolAssets.baseAsset || 'BASE' }}: {{ balancesLoading ? '...' : formatCompactNumber(baseAssetBalance) }}
                    </p>
                    <p class="mt-1 text-sm text-slate-300">
                      {{ symbolAssets.quoteAsset || 'QUOTE' }}: {{ balancesLoading ? '...' : formatCompactNumber(quoteAssetBalance) }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AppCard>

      <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="flex flex-col gap-5">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.orderFilters') }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ accountFilter ? selectedAccountName : t('common.total') }}</h3>
              <p class="mt-2 text-sm text-muted">{{ statusFilter || t('common.total') }} | {{ symbolFilter || '--' }}</p>
            </div>

            <div class="grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-start">
              <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <AppSelect v-if="accounts.length > 0" v-model="accountFilter" :options="accountOptions" :disabled="!accountOptionsLoaded" />
                <AppInput v-else v-model="accountFilter" type="number" :placeholder="t('trade.accountId')" />
                <AppSelect v-model="statusFilter" :options="statusOptions" />
                <AppInput v-model="symbolFilter" :placeholder="t('trade.orderSymbolPlaceholder')" />
                <AppSelect v-model="limit" :options="[{ label: '50', value: '50' }, { label: '100', value: '100' }, { label: '200', value: '200' }]" />
              </div>

              <div class="flex flex-wrap gap-3 xl:justify-end">
                <AppButton variant="secondary" :disabled="loading" @click="fetchOrders">{{ t('common.search') }}</AppButton>
              </div>
            </div>

            <div class="grid gap-3 sm:grid-cols-3">
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalOrders') }}</p>
                <p class="mt-2 text-lg font-semibold text-text">{{ orders.length }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.activeOrders') }}</p>
                <p class="mt-2 text-lg font-semibold text-text">{{ activeOrderCount }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.filledOrders') }}</p>
                <p class="mt-2 text-lg font-semibold text-text">{{ filledOrderCount }}</p>
              </div>
            </div>
          </div>
      </AppCard>

      <div v-if="loading" class="py-12">
          <AppLoadingState />
      </div>

      <AppEmptyState v-else-if="orders.length === 0" :title="t('trade.noOrders')" />

      <template v-else>
          <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.orderList') }}</p>
                <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ visibleOrders.length }} / {{ orders.length }} {{ t('trade.totalOrders') }}</h3>
              </div>
              <p class="text-sm text-muted">{{ t('trade.selectOrderHint') }}</p>
            </div>

            <div class="mt-5 overflow-x-auto rounded-[1.2rem] border border-border/70">
              <div class="border-b border-border/70 bg-surface-muted/30 px-3 py-3">
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="filter in quickStatusFilters"
                    :key="filter.key || 'all'"
                    type="button"
                    class="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-200"
                    :class="statusFilter === filter.key
                      ? 'border-primary/25 bg-primary/10 text-primary'
                      : 'border-border/70 bg-surface/80 text-muted hover:border-primary/20 hover:text-text'"
                    @click="applyQuickStatusFilter(filter.key)"
                  >
                    {{ filter.label }} ({{ filter.count }})
                  </button>
                </div>
              </div>
              <table class="w-full min-w-[1080px] table-fixed text-left">
                <thead class="sticky top-0 z-[1]">
                  <tr class="border-b border-border/70 bg-surface text-[11px] uppercase tracking-wide text-muted shadow-[0_1px_0_rgba(148,163,184,0.14)]">
                    <th class="px-3 py-3">{{ t('trade.symbol') }}</th>
                    <th class="px-3 py-3">{{ t('trade.accountFilter') }}</th>
                    <th class="px-3 py-3">{{ t('trade.side') }}</th>
                    <th class="px-3 py-3">{{ t('trade.orderType') }}</th>
                    <th class="px-3 py-3">{{ t('trade.orderStatus') }}</th>
                    <th class="px-3 py-3 text-right">{{ t('trade.price') }}</th>
                    <th class="px-3 py-3 text-right">{{ t('trade.quantity') }}</th>
                    <th class="px-3 py-3 text-right">{{ t('trade.filledQuantity') }}</th>
                    <th class="px-3 py-3 text-right">{{ t('trade.updatedAt') }}</th>
                    <th class="px-3 py-3 text-right">{{ t('common.action') }}</th>
                  </tr>
                </thead>
                <tbody class="text-sm">
                  <tr
                    v-for="item in visibleOrders"
                    :key="item.id"
                    class="cursor-pointer border-b border-border/50 transition-colors duration-200 last:border-0 hover:bg-surface-muted/35"
                    :class="selectedOrderId === item.id ? 'bg-primary/5' : ''"
                    @click="handleInspectOrder(item)"
                  >
                    <td class="px-3 py-3">
                      <div>
                        <p class="font-semibold text-text">{{ item.symbol }}</p>
                        <p class="mt-1 text-xs text-muted">#{{ item.id }}</p>
                      </div>
                    </td>
                    <td class="px-3 py-3 text-text">#{{ item.accountId }}</td>
                    <td class="px-3 py-3 text-text">{{ item.side }}</td>
                    <td class="px-3 py-3 text-text">{{ item.orderType }}</td>
                    <td class="px-3 py-3">
                      <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getStatusTone(item.status)">
                        {{ item.status }}
                      </span>
                    </td>
                    <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.price) }}</td>
                    <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.quantity) }}</td>
                    <td class="px-3 py-3 text-right text-text">{{ formatNumber(item.filledQuantity) }}</td>
                    <td class="px-3 py-3 text-right text-muted">{{ formatDateTime(item.updatedAt) }}</td>
                    <td class="px-3 py-3">
                      <div class="flex justify-end gap-2" @click.stop>
                        <button
                          type="button"
                          class="rounded-full border border-border/70 px-3 py-1 text-xs font-medium text-primary transition-colors duration-200 hover:border-primary/30 hover:text-primary/80"
                          @click="handleInspectOrder(item)"
                        >
                          {{ t('common.expand') }}
                        </button>
                        <button
                          type="button"
                          class="rounded-full border border-border/70 px-3 py-1 text-xs font-medium text-muted transition-colors duration-200 hover:border-primary/30 hover:text-text"
                          :disabled="actingOrderId === item.id"
                          @click="handleRefreshOrder(item)"
                        >
                          {{ t('trade.refreshOrder') }}
                        </button>
                        <button
                          type="button"
                          class="rounded-full border border-rose-500/25 px-3 py-1 text-xs font-medium text-rose-600 transition-colors duration-200 hover:bg-rose-500/10"
                          :disabled="actingOrderId === item.id"
                          @click="handleCancelOrder(item)"
                        >
                          {{ t('trade.cancelOrder') }}
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </AppCard>

          <AppCard v-if="visibleOrders.length === 0" class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
            <div class="rounded-[1.3rem] border border-dashed border-border/70 bg-surface-muted/35 px-6 py-12 text-center">
              <p class="text-sm font-medium text-text">{{ t('trade.noOrdersForFilter') }}</p>
              <p class="mt-2 text-sm text-muted">{{ t('trade.quickFilterHint') }}</p>
            </div>
          </AppCard>

          <AppCard v-else-if="selectedOrder || selectedOrderLoading" class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
            <div v-if="selectedOrderLoading" class="py-10">
              <AppLoadingState />
            </div>

            <template v-else-if="selectedOrder">
              <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.orderStatus') }}</p>
                  <h3 class="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text">
                    {{ selectedOrder.symbol }} | #{{ selectedOrder.id }}
                  </h3>
                </div>
                <span class="rounded-full border px-3 py-1 text-xs font-medium" :class="getStatusTone(selectedOrder.status)">
                  {{ selectedOrder.status }}
                </span>
              </div>

              <div class="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                  <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.providerOrderId') }}</p>
                  <p class="mt-2 text-sm font-medium text-text">{{ selectedOrder.providerOrderId || '--' }}</p>
                </div>
                <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                  <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.avgFillPrice') }}</p>
                  <p class="mt-2 text-sm font-medium text-text">{{ formatNumber(selectedOrder.avgFillPrice) }}</p>
                </div>
                <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                  <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.filledAmount') }}</p>
                  <p class="mt-2 text-sm font-medium text-text">{{ formatNumber(selectedOrder.filledAmount) }}</p>
                </div>
                <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                  <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.createdAt') }}</p>
                  <p class="mt-2 text-sm font-medium text-text">{{ formatDateTime(selectedOrder.createdAt) }}</p>
                </div>
              </div>

              <AppAlert v-if="selectedOrder.errorMessage" class="mt-4" variant="error">
                {{ selectedOrder.errorMessage }}
              </AppAlert>

              <div class="mt-6">
                <div class="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                  <div class="rounded-[1.3rem] border border-border/70 bg-surface/72 p-5">
                    <div class="flex items-center justify-between gap-3">
                      <h4 class="text-lg font-semibold text-text">{{ t('trade.executionTimeline') }}</h4>
                      <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                        {{ detailTimeline.length }}
                      </span>
                    </div>

                    <div v-if="detailTimeline.length === 0" class="mt-5 rounded-[1rem] border border-dashed border-border/70 bg-surface-muted/35 px-4 py-8 text-center text-sm text-muted">
                      {{ t('trade.timelineEmpty') }}
                    </div>

                    <div v-else class="mt-5 space-y-4">
                      <div
                        v-for="(item, index) in detailTimeline"
                        :key="item.key"
                        class="relative pl-8"
                      >
                        <div v-if="index !== detailTimeline.length - 1" class="absolute left-[0.68rem] top-7 h-[calc(100%+0.5rem)] w-px bg-border/70"></div>
                        <span class="absolute left-0 top-1 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-semibold" :class="item.tone">
                          {{ item.marker }}
                        </span>
                        <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                          <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex flex-wrap items-center gap-2">
                              <p class="text-sm font-semibold text-text">{{ item.title }}</p>
                              <span class="rounded-full border px-2 py-0.5 text-[10px] font-medium" :class="item.tone">
                                {{ item.category }}
                              </span>
                            </div>
                            <span class="text-xs text-muted">{{ formatDateTime(item.time) }}</span>
                          </div>
                          <p class="mt-2 text-sm text-muted">{{ item.description }}</p>
                          <details v-if="item.extra" class="mt-3 group" :open="item.expanded">
                            <summary class="cursor-pointer list-none text-xs font-medium text-muted transition-colors duration-200 hover:text-text">
                              {{ t('trade.timelineMore') }}
                            </summary>
                            <div class="mt-2 rounded-[0.85rem] border border-border/60 bg-surface-muted/35 px-3 py-2 text-xs text-muted">
                              {{ item.extra }}
                            </div>
                          </details>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div class="flex items-center justify-between gap-3">
                      <h4 class="text-lg font-semibold text-text">{{ t('trade.fills') }}</h4>
                      <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                        {{ fills.length }}
                      </span>
                    </div>

                    <AppEmptyState v-if="fills.length === 0" class="pt-6" :title="t('trade.noFills')" />

                    <div v-else class="mt-4 space-y-3">
                      <div
                        v-for="fill in fills"
                        :key="fill.id"
                        class="rounded-[1rem] border border-border/60 bg-surface/70 p-4"
                      >
                        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                          <div>
                            <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.price') }}</p>
                            <p class="mt-2 text-sm font-medium text-text">{{ formatNumber(fill.price) }}</p>
                          </div>
                          <div>
                            <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.quantity') }}</p>
                            <p class="mt-2 text-sm font-medium text-text">{{ formatNumber(fill.quantity) }}</p>
                          </div>
                          <div>
                            <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.fee') }}</p>
                            <p class="mt-2 text-sm font-medium text-text">{{ formatNumber(fill.fee) }}</p>
                          </div>
                          <div>
                            <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.feeCurrency') }}</p>
                            <p class="mt-2 text-sm font-medium text-text">{{ fill.feeCurrency || '--' }}</p>
                          </div>
                          <div>
                            <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.filledAt') }}</p>
                            <p class="mt-2 text-sm font-medium text-text">{{ formatDateTime(fill.filledAt) }}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </AppCard>

          <AppCard v-else class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
            <div class="rounded-[1.3rem] border border-dashed border-border/70 bg-surface-muted/35 px-6 py-12 text-center">
              <p class="text-sm font-medium text-text">{{ t('trade.selectOrderHint') }}</p>
              <p class="mt-2 text-sm text-muted">{{ t('trade.detailHint') }}</p>
            </div>
          </AppCard>
      </template>
    </div>
  </section>
</template>
