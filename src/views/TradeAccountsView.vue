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

onMounted(() => {
  void fetchAccounts()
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
              {{ t('trade.accountsTitle') }}
            </h2>
            <p class="mt-3 text-sm leading-7 text-muted">
              {{ t('trade.accountsDescription') }}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-3 xl:min-w-[24rem]">
            <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/70 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalAccounts') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ accounts.length }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-emerald-500/15 bg-emerald-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-emerald-600/80">{{ t('trade.enabledAccounts') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ accounts.filter((item) => item.enabled).length }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-sky-500/15 bg-sky-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-sky-600/80">{{ t('trade.connectedAccounts') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ connectedCount }}</p>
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
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('common.search') }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ t('trade.searchPlaceholder') }}</h3>
            </div>
            <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
              {{ filteredAccounts.length }} / {{ accounts.length }}
            </span>
          </div>

          <div class="mt-5 grid gap-3">
            <AppInput v-model="keyword" :placeholder="t('trade.searchPlaceholder')" />
            <AppSelect v-model="enabledFilter" :options="enabledOptions" />
            <AppSelect v-model="providerFilter" :options="[{ label: t('common.total'), value: '' }, ...providerOptions]" />
          </div>

          <div class="mt-5 flex flex-wrap gap-3">
            <AppButton :disabled="loading" @click="fetchAccounts">{{ t('common.search') }}</AppButton>
            <AppButton variant="secondary" @click="resetForm">{{ t('trade.createAccount') }}</AppButton>
          </div>
        </AppCard>

        <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ formTitle }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ formTitle }}</h3>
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

          <div class="mt-5 grid gap-3">
            <AppInput v-model="form.name" :placeholder="t('trade.name')" />
            <div class="grid gap-3 sm:grid-cols-2">
              <AppSelect v-model="form.provider" :options="providerOptions" />
              <AppSelect v-model="form.envType" :options="envOptions" />
            </div>
            <AppSelect v-model="form.accountType" :options="[{ label: t('trade.accountTypeApiKey'), value: 'API_KEY' }]" />
            <AppInput v-model="form.apiKey" :placeholder="t('trade.apiKey')" />
            <AppInput v-model="form.apiSecret" type="password" :placeholder="t('trade.apiSecret')" />
            <AppInput v-model="form.passphrase" type="password" :placeholder="t('trade.passphrase')" />
            <AppInput v-model="form.remark" :placeholder="t('trade.remark')" />
          </div>

          <div class="mt-5 flex flex-wrap gap-3">
            <AppButton :disabled="saving" @click="handleSubmit">
              {{ saving ? t('common.saving') : t('trade.saveAccount') }}
            </AppButton>
            <AppButton variant="secondary" @click="resetForm">{{ t('common.reset') }}</AppButton>
          </div>
        </AppCard>
      </div>

      <div class="space-y-4">
        <AppCard class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center">
            <div>
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('trade.totalAccounts') }}</p>
              <h3 class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text">{{ filteredAccounts.length }}</h3>
              <p class="mt-2 text-sm text-muted">{{ keyword || '--' }} | {{ providerFilter || t('common.total') }}</p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.enabledAccounts') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ filteredAccounts.filter((item) => item.enabled).length }}</p>
            </div>
            <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.connectedAccounts') }}</p>
              <p class="mt-2 text-lg font-semibold text-text">{{ connectedCount }}</p>
            </div>
          </div>
        </AppCard>

        <div v-if="loading" class="py-12">
          <AppLoadingState />
        </div>

        <AppEmptyState v-else-if="filteredAccounts.length === 0" :title="t('trade.noAccounts')" />

        <template v-else>
          <AppCard
            v-for="item in filteredAccounts"
            :key="item.id"
            class="overflow-hidden border-border/80 bg-surface/92 shadow-[0_12px_28px_rgba(15,23,42,0.06)]"
          >
            <div class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div class="min-w-0 flex-1 space-y-4">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                    {{ item.provider }}
                  </span>
                  <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-[11px] font-medium text-muted">
                    {{ item.envType === 'LIVE' ? t('trade.envLive') : t('trade.envSimulated') }}
                  </span>
                  <span class="rounded-full border px-3 py-1 text-[11px] font-medium" :class="item.enabled ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600' : 'border-amber-500/20 bg-amber-500/10 text-amber-600'">
                    {{ item.enabled ? t('trade.enabled') : t('trade.disabled') }}
                  </span>
                  <span class="rounded-full border px-3 py-1 text-[11px] font-medium" :class="getWsTone(wsStatusMap.get(item.id))">
                    {{ wsStatusMap.get(item.id)?.connected ? t('trade.connected') : t('trade.disconnected') }}
                  </span>
                </div>

                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="text-lg font-semibold text-text">{{ item.name }}</p>
                    <span class="text-sm text-muted">#{{ item.id }}</span>
                  </div>
                  <p class="mt-1 text-sm text-muted">{{ item.apiKeyMasked || '--' }}</p>
                </div>

                <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.accountType') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ item.accountType }}</p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.remark') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ item.remark || '--' }}</p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.currentWsState') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">
                      {{ wsStatusMap.get(item.id)?.loggedIn ? `${t('trade.connected')} / login` : '--' }}
                    </p>
                  </div>
                  <div class="rounded-[1rem] border border-border/60 bg-surface/70 px-4 py-3">
                    <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('trade.snapshotTime') }}</p>
                    <p class="mt-2 text-sm font-medium text-text">{{ formatDateTime(wsStatusMap.get(item.id)?.lastMessageAt) }}</p>
                  </div>
                </div>
              </div>

              <div class="flex shrink-0 flex-wrap gap-2 lg:w-[13rem] lg:flex-col">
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
          </AppCard>
        </template>
      </div>
    </div>
  </section>
</template>
