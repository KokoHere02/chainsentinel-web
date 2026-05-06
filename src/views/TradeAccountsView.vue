<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { AppButton, AppCard, AppEmptyState, AppInput, AppLoadingState, AppSelect } from '../components/ui'
import {
  createTradeAccount,
  deleteTradeAccount,
  disableTradeAccount,
  enableTradeAccount,
  executeApi,
  getTradeAccounts,
  getTradeAccountsWsStatus,
  testTradeAccountConnectivity,
  updateTradeAccount,
} from '../api'
import { useAppStore } from '../stores/app'

import type { TradeAccount, TradeAccountPayload, TradeAccountWsStatus } from '../types/domain'

const { t, locale } = useI18n()
const appStore = useAppStore()

const loading = ref(false)
const saving = ref(false)
const togglingId = ref<number | null>(null)
const testingId = ref<number | null>(null)
const deletingId = ref<number | null>(null)
const keyword = ref('')
const enabledFilter = ref('')
const providerFilter = ref('')
const editingId = ref<number | null>(null)
const accounts = ref<TradeAccount[]>([])
const wsStatuses = ref<TradeAccountWsStatus[]>([])

const form = reactive({
  name: '',
  provider: 'OKX',
  accountType: 'API_KEY',
  envType: 'SIMULATED',
  apiKey: '',
  apiSecret: '',
  passphrase: '',
  enabled: true,
  remark: '',
})

const providerOptions = [
  { label: t('trade.providerOkx'), value: 'OKX' },
]
const enabledOptions = computed(() => [
  { label: t('common.total'), value: '' },
  { label: t('trade.enabled'), value: 'true' },
  { label: t('trade.disabled'), value: 'false' },
])
const envOptions = computed(() => [
  { label: t('trade.envSimulated'), value: 'SIMULATED' },
  { label: t('trade.envLive'), value: 'LIVE' },
])
const wsStatusMap = computed(() => {
  const map = new Map<number, TradeAccountWsStatus>()
  wsStatuses.value.forEach((item) => map.set(item.accountId, item))
  return map
})
const filteredAccounts = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return accounts.value.filter((item) => {
    if (enabledFilter.value) {
      const enabled = enabledFilter.value === 'true'
      if (item.enabled !== enabled) {
        return false
      }
    }

    if (providerFilter.value && item.provider !== providerFilter.value) {
      return false
    }

    if (!q) {
      return true
    }

    return [item.name, item.provider, item.envType, item.remark]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q))
  })
})

const connectedCount = computed(
  () => wsStatuses.value.filter((item) => item.connected && item.enabled).length,
)
const enabledCount = computed(() => accounts.value.filter((item) => item.enabled).length)
const liveCount = computed(() => accounts.value.filter((item) => item.envType === 'LIVE').length)
const simulatedCount = computed(() => accounts.value.filter((item) => item.envType !== 'LIVE').length)
const selectedEditingAccount = computed(() =>
  editingId.value ? accounts.value.find((item) => item.id === editingId.value) ?? null : null,
)

const formTitle = computed(() =>
  editingId.value ? t('trade.editAccount') : t('trade.createAccount'),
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

function resetForm() {
  editingId.value = null
  form.name = ''
  form.provider = 'OKX'
  form.accountType = 'API_KEY'
  form.envType = 'SIMULATED'
  form.apiKey = ''
  form.apiSecret = ''
  form.passphrase = ''
  form.enabled = true
  form.remark = ''
}

function startEdit(item: TradeAccount) {
  editingId.value = item.id
  form.name = item.name
  form.provider = item.provider
  form.accountType = item.accountType
  form.envType = item.envType
  form.apiKey = ''
  form.apiSecret = ''
  form.passphrase = ''
  form.enabled = item.enabled
  form.remark = item.remark || ''
}

function buildPayload(): TradeAccountPayload | null {
  if (!form.name.trim()) {
    appStore.pushToast(t('trade.validationAccountName'), 'error', 2800, t('toastSources.trade'))
    return null
  }

  if (!editingId.value && !form.apiKey.trim()) {
    appStore.pushToast(t('trade.validationApiKey'), 'error', 2800, t('toastSources.trade'))
    return null
  }

  if (!editingId.value && !form.apiSecret.trim()) {
    appStore.pushToast(t('trade.validationApiSecret'), 'error', 2800, t('toastSources.trade'))
    return null
  }

  if (!editingId.value && !form.passphrase.trim()) {
    appStore.pushToast(t('trade.validationPassphrase'), 'error', 2800, t('toastSources.trade'))
    return null
  }

  return {
    name: form.name.trim(),
    provider: form.provider,
    accountType: form.accountType,
    envType: form.envType,
    apiKey: form.apiKey.trim(),
    apiSecret: form.apiSecret.trim(),
    passphrase: form.passphrase.trim(),
    enabled: form.enabled,
    remark: form.remark.trim() || undefined,
  }
}

async function fetchAccounts() {
  loading.value = true

  await executeApi({
    request: async () => {
      const [accountList, statusList] = await Promise.all([
        getTradeAccounts({
          q: keyword.value.trim() || undefined,
          enabled: enabledFilter.value ? enabledFilter.value === 'true' : undefined,
          provider: providerFilter.value || undefined,
          limit: 200,
        }),
        getTradeAccountsWsStatus(),
      ])

      return { accountList, statusList }
    },
    fallbackMessage: t('trade.loadAccountsFailed'),
    onSuccess: ({ accountList, statusList }) => {
      accounts.value = accountList
      wsStatuses.value = statusList
    },
    onFinally: () => {
      loading.value = false
    },
  })
}

async function handleSubmit() {
  const payload = buildPayload()
  if (!payload) return

  saving.value = true

  await executeApi({
    request: () =>
      editingId.value
        ? updateTradeAccount(editingId.value, payload)
        : createTradeAccount(payload),
    fallbackMessage: t('trade.saveAccountFailed'),
    onSuccess: async () => {
      appStore.pushToast(
        editingId.value ? t('trade.updateAccountSuccess') : t('trade.createAccountSuccess'),
        'success',
        2400,
        t('toastSources.trade'),
      )
      resetForm()
      await fetchAccounts()
    },
    onFinally: () => {
      saving.value = false
    },
  })
}

async function handleToggle(item: TradeAccount) {
  togglingId.value = item.id

  await executeApi({
    request: () => (item.enabled ? disableTradeAccount(item.id) : enableTradeAccount(item.id)),
    fallbackMessage: t('trade.toggleAccountFailed'),
    onSuccess: async () => {
      appStore.pushToast(t('trade.toggleAccountSuccess'), 'success', 2200, t('toastSources.trade'))
      await fetchAccounts()
    },
    onFinally: () => {
      togglingId.value = null
    },
  })
}

async function handleConnectivity(item: TradeAccount) {
  testingId.value = item.id

  await executeApi({
    request: () => testTradeAccountConnectivity(item.id),
    fallbackMessage: t('trade.connectivityFailed'),
    onSuccess: (data) => {
      appStore.pushToast(
        `${t('trade.connectivitySuccess')} ${data.message || ''}`.trim(),
        data.success ? 'success' : 'info',
        2800,
        t('toastSources.trade'),
      )
    },
    onFinally: () => {
      testingId.value = null
    },
  })
}

async function handleDelete(item: TradeAccount) {
  if (!window.confirm(t('trade.deleteAccountConfirm'))) {
    return
  }

  deletingId.value = item.id

  await executeApi({
    request: () => deleteTradeAccount(item.id),
    fallbackMessage: t('trade.deleteAccountFailed'),
    onSuccess: async () => {
      appStore.pushToast(t('trade.deleteAccountSuccess'), 'success', 2200, t('toastSources.trade'))
      if (editingId.value === item.id) {
        resetForm()
      }
      await fetchAccounts()
    },
    onFinally: () => {
      deletingId.value = null
    },
  })
}

function getWsTone(item?: TradeAccountWsStatus) {
  if (!item) return 'border-border/60 bg-surface/70 text-muted'
  if (item.connected && item.loggedIn) return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
  return 'border-amber-500/25 bg-amber-500/10 text-amber-600'
}

function getAccountAccent(item: TradeAccount) {
  const wsState = wsStatusMap.value.get(item.id)
  if (wsState?.connected && wsState?.loggedIn) {
    return 'border-emerald-500/18 bg-[linear-gradient(180deg,rgba(16,185,129,0.08),rgba(255,255,255,0))]'
  }
  if (item.envType === 'LIVE') {
    return 'border-amber-500/18 bg-[linear-gradient(180deg,rgba(245,158,11,0.08),rgba(255,255,255,0))]'
  }
  return 'border-sky-500/14 bg-[linear-gradient(180deg,rgba(14,165,233,0.06),rgba(255,255,255,0))]'
}

onMounted(() => {
  void fetchAccounts()
})
</script>

<template>
  <section class="space-y-6 pb-10">
    <AppCard class="overflow-hidden">
      <div class="relative">
        <div class="pointer-events-none absolute inset-y-0 right-0 hidden w-2/5 bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.16),transparent_72%)] lg:block"></div>
        <div class="relative grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] xl:items-end">
          <div class="max-w-3xl">
            <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">
              {{ t('trade.accountEyebrow') }}
            </p>
            <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
              {{ t('trade.accountsTitle') }}
            </h2>
            <p class="mt-3 text-sm leading-7 text-muted">
              {{ t('trade.accountsDescription') }}
            </p>
            <div class="mt-5 flex flex-wrap gap-2">
              <span class="rounded-full border border-border/70 bg-surface/76 px-3 py-1 text-[11px] font-medium text-muted">
                OKX / API Key
              </span>
              <span class="rounded-full border border-emerald-500/18 bg-emerald-500/8 px-3 py-1 text-[11px] font-medium text-emerald-600">
                {{ t('trade.connectedAccounts') }} {{ connectedCount }}
              </span>
              <span class="rounded-full border border-amber-500/18 bg-amber-500/8 px-3 py-1 text-[11px] font-medium text-amber-600">
                {{ t('trade.envLive') }} {{ liveCount }}
              </span>
              <span class="rounded-full border border-sky-500/18 bg-sky-500/8 px-3 py-1 text-[11px] font-medium text-sky-600">
                {{ t('trade.envSimulated') }} {{ simulatedCount }}
              </span>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-2">
            <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/78 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalAccounts') }}</p>
              <p class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">{{ accounts.length }}</p>
              <p class="mt-2 text-xs text-muted">{{ filteredAccounts.length }} {{ t('common.items') }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-emerald-500/15 bg-[linear-gradient(180deg,rgba(16,185,129,0.10),rgba(16,185,129,0.03))] px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-emerald-600/80">{{ t('trade.enabledAccounts') }}</p>
              <p class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">{{ enabledCount }}</p>
              <p class="mt-2 text-xs text-emerald-700/70">{{ t('trade.connectedAccounts') }} {{ connectedCount }}</p>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <div class="grid gap-6 xl:grid-cols-[minmax(360px,0.86fr)_minmax(0,1.14fr)] xl:items-start">
      <div class="space-y-6">
        <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('common.search') }}</p>
              <h3 class="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text">{{ filteredAccounts.length }}</h3>
              <p class="mt-2 text-sm text-muted">{{ keyword || '--' }} | {{ providerFilter || t('common.total') }} | {{ enabledFilter || t('common.total') }}</p>
            </div>
            <div class="flex flex-wrap gap-3">
              <AppButton :disabled="loading" @click="fetchAccounts">{{ t('common.search') }}</AppButton>
              <AppButton variant="secondary" @click="resetForm">{{ t('trade.createAccount') }}</AppButton>
            </div>
          </div>

          <div class="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_180px_180px]">
            <AppInput v-model="keyword" :placeholder="t('trade.searchPlaceholder')" />
            <AppSelect v-model="enabledFilter" :options="enabledOptions" />
            <AppSelect v-model="providerFilter" :options="[{ label: t('common.total'), value: '' }, ...providerOptions]" />
          </div>
        </AppCard>

        <div v-if="loading" class="py-12">
          <AppLoadingState />
        </div>

        <AppEmptyState v-else-if="filteredAccounts.length === 0" :title="t('trade.noAccounts')" />

        <div v-else class="grid gap-4">
          <button
            v-for="item in filteredAccounts"
            :key="item.id"
            type="button"
            class="w-full rounded-[1.45rem] border p-5 text-left transition-all duration-200 hover:-translate-y-[1px] hover:shadow-[0_16px_36px_rgba(15,23,42,0.10)]"
            :class="[
              getAccountAccent(item),
              editingId === item.id ? 'ring-2 ring-primary/16 shadow-[0_18px_36px_rgba(15,23,42,0.12)]' : 'shadow-[0_10px_28px_rgba(15,23,42,0.06)]',
            ]"
            @click="startEdit(item)"
          >
            <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-full border border-border/70 bg-surface/80 px-3 py-1 text-[11px] font-medium text-muted">
                    {{ item.provider }}
                  </span>
                  <span class="rounded-full border border-border/70 bg-surface/80 px-3 py-1 text-[11px] font-medium text-muted">
                    {{ item.envType === 'LIVE' ? t('trade.envLive') : t('trade.envSimulated') }}
                  </span>
                  <span class="rounded-full border px-3 py-1 text-[11px] font-medium" :class="item.enabled ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600' : 'border-amber-500/20 bg-amber-500/10 text-amber-600'">
                    {{ item.enabled ? t('trade.enabled') : t('trade.disabled') }}
                  </span>
                  <span class="rounded-full border px-3 py-1 text-[11px] font-medium" :class="getWsTone(wsStatusMap.get(item.id))">
                    {{ wsStatusMap.get(item.id)?.connected ? t('trade.connected') : t('trade.disconnected') }}
                  </span>
                </div>

                <div class="mt-4 flex flex-wrap items-end gap-3">
                  <div class="min-w-0">
                    <p class="truncate text-xl font-semibold tracking-[-0.03em] text-text">{{ item.name }}</p>
                    <p class="mt-1 text-sm text-muted">#{{ item.id }} · {{ item.apiKeyMasked || '--' }}</p>
                  </div>
                  <span
                    class="rounded-full border px-3 py-1 text-[11px] font-medium"
                    :class="editingId === item.id ? 'border-primary/25 bg-primary/10 text-primary' : 'border-border/70 bg-surface/72 text-muted'"
                  >
                    {{ editingId === item.id ? t('trade.editAccount') : t('common.expand') }}
                  </span>
                </div>

                <div class="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
                  <div class="rounded-[1rem] border border-border/60 bg-surface/76 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.accountType') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ item.accountType }}</p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/76 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.remark') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ item.remark || '--' }}</p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/76 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.currentWsState') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">
                      {{ wsStatusMap.get(item.id)?.loggedIn ? `${t('trade.connected')} / login` : '--' }}
                    </p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/76 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.snapshotTime') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ formatDateTime(wsStatusMap.get(item.id)?.lastMessageAt) }}</p>
                  </div>
                </div>
              </div>

              <div class="grid shrink-0 gap-2 sm:grid-cols-2 lg:w-[14rem] lg:grid-cols-1" @click.stop>
                <AppButton variant="secondary" @click="startEdit(item)">{{ t('trade.editAccount') }}</AppButton>
                <AppButton variant="secondary" :disabled="testingId === item.id" @click="handleConnectivity(item)">
                  {{ testingId === item.id ? t('common.loading') : t('trade.testConnectivity') }}
                </AppButton>
                <AppButton variant="secondary" :disabled="togglingId === item.id" @click="handleToggle(item)">
                  {{ togglingId === item.id ? t('common.updating') : item.enabled ? t('trade.disabled') : t('trade.enabled') }}
                </AppButton>
                <AppButton variant="danger" :disabled="deletingId === item.id" @click="handleDelete(item)">
                  {{ deletingId === item.id ? t('common.deleting') : t('trade.deleteAccount') }}
                </AppButton>
              </div>
            </div>
          </button>
        </div>
      </div>

      <div class="xl:sticky xl:top-24">
        <AppCard class="overflow-hidden border-border/80 bg-surface/95 shadow-[0_16px_34px_rgba(15,23,42,0.08)]">
          <div class="flex flex-col gap-5">
            <div>
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ formTitle }}</p>
                  <h3 class="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text">{{ formTitle }}</h3>
                </div>
                <button
                  type="button"
                  class="rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-200"
                  :class="form.enabled ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/15' : 'border-amber-500/20 bg-amber-500/10 text-amber-600 hover:bg-amber-500/15'"
                  @click="form.enabled = !form.enabled"
                >
                  {{ form.enabled ? t('trade.enabled') : t('trade.disabled') }}
                </button>
              </div>
              <p class="mt-3 text-sm leading-6 text-muted">
                {{ selectedEditingAccount
                  ? `${selectedEditingAccount.name} · ${selectedEditingAccount.provider} · #${selectedEditingAccount.id}`
                  : t('trade.accountsDescription') }}
              </p>
            </div>

            <div class="grid gap-4 md:grid-cols-2">
              <div class="space-y-4 rounded-[1.3rem] border border-border/70 bg-surface-muted/45 p-4">
                <div>
                  <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('trade.name') }}</p>
                  <AppInput v-model="form.name" :placeholder="t('trade.name')" />
                </div>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('trade.providerFilter') }}</p>
                    <AppSelect v-model="form.provider" :options="providerOptions" />
                  </div>
                  <div>
                    <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('trade.envType') }}</p>
                    <AppSelect v-model="form.envType" :options="envOptions" />
                  </div>
                </div>
                <div>
                  <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('trade.accountType') }}</p>
                  <AppSelect v-model="form.accountType" :options="[{ label: t('trade.accountTypeApiKey'), value: 'API_KEY' }]" />
                </div>
                <div>
                  <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('trade.remark') }}</p>
                  <AppInput v-model="form.remark" :placeholder="t('trade.remark')" />
                </div>
              </div>

              <div class="space-y-4 rounded-[1.3rem] border border-border/70 bg-surface-muted/45 p-4">
                <div>
                  <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('trade.apiKey') }}</p>
                  <AppInput v-model="form.apiKey" :placeholder="t('trade.apiKey')" />
                </div>
                <div>
                  <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('trade.apiSecret') }}</p>
                  <AppInput v-model="form.apiSecret" type="password" :placeholder="t('trade.apiSecret')" />
                </div>
                <div>
                  <p class="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">{{ t('trade.passphrase') }}</p>
                  <AppInput v-model="form.passphrase" type="password" :placeholder="t('trade.passphrase')" />
                </div>
                <div class="rounded-[1rem] border border-dashed border-border/70 bg-surface/82 px-4 py-4">
                  <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.wsStatus') }}</p>
                  <p class="mt-2 text-sm font-medium text-text">
                    {{ selectedEditingAccount ? (wsStatusMap.get(selectedEditingAccount.id)?.connected ? t('trade.connected') : t('trade.disconnected')) : '--' }}
                  </p>
                  <p class="mt-1 text-xs text-muted">
                    {{ selectedEditingAccount ? formatDateTime(wsStatusMap.get(selectedEditingAccount.id)?.lastMessageAt) : '--' }}
                  </p>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap gap-3">
              <AppButton :disabled="saving" @click="handleSubmit">
                {{ saving ? t('common.saving') : t('trade.saveAccount') }}
              </AppButton>
              <AppButton variant="secondary" @click="resetForm">{{ t('common.reset') }}</AppButton>
            </div>
          </div>
        </AppCard>
      </div>
    </div>
  </section>
</template>
