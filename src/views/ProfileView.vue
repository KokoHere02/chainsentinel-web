<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { AppButton, AppCard, PageHeader } from '../components/ui'
import { useAppStore } from '../stores/app'
import { useAuthStore } from '../stores/auth'
import { readStoredAuthSessionWithMode } from '../utils/authSession'

const appStore = useAppStore()
const authStore = useAuthStore()
const router = useRouter()
const { t } = useI18n()

const storedSession = computed(() => readStoredAuthSessionWithMode())
const sessionModeLabel = computed(() => {
  if (storedSession.value?.mode === 'local') {
    return t('profile.sessionModePersistent')
  }

  if (storedSession.value?.mode === 'session') {
    return t('profile.sessionModeTemporary')
  }

  return t('profile.sessionModeUnknown')
})

const roleList = computed(() => authStore.roles || [])
const capabilityList = computed(() => authStore.permissions || [])
const authStatusLabel = computed(() =>
  authStore.isAuthenticated ? t('profile.authenticated') : t('profile.notAuthenticated'),
)
const sessionToneClass = computed(() =>
  authStore.isAuthenticated
    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600'
    : 'border-amber-500/20 bg-amber-500/10 text-amber-600',
)
const userInitials = computed(() => {
  const value = authStore.username.trim()
  if (!value) return '?'
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
})

async function copyUserId() {
  const userId = authStore.session?.userId
  if (userId === undefined || userId === null) return
  await navigator.clipboard.writeText(String(userId))
  appStore.pushToast(t('profile.userIdCopied'), 'success', 2800, t('toastSources.auth'))
}

async function logoutFromProfile() {
  await authStore.logout(t('auth.logoutFailed'))
  await router.push({ name: 'login' })
}
</script>

<template>
  <section class="space-y-6 pb-10">
    <PageHeader :title="t('profile.title')" :description="t('profile.description')" />

    <AppCard :padded="false" class="overflow-hidden">
      <div class="relative overflow-hidden rounded-[1.9rem] border border-border/70 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.18),transparent_28%),radial-gradient(circle_at_right,hsl(var(--accent)/0.12),transparent_26%),linear-gradient(135deg,hsl(var(--surface)),hsl(var(--surface-muted)/0.92))] p-6 sm:p-8">
        <div class="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:22px_22px] opacity-20"></div>
        <div class="relative flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
          <div class="flex items-start gap-5">
            <div class="inline-flex h-20 w-20 shrink-0 items-center justify-center rounded-[1.7rem] border border-primary/20 bg-[linear-gradient(135deg,hsl(var(--primary)/0.24),hsl(var(--accent)/0.18))] text-2xl font-semibold tracking-[0.08em] text-primary shadow-[0_22px_50px_hsl(var(--primary)/0.16)]">
              {{ userInitials }}
            </div>
            <div class="min-w-0">
              <p class="text-[11px] font-semibold uppercase tracking-[0.28em] text-primary/80">
                {{ t('profile.accountEyebrow') }}
              </p>
              <h3 class="mt-3 break-all text-3xl font-semibold tracking-[-0.05em] text-text sm:text-4xl">
                {{ authStore.username || '--' }}
              </h3>
              <p class="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">
                {{ t('profile.accountHint') }}
              </p>
            </div>
          </div>

          <div class="flex flex-col items-start gap-3 xl:items-end">
            <span class="inline-flex rounded-full border px-3 py-1 text-xs font-medium" :class="sessionToneClass">
              {{ authStatusLabel }}
            </span>
            <div class="flex flex-wrap gap-3">
              <AppButton variant="secondary" @click="copyUserId">
                {{ t('profile.copyUserIdAction') }}
              </AppButton>
              <AppButton variant="danger" :disabled="authStore.loggingOut" @click="logoutFromProfile">
                {{ authStore.loggingOut ? t('auth.loggingOut') : t('auth.logout') }}
              </AppButton>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <div class="grid gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <AppCard muted class="relative overflow-hidden">
        <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,hsl(var(--primary)/0.14),transparent_36%)]"></div>
        <div class="relative flex h-full flex-col justify-between gap-6">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p class="text-[10px] uppercase tracking-[0.24em] text-muted">{{ t('profile.userIdLabel') }}</p>
              <p class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text sm:text-[2.2rem]">
                {{ authStore.session?.userId ?? '--' }}
              </p>
            </div>
            <button
              type="button"
              class="rounded-lg border border-border/70 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-surface-muted"
              @click="copyUserId"
            >
              {{ t('profile.copyAction') }}
            </button>
          </div>

          <div class="flex items-center justify-between gap-4 border-t border-border/60 pt-4">
            <div>
              <p class="text-[10px] uppercase tracking-[0.22em] text-muted">{{ t('profile.usernameLabel') }}</p>
              <p class="mt-1 text-sm font-medium text-text">{{ authStore.username || '--' }}</p>
            </div>
            <span class="inline-flex rounded-full border px-3 py-1 text-xs font-medium" :class="sessionToneClass">
              {{ authStatusLabel }}
            </span>
          </div>
        </div>
      </AppCard>

      <div class="grid gap-3 sm:grid-cols-2">
        <AppCard muted>
          <p class="text-[10px] uppercase tracking-[0.22em] text-muted">{{ t('profile.tokenTypeLabel') }}</p>
          <p class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text sm:text-2xl">
            {{ authStore.session?.tokenType || '--' }}
          </p>
        </AppCard>

        <AppCard muted>
          <p class="text-[10px] uppercase tracking-[0.22em] text-muted">{{ t('profile.sessionModeLabel') }}</p>
          <p class="mt-2 text-xl font-semibold tracking-[-0.03em] text-text sm:text-2xl">
            {{ sessionModeLabel }}
          </p>
        </AppCard>

        <AppCard muted class="sm:col-span-2">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p class="text-[10px] uppercase tracking-[0.22em] text-muted">{{ t('profile.signInStateLabel') }}</p>
              <div class="mt-2 flex items-center gap-2">
                <span class="h-2.5 w-2.5 rounded-full" :class="authStore.isAuthenticated ? 'bg-emerald-500' : 'bg-amber-500'"></span>
                <p class="text-xl font-semibold tracking-[-0.03em] text-text sm:text-2xl">{{ authStatusLabel }}</p>
              </div>
            </div>
            <div class="rounded-full border border-border/70 bg-surface-muted/55 px-3 py-1 text-xs font-medium text-muted">
              {{ t('profile.sessionSummaryTitle') }}
            </div>
          </div>
        </AppCard>
      </div>
    </div>

    <div class="grid gap-5 xl:grid-cols-2">
      <AppCard class="relative overflow-hidden">
        <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,hsl(var(--primary)/0.12),transparent_32%)]"></div>
        <div class="relative">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">
                {{ t('profile.rolesEyebrow') }}
              </p>
              <h3 class="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text">
                {{ t('profile.rolesTitle') }}
              </h3>
              <p class="mt-3 max-w-2xl text-sm leading-7 text-muted">
                {{ t('profile.rolesDescription') }}
              </p>
            </div>
            <div class="hidden rounded-full border border-border/70 bg-surface-muted/55 px-3 py-1 text-xs font-medium text-muted sm:inline-flex">
              {{ roleList.length }} {{ t('common.items') }}
            </div>
          </div>

          <div class="mt-6 flex flex-wrap gap-3">
            <span
              v-for="role in roleList"
              :key="role"
              class="inline-flex rounded-full border border-primary/20 bg-[linear-gradient(135deg,hsl(var(--primary)/0.14),hsl(var(--primary)/0.08))] px-4 py-2 text-sm font-medium text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            >
              {{ role }}
            </span>
            <span
              v-if="roleList.length === 0"
              class="inline-flex rounded-full border border-border/80 bg-surface px-4 py-2 text-sm font-medium text-muted"
            >
              {{ t('profile.noRoles') }}
            </span>
          </div>

          <div class="mt-8 border-t border-border/60 pt-6">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">
                  {{ t('profile.permissionsEyebrow') }}
                </p>
                <h4 class="mt-2 text-lg font-semibold text-text">
                  {{ t('profile.permissionsTitle') }}
                </h4>
                <p class="mt-2 text-sm leading-6 text-muted">
                  {{ t('profile.permissionsDescription') }}
                </p>
              </div>
              <div class="hidden rounded-full border border-border/70 bg-surface-muted/55 px-3 py-1 text-xs font-medium text-muted sm:inline-flex">
                {{ capabilityList.length }} {{ t('common.items') }}
              </div>
            </div>

            <div class="mt-5 flex flex-wrap gap-3">
              <span
                v-for="permission in capabilityList"
                :key="permission"
                class="inline-flex rounded-full border border-border/70 bg-surface/75 px-4 py-2 text-sm font-medium text-text"
              >
                {{ permission }}
              </span>
              <span
                v-if="capabilityList.length === 0"
                class="inline-flex rounded-full border border-border/80 bg-surface px-4 py-2 text-sm font-medium text-muted"
              >
                {{ t('profile.noPermissions') }}
              </span>
            </div>
          </div>
        </div>
      </AppCard>

      <AppCard muted class="relative overflow-hidden">
        <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,hsl(var(--accent)/0.1),transparent_32%)]"></div>
        <div class="relative">
          <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary/80">
            {{ t('profile.sessionEyebrow') }}
          </p>
          <h3 class="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text">
            {{ t('profile.sessionSummaryTitle') }}
          </h3>
          <p class="mt-3 text-sm leading-7 text-text">
            {{ t('profile.sessionHint') }}
          </p>

          <div class="mt-5 grid gap-3 sm:grid-cols-2">
            <div class="rounded-2xl border border-border/70 bg-surface/72 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('profile.usernameLabel') }}</p>
              <p class="mt-2 text-sm font-medium text-text">{{ authStore.username || '--' }}</p>
            </div>
            <div class="rounded-2xl border border-border/70 bg-surface/72 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('profile.storageLabel') }}</p>
              <p class="mt-2 text-sm font-medium text-text">{{ sessionModeLabel }}</p>
            </div>
            <div class="rounded-2xl border border-border/70 bg-surface/72 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('profile.signInStateLabel') }}</p>
              <p class="mt-2 text-sm font-medium text-text">{{ authStatusLabel }}</p>
            </div>
            <div class="rounded-2xl border border-border/70 bg-surface/72 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('profile.tokenTypeLabel') }}</p>
              <p class="mt-2 text-sm font-medium text-text">{{ authStore.session?.tokenType || '--' }}</p>
            </div>
          </div>
        </div>
      </AppCard>
    </div>
  </section>
</template>
