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

const providerOptions = [{ label: t('trade.providerOkx'), value: 'OKX' }]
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
      if (item.enabled !== enabled) return false
    }

    if (providerFilter.value && item.provider !== providerFilter.value) return false
    if (!q) return true

    return [item.name, item.provider, item.envType, item.remark]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q))
  })
})

const connectedCount = computed(() => wsStatuses.value.filter((item) => item.connected && item.enabled).length)
const enabledCount = computed(() => accounts.value.filter((item) => item.enabled).length)
const disabledCount = computed(() => Math.max(0, accounts.value.length - enabledCount.value))
const selectedEditingAccount = computed(() =>
  editingId.value ? accounts.value.find((item) => item.id === editingId.value) ?? null : null,
)
const wsCoverageText = computed(() => (enabledCount.value === 0 ? '--' : `${connectedCount.value}/${enabledCount.value}`))
const formTitle = computed(() => (editingId.value ? t('trade.editAccount') : t('trade.createAccount')))
const formDescription = computed(() =>
  selectedEditingAccount.value
    ? `${selectedEditingAccount.value.name} / ${selectedEditingAccount.value.provider} / #${selectedEditingAccount.value.id}`
    : t('trade.accountsDescription'),
)
const credentialHint = computed(() =>
  editingId.value ? t('trade.credentialsEditHint') : t('trade.credentialsCreateHint'),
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

function getWsTone(item?: TradeAccountWsStatus) {
  if (!item) return 'border-border/60 bg-surface/70 text-muted'
  if (item.connected && item.loggedIn) return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
  return 'border-amber-500/25 bg-amber-500/10 text-amber-600'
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

function getConnectivityLabel(item?: TradeAccountWsStatus) {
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
  <section class="space-y-8 pb-10">
    <AppCard class="overflow-hidden border-border/80 bg-surface/96 shadow-[0_8px_20px_rgba(15,23,42,0.05)]">
      <div class="p-5 sm:p-6">
        <div class="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div class="max-w-2xl">
            <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">{{ t('trade.accountEyebrow') }}</p>
            <h2 class="mt-2 text-2xl font-semibold tracking-[-0.04em] text-text sm:text-3xl">{{ t('trade.accountsTitle') }}</h2>
            <p class="mt-2 text-sm leading-6 text-muted">{{ t('trade.accountsDescription') }}</p>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div class="rounded-[0.95rem] border border-border/70 bg-surface px-4 py-3">
              <p class="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('trade.totalAccounts') }}</p>
              <p class="mt-2 text-2xl font-semibold tracking-[-0.04em] text-text">{{ accounts.length }}</p>
            </div>
            <div class="rounded-[0.95rem] border border-border/70 bg-surface px-4 py-3">
              <p class="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700/80 dark:text-emerald-300/80">{{ t('trade.connectedAccounts') }}</p>
              <p class="mt-2 text-2xl font-semibold tracking-[-0.04em] text-text">{{ wsCoverageText }}</p>
            </div>
            <div class="rounded-[0.95rem] border border-border/70 bg-surface px-4 py-3">
              <p class="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('trade.enabledAccounts') }}</p>
              <p class="mt-2 text-2xl font-semibold tracking-[-0.04em] text-text">{{ enabledCount }}</p>
            </div>
            <div class="rounded-[0.95rem] border border-border/70 bg-surface px-4 py-3">
              <p class="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('trade.disabled') }}</p>
              <p class="mt-2 text-2xl font-semibold tracking-[-0.04em] text-text">{{ disabledCount }}</p>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <div class="space-y-6">
      <AppCard class="border-border/80 bg-surface shadow-[0_6px_16px_rgba(15,23,42,0.04)]">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div class="min-w-0 flex-1">
            <div class="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_180px_180px]">
              <AppInput v-model="keyword" :placeholder="t('trade.searchPlaceholder')" />
              <AppSelect v-model="enabledFilter" :options="enabledOptions" />
              <AppSelect v-model="providerFilter" :options="[{ label: t('common.total'), value: '' }, ...providerOptions]" />
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <span class="rounded-full border border-border/70 bg-surface-muted/50 px-3 py-1 text-[11px] font-semibold text-muted">
              {{ filteredAccounts.length }} {{ t('common.items') }}
            </span>
            <AppButton :disabled="loading" @click="fetchAccounts">{{ t('trade.refreshData') }}</AppButton>
            <AppButton variant="secondary" @click="openCreateDrawer">{{ t('trade.createAccount') }}</AppButton>
          </div>
        </div>
      </AppCard>

      <div v-if="loading" class="py-12">
        <AppLoadingState />
      </div>

      <AppEmptyState v-else-if="filteredAccounts.length === 0" :title="t('trade.noAccounts')" />

      <div v-else class="overflow-hidden rounded-[1rem] border border-border/80 bg-surface shadow-[0_6px_16px_rgba(15,23,42,0.04)]">
        <div class="hidden border-b border-border/70 bg-surface-muted/55 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted lg:grid lg:grid-cols-[minmax(180px,1.2fr)_110px_110px_110px_130px_170px_290px] lg:gap-3">
          <span>{{ t('trade.name') }}</span>
          <span>{{ t('trade.providerFilter') }}</span>
          <span>{{ t('trade.envType') }}</span>
          <span>{{ t('trade.enabled') }}</span>
          <span>{{ t('trade.wsStatus') }}</span>
          <span>{{ t('trade.snapshotTime') }}</span>
          <span class="text-right">{{ t('alerts.action') }}</span>
        </div>

        <button
          v-for="item in filteredAccounts"
          :key="item.id"
          type="button"
          class="group block w-full border-b border-border/60 px-4 py-3 text-left transition-colors duration-200 last:border-b-0 hover:bg-surface-muted/28"
          :class="editingId === item.id && drawerOpen ? 'bg-primary/5' : ''"
          @click="startEdit(item)"
        >
          <div class="grid gap-3 lg:grid-cols-[minmax(180px,1.2fr)_110px_110px_110px_130px_170px_290px] lg:items-center lg:gap-3">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <p class="truncate text-sm font-semibold text-text">{{ item.name }}</p>
                <span class="rounded-full border border-border/70 bg-surface/86 px-2 py-0.5 text-[10px] font-semibold text-muted">#{{ item.id }}</span>
              </div>
              <p class="mt-1 truncate text-xs text-muted">{{ item.apiKeyMasked || '--' }}</p>
            </div>

            <div class="text-sm text-text">{{ item.provider }}</div>

            <div>
              <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold" :class="getEnvTone(item.envType)">
                {{ item.envType === 'LIVE' ? t('trade.envLive') : t('trade.envSimulated') }}
              </span>
            </div>

            <div>
              <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold" :class="getEnabledTone(item.enabled)">
                {{ item.enabled ? t('trade.enabled') : t('trade.disabled') }}
              </span>
            </div>

            <div>
              <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold" :class="getWsTone(wsStatusMap.get(item.id))">
                {{ getConnectivityLabel(wsStatusMap.get(item.id)) }}
              </span>
            </div>

            <div class="text-sm text-text">{{ formatDateTime(wsStatusMap.get(item.id)?.lastMessageAt) }}</div>

            <div class="grid gap-2 sm:grid-cols-3 lg:grid-cols-3" @click.stop>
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
          </div>
        </button>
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
          class="pointer-events-auto absolute inset-x-0 bottom-0 top-0 flex w-full flex-col border-l border-border/80 bg-surface p-4 shadow-soft sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-[min(84vh,760px)] sm:w-[min(680px,calc(100vw-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[1.2rem] sm:border"
        >
          <div class="flex h-full min-h-0 flex-col">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ formTitle }}</p>
                <p class="mt-1 text-xs text-muted">{{ formDescription }}</p>
              </div>
              <AppButton variant="secondary" size="sm" @click="closeDrawer">{{ t('common.cancel') }}</AppButton>
            </div>

            <div class="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
              <div class="space-y-3">
                <section class="rounded-[1rem] border border-border/70 bg-surface-muted/40 p-4">
                  <div class="mb-3">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('trade.accountEyebrow') }}</p>
                    <h4 class="mt-1 text-base font-semibold text-text">{{ t('trade.basicInfoTitle') }}</h4>
                    <p class="mt-1 text-xs text-muted">{{ t('trade.basicInfoHint') }}</p>
                  </div>

                  <div class="grid gap-3">
                    <div class="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                      <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.name') }}</p>
                      <AppInput v-model="form.name" :placeholder="t('trade.name')" />
                    </div>
                    <div class="grid gap-3 sm:grid-cols-2">
                      <div class="grid gap-2">
                        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.providerFilter') }}</p>
                        <AppSelect v-model="form.provider" :options="providerOptions" />
                      </div>
                      <div class="grid gap-2">
                        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.envType') }}</p>
                        <AppSelect v-model="form.envType" :options="envOptions" />
                      </div>
                    </div>
                    <div class="grid gap-3 sm:grid-cols-2">
                      <div class="grid gap-2">
                        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.accountType') }}</p>
                        <AppSelect v-model="form.accountType" :options="[{ label: t('trade.accountTypeApiKey'), value: 'API_KEY' }]" />
                      </div>
                      <div class="grid gap-2">
                        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.enabled') }}</p>
                        <button
                          type="button"
                          class="flex h-[44px] w-full items-center justify-between rounded-[0.8rem] border px-3 text-sm font-medium transition-colors"
                          :class="getEnabledTone(form.enabled)"
                          @click="form.enabled = !form.enabled"
                        >
                          <span>{{ form.enabled ? t('trade.enabled') : t('trade.disabled') }}</span>
                          <span class="text-xs opacity-80">{{ form.enabled ? t('trade.switchOn') : t('trade.switchOff') }}</span>
                        </button>
                      </div>
                    </div>
                    <div class="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                      <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.remark') }}</p>
                      <AppInput v-model="form.remark" :placeholder="t('trade.remark')" />
                    </div>
                  </div>
                </section>

                <section class="rounded-[1rem] border border-border/70 bg-surface-muted/40 p-4">
                  <div class="mb-3">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ t('trade.credentialsEyebrow') }}</p>
                    <h4 class="mt-1 text-base font-semibold text-text">{{ t('trade.credentialsTitle') }}</h4>
                    <p class="mt-1 text-xs text-muted">{{ credentialHint }}</p>
                  </div>

                  <div class="grid gap-3">
                    <div class="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                      <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.apiKey') }}</p>
                      <AppInput v-model="form.apiKey" :placeholder="t('trade.apiKey')" />
                    </div>
                    <div class="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                      <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.apiSecret') }}</p>
                      <AppInput v-model="form.apiSecret" type="password" :placeholder="t('trade.apiSecret')" />
                    </div>
                    <div class="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                      <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('trade.passphrase') }}</p>
                      <AppInput v-model="form.passphrase" type="password" :placeholder="t('trade.passphrase')" />
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <div class="mt-4 border-t border-border/70 pt-3">
              <div class="flex items-center justify-between gap-3">
                <p class="text-xs text-muted">
                  {{ editingId ? t('trade.editAccount') : t('trade.createAccount') }}
                </p>
                <div class="flex gap-2">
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
