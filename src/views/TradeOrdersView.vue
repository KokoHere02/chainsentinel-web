<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { AppAlert, AppButton, AppCard, AppEmptyState, AppInput, AppLoadingState, AppSelect } from '../components/ui'
import {
  cancelTradeOrder,
  createTradeOrder,
  executeApi,
  getTradeOrderById,
  getTradeOrderFills,
  getTradeOrders,
  getTradeAccounts,
  refreshTradeOrder,
} from '../api'
import { useAppStore } from '../stores/app'

import type { TradeAccount, TradeOrder, TradeOrderFill } from '../types/domain'

const { t, locale } = useI18n()
const appStore = useAppStore()

const loading = ref(false)
const creating = ref(false)
const actingOrderId = ref<number | null>(null)
const accountOptionsLoaded = ref(false)
const accounts = ref<TradeAccount[]>([])
const orders = ref<TradeOrder[]>([])
const fills = ref<TradeOrderFill[]>([])
const selectedOrder = ref<TradeOrder | null>(null)
const selectedOrderLoading = ref(false)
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
  clientOrderId: '',
})

const accountOptions = computed(() => [
  { label: t('trade.selectAccount'), value: '' },
  ...accounts.value.map((item) => ({
    label: `${item.name} (#${item.id})`,
    value: String(item.id),
  })),
])
const sideOptions = computed(() => [
  { label: t('trade.sideBuy'), value: 'BUY' },
  { label: t('trade.sideSell'), value: 'SELL' },
])
const orderTypeOptions = computed(() => [
  { label: t('trade.orderTypeLimit'), value: 'LIMIT' },
  { label: t('trade.orderTypeMarket'), value: 'MARKET' },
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
        price,
        quantity,
        quoteAmount,
        clientOrderId: form.clientOrderId.trim() || null,
      }),
    fallbackMessage: t('trade.createOrderFailed'),
    onSuccess: async (data) => {
      appStore.pushToast(t('trade.createOrderSuccess'), 'success', 2200, t('toastSources.trade'))
      form.symbol = ''
      form.price = ''
      form.quantity = ''
      form.quoteAmount = ''
      form.clientOrderId = ''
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
  await fetchAccounts()
  await fetchOrders()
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
              {{ t('trade.ordersTitle') }}
            </h2>
            <p class="mt-3 text-sm leading-7 text-muted">
              {{ t('trade.ordersDescription') }}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-3 xl:min-w-[24rem]">
            <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/70 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalOrders') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ orders.length }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-sky-500/15 bg-sky-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-sky-600/80">{{ t('trade.activeOrders') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ activeOrderCount }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-rose-500/15 bg-rose-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-rose-600/80">{{ t('trade.failedOrders') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ failedOrderCount }}</p>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <div class="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)] xl:items-start">
      <div class="space-y-6 xl:sticky xl:top-24">
        <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.createOrder') }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ t('trade.createOrder') }}</h3>
            </div>
            <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
              {{ filledOrderCount }} {{ t('trade.filledOrders') }}
            </span>
          </div>

          <div class="mt-5 grid gap-3">
            <AppSelect v-if="accounts.length > 0" v-model="form.accountId" :options="accountOptions" :disabled="!accountOptionsLoaded" />
            <AppInput v-else v-model="form.accountId" type="number" :placeholder="t('trade.accountId')" />
            <AppInput v-model="form.symbol" :placeholder="t('trade.orderSymbolPlaceholder')" />
            <div class="grid gap-3 sm:grid-cols-2">
              <AppSelect v-model="form.side" :options="sideOptions" />
              <AppSelect v-model="form.orderType" :options="orderTypeOptions" />
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <AppInput v-model="form.quantity" type="number" :placeholder="t('trade.quantity')" />
              <AppInput v-model="form.price" type="number" :placeholder="t('trade.price')" />
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <AppInput v-model="form.quoteAmount" type="number" :placeholder="t('trade.quoteAmount')" />
              <AppInput v-model="form.clientOrderId" :placeholder="t('trade.clientOrderId')" />
            </div>
          </div>

          <div class="mt-5 flex flex-wrap gap-3">
            <AppButton :disabled="creating" @click="handleCreateOrder">
              {{ creating ? t('common.saving') : t('trade.createOrder') }}
            </AppButton>
          </div>
        </AppCard>

        <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('common.search') }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ t('trade.orderFilters') }}</h3>
            </div>
            <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
              {{ orders.length }} / {{ limit }}
            </span>
          </div>

          <div class="mt-5 grid gap-3">
            <AppSelect v-if="accounts.length > 0" v-model="accountFilter" :options="accountOptions" :disabled="!accountOptionsLoaded" />
            <AppInput v-else v-model="accountFilter" type="number" :placeholder="t('trade.accountId')" />
            <AppSelect v-model="statusFilter" :options="statusOptions" />
            <AppInput v-model="symbolFilter" :placeholder="t('trade.orderSymbolPlaceholder')" />
            <AppSelect v-model="limit" :options="[{ label: '50', value: '50' }, { label: '100', value: '100' }, { label: '200', value: '200' }]" />
          </div>

          <div class="mt-5 flex flex-wrap gap-3">
            <AppButton variant="secondary" :disabled="loading" @click="fetchOrders">{{ t('common.search') }}</AppButton>
          </div>
        </AppCard>
      </div>

      <div class="space-y-4">
        <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.orderFilters') }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ accountFilter ? selectedAccountName : t('common.total') }}</h3>
              <p class="mt-2 text-sm text-muted">
                {{ statusFilter || t('common.total') }} | {{ symbolFilter || '--' }}
              </p>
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
    </div>
  </section>
</template>
