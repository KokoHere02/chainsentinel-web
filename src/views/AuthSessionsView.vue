<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { AppButton, AppCard, AppEmptyState, AppInput, AppLoadingState, PaginationBar } from '../components/ui'
import {
  executeApi,
  getAuthSessions,
  logoutAllAuthSessions,
  revokeAllAuthSessions,
  revokeAuthSession,
} from '../api'
import { useAppStore } from '../stores/app'
import { useAuthStore } from '../stores/auth'

import type { AuthActiveSession } from '../types/domain'

const { t, locale } = useI18n()
const appStore = useAppStore()
const authStore = useAuthStore()
const router = useRouter()

const loading = ref(false)
const revokingId = ref('')
const revokingAll = ref(false)
const revokingOthers = ref(false)
const loggingOutAll = ref(false)
const keyword = ref('')
const createdFrom = ref('')
const createdTo = ref('')
const page = ref(1)
const pageSize = 6
const sessions = ref<AuthActiveSession[]>([])

const filteredSessions = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  const start = createdFrom.value ? new Date(createdFrom.value).getTime() : null
  const end = createdTo.value ? new Date(createdTo.value).getTime() : null

  return sessions.value.filter((item) => {
    const matchedKeyword =
      !q ||
      [item.tokenId, item.issuedIp, item.issuedUa]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))

    if (!matchedKeyword) {
      return false
    }

    if (!start && !end) {
      return true
    }

    const current = item.createdAt ? new Date(item.createdAt).getTime() : NaN
    if (Number.isNaN(current)) {
      return false
    }

    if (start && current < start) {
      return false
    }

    if (end && current > end) {
      return false
    }

    return true
  })
})

const latestExpiry = computed(() =>
  sessions.value
    .map((item) => item.expiresAt || '')
    .filter(Boolean)
    .sort()
    .at(-1) || '',
)
const totalPages = computed(() => Math.max(1, Math.ceil(filteredSessions.value.length / pageSize)))
const pagedSessions = computed(() => {
  const startIndex = (page.value - 1) * pageSize
  return filteredSessions.value.slice(startIndex, startIndex + pageSize)
})
const canGoPrevious = computed(() => page.value > 1)
const canGoNext = computed(() => page.value < totalPages.value)
const pageSummary = computed(() =>
  t('authSessions.pageSummary', {
    page: page.value,
    totalPages: totalPages.value,
    total: filteredSessions.value.length,
  }),
)
const copiedValue = ref('')

function isCurrentDevice(item: AuthActiveSession) {
  if (typeof navigator === 'undefined') return false
  const issuedUa = (item.issuedUa || '').trim().toLowerCase()
  const currentUa = navigator.userAgent.toLowerCase()
  if (!issuedUa) return false
  return issuedUa.includes(currentUa) || currentUa.includes(issuedUa)
}

const currentDeviceSessions = computed(() =>
  sessions.value.filter((item) => isCurrentDevice(item)),
)
const cannotIdentifyCurrentDevice = computed(() => currentDeviceSessions.value.length === 0)
const keepCurrentDeviceDisabled = computed(
  () =>
    revokingOthers.value ||
    cannotIdentifyCurrentDevice.value ||
    currentDeviceSessions.value.length === sessions.value.length,
)

function formatDateTime(value?: string) {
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

async function copyValue(value?: string) {
  if (!value) return
  try {
    await navigator.clipboard.writeText(value)
    copiedValue.value = value
  } catch {
    copiedValue.value = ''
  }
}

async function fetchSessions() {
  loading.value = true

  await executeApi({
    request: () => getAuthSessions(),
    fallbackMessage: t('authSessions.loadFailed'),
    onSuccess: (data) => {
      sessions.value = data
    },
    onFinally: () => {
      loading.value = false
    },
  })
}

async function handleRevoke(item: AuthActiveSession) {
  revokingId.value = item.revokeTokenId

  await executeApi({
    request: () => revokeAuthSession(item.revokeTokenId),
    fallbackMessage: t('authSessions.revokeFailed'),
    onSuccess: async () => {
      appStore.pushToast(t('authSessions.revokeSuccess'), 'success', 2400, t('toastSources.auth'))
      await fetchSessions()
    },
    onFinally: () => {
      revokingId.value = ''
    },
  })
}

async function handleRevokeAll() {
  revokingAll.value = true

  await executeApi({
    request: () => revokeAllAuthSessions(),
    fallbackMessage: t('authSessions.revokeAllFailed'),
    onSuccess: async () => {
      appStore.pushToast(t('authSessions.revokeAllSuccess'), 'success', 2400, t('toastSources.auth'))
      await fetchSessions()
    },
    onFinally: () => {
      revokingAll.value = false
    },
  })
}

async function handleRevokeOthers() {
  if (cannotIdentifyCurrentDevice.value) {
    appStore.pushToast(t('authSessions.currentDeviceUnknown'), 'info', 2600, t('toastSources.auth'))
    return
  }

  const targetSessions = sessions.value.filter((item) => !isCurrentDevice(item))
  if (targetSessions.length === 0) {
    appStore.pushToast(t('authSessions.noOtherSessions'), 'info', 2200, t('toastSources.auth'))
    return
  }

  revokingOthers.value = true

  try {
    for (const item of targetSessions) {
      await revokeAuthSession(item.revokeTokenId)
    }
    appStore.pushToast(t('authSessions.revokeOthersSuccess'), 'success', 2400, t('toastSources.auth'))
    await fetchSessions()
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : t('authSessions.revokeOthersFailed')
    appStore.pushToast(message, 'error', 3200, t('toastSources.auth'))
  } finally {
    revokingOthers.value = false
  }
}

async function handleLogoutAll() {
  loggingOutAll.value = true

  await executeApi({
    request: () => logoutAllAuthSessions(),
    fallbackMessage: t('authSessions.logoutAllFailed'),
    onSuccess: async () => {
      authStore.clearSessionState()
      appStore.pushToast(t('authSessions.logoutAllSuccess'), 'success', 2600, t('toastSources.auth'))
      await router.replace({ name: 'login' })
    },
    onFinally: () => {
      loggingOutAll.value = false
    },
  })
}

watch([keyword, createdFrom, createdTo], () => {
  page.value = 1
})

function previousPage() {
  if (!canGoPrevious.value) return
  page.value -= 1
}

function nextPage() {
  if (!canGoNext.value) return
  page.value += 1
}

onMounted(() => {
  void fetchSessions()
})
</script>

<template>
  <section class="space-y-6 pb-10">
    <AppCard class="overflow-hidden">
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-2xl">
          <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">
            {{ t('authSessions.eyebrow') }}
          </p>
          <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
            {{ t('authSessions.title') }}
          </h2>
          <p class="mt-3 text-sm leading-7 text-muted">
            {{ t('authSessions.description') }}
          </p>
        </div>

        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-[1.3rem] border border-border/70 bg-surface-muted/60 px-4 py-4">
            <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.totalSessions') }}</p>
            <p class="mt-3 text-2xl font-semibold text-text">{{ sessions.length }}</p>
          </div>
          <div class="rounded-[1.3rem] border border-border/70 bg-surface-muted/60 px-4 py-4">
            <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.currentWindow') }}</p>
            <p class="mt-3 text-sm font-semibold text-text">{{ filteredSessions.length }}</p>
          </div>
          <div class="rounded-[1.3rem] border border-border/70 bg-surface-muted/60 px-4 py-4">
            <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.latestExpiry') }}</p>
            <p class="mt-3 text-sm font-semibold text-text">{{ formatDateTime(latestExpiry) }}</p>
          </div>
        </div>
      </div>
    </AppCard>

    <AppCard>
      <div class="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,220px)_minmax(0,220px)_auto_auto_auto_auto]">
        <AppInput v-model="keyword" :placeholder="t('authSessions.keywordPlaceholder')" />
        <AppInput v-model="createdFrom" type="datetime-local" :placeholder="t('authSessions.createdFrom')" />
        <AppInput v-model="createdTo" type="datetime-local" :placeholder="t('authSessions.createdTo')" />
        <AppButton variant="secondary" :disabled="loading" @click="fetchSessions">{{ t('authSessions.refresh') }}</AppButton>
        <AppButton variant="secondary" :disabled="keepCurrentDeviceDisabled" @click="handleRevokeOthers">
          {{ revokingOthers ? t('common.updating') : t('authSessions.revokeOthers') }}
        </AppButton>
        <AppButton variant="secondary" :disabled="revokingAll" @click="handleRevokeAll">
          {{ revokingAll ? t('common.updating') : t('authSessions.revokeAll') }}
        </AppButton>
        <AppButton variant="danger" :disabled="loggingOutAll" @click="handleLogoutAll">
          {{ loggingOutAll ? t('common.updating') : t('authSessions.logoutAll') }}
        </AppButton>
      </div>
    </AppCard>

    <div v-if="loading" class="py-10">
      <AppLoadingState />
    </div>

    <AppEmptyState v-else-if="filteredSessions.length === 0" :title="t('authSessions.empty')" />

    <div v-else class="space-y-4">
      <AppCard
        v-for="item in pagedSessions"
        :key="item.revokeTokenId"
        muted
        class="overflow-hidden"
      >
        <div class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0 flex-1 space-y-4">
            <div class="rounded-[1rem] border border-border/60 bg-surface/75 px-4 py-4">
              <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                  <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.tokenId') }}</p>
                  <span
                    v-if="isCurrentDevice(item)"
                    class="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary"
                  >
                    {{ t('authSessions.currentDevice') }}
                  </span>
                </div>
                <button
                  type="button"
                  class="text-[10px] font-medium text-primary transition-colors hover:text-primary/80"
                  @click="copyValue(item.tokenId)"
                >
                  {{ copiedValue === item.tokenId ? t('common.copied') : t('common.copy') }}
                </button>
              </div>
              <p class="mt-2 break-all text-sm font-semibold text-text">{{ item.tokenId }}</p>
            </div>

            <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div class="rounded-[1rem] border border-border/60 bg-surface/75 px-4 py-4">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.issuedIp') }}</p>
                <p class="mt-2 text-xs text-text">{{ item.issuedIp || '--' }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/75 px-4 py-4">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.createdAt') }}</p>
                <p class="mt-2 text-xs text-text">{{ formatDateTime(item.createdAt) }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/75 px-4 py-4">
                <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.expiresAt') }}</p>
                <p class="mt-2 text-xs text-text">{{ formatDateTime(item.expiresAt) }}</p>
              </div>
              <div class="rounded-[1rem] border border-border/60 bg-surface/75 px-4 py-4">
                <div class="flex items-center justify-between gap-3">
                  <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.revokeTokenId') }}</p>
                  <button
                    type="button"
                    class="text-[10px] font-medium text-primary transition-colors hover:text-primary/80"
                    @click="copyValue(item.revokeTokenId)"
                  >
                    {{ copiedValue === item.revokeTokenId ? t('common.copied') : t('common.copy') }}
                  </button>
                </div>
                <p class="mt-2 break-all text-xs text-text">{{ item.revokeTokenId }}</p>
              </div>
            </div>

            <div class="rounded-[1rem] border border-border/60 bg-surface/75 px-4 py-4">
              <p class="text-[10px] uppercase tracking-[0.18em] text-muted">{{ t('authSessions.issuedUa') }}</p>
              <p class="mt-2 break-all text-xs text-text">{{ item.issuedUa || '--' }}</p>
            </div>
          </div>

          <div class="shrink-0">
            <AppButton
              variant="danger"
              :disabled="revokingId === item.revokeTokenId"
              @click="handleRevoke(item)"
            >
              {{ revokingId === item.revokeTokenId ? t('common.updating') : t('authSessions.revoke') }}
            </AppButton>
          </div>
        </div>
      </AppCard>

      <PaginationBar
        :summary="pageSummary"
        :prev-disabled="!canGoPrevious"
        :next-disabled="!canGoNext"
        @previous="previousPage"
        @next="nextPage"
      />
    </div>
  </section>
</template>
