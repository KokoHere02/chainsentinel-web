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
import { formatDateTime as formatDateTimeValue } from '../utils/formatters'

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
const drawerOpen = ref(false)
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

const providerOptions = computed(() => [{ label: t('trade.providerOkx'), value: 'OKX' }])
const enabledOptions = computed(() => [
  { label: t('common.total'), value: '' },
  { label: t('trade.enabled'), value: 'true' },
  { label: t('trade.disabled'), value: 'false' },
])
const envOptions = computed(() => [
  { label: t('trade.envSimulated'), value: 'SIMULATED' },
  { label: t('trade.envLive'), value: 'LIVE' },
])
const providerFilterOptions = computed(() => [{ label: t('common.total'), value: '' }, ...providerOptions.value])

const wsStatusMap = computed(() => {
  const map = new Map<number, TradeAccountWsStatus>()
  wsStatuses.value.forEach((item) => map.set(item.accountId, item))
  return map
})
const filteredAccounts = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return accounts.value.filter((item) => {
    if (enabledFilter.value && item.enabled !== (enabledFilter.value === 'true')) return false
    if (providerFilter.value && item.provider !== providerFilter.value) return false
    if (!q) return true

    return [item.name, item.provider, item.envType, item.remark, item.apiKeyMasked]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q))
  })
})
const selectedAccount = computed(() =>
  editingId.value ? accounts.value.find((item) => item.id === editingId.value) ?? null : null,
)
const selectedWsStatus = computed(() =>
  selectedAccount.value ? wsStatusMap.value.get(selectedAccount.value.id) ?? null : null,
)
const connectedCount = computed(() => wsStatuses.value.filter((item) => item.enabled && item.connected).length)
const enabledCount = computed(() => accounts.value.filter((item) => item.enabled).length)
const disabledCount = computed(() => Math.max(0, accounts.value.length - enabledCount.value))
const wsCoverageText = computed(() => (enabledCount.value === 0 ? '--' : `${connectedCount.value}/${enabledCount.value}`))
const formTitle = computed(() => (editingId.value ? t('trade.editAccount') : t('trade.createAccount')))
const formDescription = computed(() =>
  selectedAccount.value
    ? `${selectedAccount.value.name} / ${selectedAccount.value.provider} / #${selectedAccount.value.id}`
    : t('trade.accountsDescription'),
)
const credentialHint = computed(() =>
  editingId.value ? t('trade.credentialsEditHint') : t('trade.credentialsCreateHint'),
)
const accountMetrics = computed(() => [
  { label: t('trade.totalAccounts'), value: accounts.value.length, tone: 'border-border/70 bg-surface text-muted' },
  { label: t('trade.enabledAccounts'), value: enabledCount.value, tone: 'border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300' },
  { label: t('trade.disabled'), value: disabledCount.value, tone: 'border-border/70 bg-surface text-muted' },
  { label: t('trade.connectedAccounts'), value: wsCoverageText.value, tone: 'border-sky-500/20 bg-sky-500/5 text-sky-700 dark:text-sky-300' },
])

function formatDateTime(value?: string | null) {
  return formatDateTimeValue(value, { locale: locale.value, hour12: false })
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

function openCreateDrawer() {
  resetForm()
  drawerOpen.value = true
}

function closeDrawer() {
  drawerOpen.value = false
  resetForm()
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
  drawerOpen.value = true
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
    request: () => (editingId.value ? updateTradeAccount(editingId.value, payload) : createTradeAccount(payload)),
    fallbackMessage: t('trade.saveAccountFailed'),
    onSuccess: async () => {
      appStore.pushToast(
        editingId.value ? t('trade.updateAccountSuccess') : t('trade.createAccountSuccess'),
        'success',
        2400,
        t('toastSources.trade'),
      )
      drawerOpen.value = false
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
  if (!window.confirm(t('trade.deleteAccountConfirm'))) return

  deletingId.value = item.id

  await executeApi({
    request: () => deleteTradeAccount(item.id),
    fallbackMessage: t('trade.deleteAccountFailed'),
    onSuccess: async () => {
      appStore.pushToast(t('trade.deleteAccountSuccess'), 'success', 2200, t('toastSources.trade'))
      if (editingId.value === item.id) closeDrawer()
      await fetchAccounts()
    },
    onFinally: () => {
      deletingId.value = null
    },
  })
}

function clearFilters() {
  keyword.value = ''
  enabledFilter.value = ''
  providerFilter.value = ''
  void fetchAccounts()
}

function getWsTone(item?: TradeAccountWsStatus | null) {
  if (!item) return 'border-border/60 bg-surface/70 text-muted'
  if (item.connected && item.loggedIn) return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
  if (item.connected) return 'border-amber-500/25 bg-amber-500/10 text-amber-600'
  return 'border-rose-500/20 bg-rose-500/10 text-rose-600'
}

function getEnvTone(envType: TradeAccount['envType']) {
  return envType === 'LIVE'
    ? 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    : 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300'
}

function getEnabledTone(enabled?: boolean) {
  return enabled
    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : 'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300'
}

function getConnectivityLabel(item?: TradeAccountWsStatus | null) {
  if (!item) return '--'
  if (item.connected && item.loggedIn) return `${t('trade.connected')} / login`
  if (item.connected) return `${t('trade.connected')} / ws`
  return t('trade.disconnected')
}

onMounted(() => {
  void fetchAccounts()
})
</script>

<template>
  <section class="space-y-5 pb-10">
    <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('trade.accountEyebrow') }}</p>
        <h2 class="mt-2 text-2xl font-semibold tracking-[-0.02em] text-text">{{ t('trade.accountsTitle') }}</h2>
        <p class="mt-2 max-w-3xl text-sm leading-6 text-muted">{{ t('trade.accountsDescription') }}</p>
      </div>
      <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
        <span
          v-for="metric in accountMetrics"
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
            <div class="flex items-center justify-between gap-3">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('common.search') }}</p>
              <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                {{ filteredAccounts.length }} / {{ accounts.length }}
              </span>
            </div>

            <div class="space-y-3">
              <AppInput v-model="keyword" :placeholder="t('trade.searchPlaceholder')" />
              <AppSelect v-model="enabledFilter" :options="enabledOptions" />
              <AppSelect v-model="providerFilter" :options="providerFilterOptions" />
            </div>

            <div class="grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
              <AppButton :disabled="loading" @click="fetchAccounts">{{ t('common.search') }}</AppButton>
              <AppButton variant="secondary" :disabled="loading" @click="clearFilters">{{ t('common.clear') }}</AppButton>
              <AppButton variant="accent" @click="openCreateDrawer">{{ t('trade.createAccount') }}</AppButton>
            </div>
          </div>
        </AppCard>

        <AppCard class="overflow-hidden">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.currentWsState') }}</p>
              <h3 class="mt-2 text-lg font-semibold text-text">
                {{ selectedAccount?.name || t('trade.selectedAccount') }}
              </h3>
            </div>
            <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getWsTone(selectedWsStatus)">
              {{ getConnectivityLabel(selectedWsStatus) }}
            </span>
          </div>

          <div class="mt-4 grid gap-3">
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.wsOrderSubscription') }}</p>
              <p class="mt-2 text-sm font-medium text-text">
                {{ selectedWsStatus?.orderSubscribed ? t('trade.yes') : t('trade.no') }}
              </p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.wsAssetSubscription') }}</p>
              <p class="mt-2 text-sm font-medium text-text">
                {{ selectedWsStatus?.assetSubscribed ? t('trade.yes') : t('trade.no') }}
              </p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.snapshotTime') }}</p>
              <p class="mt-2 text-sm font-medium text-text">{{ formatDateTime(selectedWsStatus?.lastMessageAt) }}</p>
            </div>
          </div>
        </AppCard>
      </div>

      <div class="min-w-0 space-y-6">
        <div v-if="loading" class="py-12">
          <AppLoadingState />
        </div>

        <AppEmptyState v-else-if="filteredAccounts.length === 0" :title="t('trade.noAccounts')" />

        <AppCard v-else :padded="false" class="overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full min-w-[1060px] table-fixed text-left">
              <thead class="sticky top-0 z-[1]">
                <tr class="border-b border-border/70 bg-surface text-[11px] uppercase tracking-wide text-muted shadow-[0_1px_0_rgba(148,163,184,0.14)]">
                  <th class="px-4 py-3">{{ t('trade.name') }}</th>
                  <th class="px-4 py-3">{{ t('trade.providerFilter') }}</th>
                  <th class="px-4 py-3">{{ t('trade.envType') }}</th>
                  <th class="px-4 py-3">{{ t('trade.enabled') }}</th>
                  <th class="px-4 py-3">{{ t('trade.wsStatus') }}</th>
                  <th class="px-4 py-3 text-right">{{ t('trade.snapshotTime') }}</th>
                  <th class="px-4 py-3 text-right">{{ t('common.edit') }}</th>
                </tr>
              </thead>
              <tbody class="text-sm">
                <tr
                  v-for="item in filteredAccounts"
                  :key="item.id"
                  class="cursor-pointer border-b border-border/50 transition-colors duration-200 last:border-0 hover:bg-surface-muted/35"
                  :class="editingId === item.id && drawerOpen ? 'bg-primary/5' : ''"
                  @click="startEdit(item)"
                >
                  <td class="px-4 py-4">
                    <div class="min-w-0">
                      <div class="flex min-w-0 items-center gap-2">
                        <p class="truncate font-semibold text-text">{{ item.name }}</p>
                        <span class="rounded-full border border-border/70 bg-surface/86 px-2 py-0.5 text-[10px] font-semibold text-muted">
                          #{{ item.id }}
                        </span>
                      </div>
                      <p class="mt-1 truncate text-xs text-muted">{{ item.apiKeyMasked || '--' }}</p>
                    </div>
                  </td>
                  <td class="px-4 py-4 text-text">{{ item.provider }}</td>
                  <td class="px-4 py-4">
                    <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getEnvTone(item.envType)">
                      {{ item.envType === 'LIVE' ? t('trade.envLive') : t('trade.envSimulated') }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getEnabledTone(item.enabled)">
                      {{ item.enabled ? t('trade.enabled') : t('trade.disabled') }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getWsTone(wsStatusMap.get(item.id))">
                      {{ getConnectivityLabel(wsStatusMap.get(item.id)) }}
                    </span>
                  </td>
                  <td class="px-4 py-4 text-right text-muted">{{ formatDateTime(wsStatusMap.get(item.id)?.lastMessageAt) }}</td>
                  <td class="px-4 py-4">
                    <div class="flex justify-end gap-2" @click.stop>
                      <AppButton size="sm" variant="secondary" :disabled="testingId === item.id" @click="handleConnectivity(item)">
                        {{ testingId === item.id ? t('common.loading') : t('trade.testConnectivity') }}
                      </AppButton>
                      <AppButton size="sm" variant="secondary" :disabled="togglingId === item.id" @click="handleToggle(item)">
                        {{ togglingId === item.id ? t('common.updating') : item.enabled ? t('trade.disabled') : t('trade.enabled') }}
                      </AppButton>
                      <AppButton size="sm" variant="danger" :disabled="deletingId === item.id" @click="handleDelete(item)">
                        {{ deletingId === item.id ? t('common.deleting') : t('trade.deleteAccount') }}
                      </AppButton>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </AppCard>
      </div>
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
          v-if="drawerOpen"
          class="pointer-events-auto absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]"
          @click="closeDrawer"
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
          v-if="drawerOpen"
          class="pointer-events-auto absolute inset-x-0 bottom-0 top-0 flex w-full flex-col border-l border-border/80 bg-surface p-4 shadow-soft sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-[min(84vh,760px)] sm:w-[min(720px,calc(100vw-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[1.2rem] sm:border"
        >
          <div class="flex h-full min-h-0 flex-col">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ formTitle }}</p>
                <p class="mt-1 truncate text-xs text-muted">{{ formDescription }}</p>
              </div>
              <AppButton variant="secondary" size="sm" @click="closeDrawer">{{ t('common.close') }}</AppButton>
            </div>

            <div class="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
              <div class="space-y-4">
                <section class="rounded-[1rem] border border-border/70 bg-surface-muted/40 p-4">
                  <div class="mb-4">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('trade.accountEyebrow') }}</p>
                    <h4 class="mt-1 text-base font-semibold text-text">{{ t('trade.basicInfoTitle') }}</h4>
                    <p class="mt-1 text-xs text-muted">{{ t('trade.basicInfoHint') }}</p>
                  </div>

                  <div class="grid gap-3 sm:grid-cols-2">
                    <label class="grid gap-2 sm:col-span-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.name') }}</span>
                      <AppInput v-model="form.name" :placeholder="t('trade.name')" />
                    </label>
                    <label class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.providerFilter') }}</span>
                      <AppSelect v-model="form.provider" :options="providerOptions" />
                    </label>
                    <label class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.envType') }}</span>
                      <AppSelect v-model="form.envType" :options="envOptions" />
                    </label>
                    <label class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.accountType') }}</span>
                      <AppSelect v-model="form.accountType" :options="[{ label: t('trade.accountTypeApiKey'), value: 'API_KEY' }]" />
                    </label>
                    <div class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.enabled') }}</span>
                      <button
                        type="button"
                        class="flex h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border px-3 text-sm font-medium transition-colors duration-200"
                        :class="getEnabledTone(form.enabled)"
                        @click="form.enabled = !form.enabled"
                      >
                        <span>{{ form.enabled ? t('trade.enabled') : t('trade.disabled') }}</span>
                        <span class="text-xs opacity-80">{{ form.enabled ? t('trade.switchOn') : t('trade.switchOff') }}</span>
                      </button>
                    </div>
                    <label class="grid gap-2 sm:col-span-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.remark') }}</span>
                      <AppInput v-model="form.remark" :placeholder="t('trade.remark')" />
                    </label>
                  </div>
                </section>

                <section class="rounded-[1rem] border border-border/70 bg-surface-muted/40 p-4">
                  <div class="mb-4">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('trade.credentialsEyebrow') }}</p>
                    <h4 class="mt-1 text-base font-semibold text-text">{{ t('trade.credentialsTitle') }}</h4>
                    <p class="mt-1 text-xs text-muted">{{ credentialHint }}</p>
                  </div>

                  <div class="grid gap-3">
                    <label class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.apiKey') }}</span>
                      <AppInput v-model="form.apiKey" :placeholder="t('trade.apiKey')" />
                    </label>
                    <label class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.apiSecret') }}</span>
                      <AppInput v-model="form.apiSecret" type="password" :placeholder="t('trade.apiSecret')" />
                    </label>
                    <label class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.passphrase') }}</span>
                      <AppInput v-model="form.passphrase" type="password" :placeholder="t('trade.passphrase')" />
                    </label>
                  </div>
                </section>
              </div>
            </div>

            <div class="mt-4 border-t border-border/70 pt-3">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p class="text-xs text-muted">{{ formTitle }}</p>
                <div class="flex gap-2 sm:justify-end">
                  <AppButton variant="secondary" :disabled="saving" @click="closeDrawer">{{ t('common.cancel') }}</AppButton>
                  <AppButton :disabled="saving" @click="handleSubmit">{{ saving ? t('common.saving') : t('trade.saveAccount') }}</AppButton>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </Transition>
    </div>
  </section>
</template>
