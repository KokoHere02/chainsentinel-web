<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  AppAlert,
  AppButton,
  AppCard,
  AppEmptyState,
  AppInput,
  AppLoadingState,
} from '../components/ui'
import {
  createAdminUser,
  executeApi,
  getAdminUsers,
  updateAdminUserRoles,
  updateAdminUserStatus,
  resetAdminUserPassword,
} from '../api'
import { useAppStore } from '../stores/app'
import { useAuthStore } from '../stores/auth'

import type { AdminUser } from '../types/domain'

type AdminRole = 'ADMIN' | 'OPERATOR' | 'TRADER'

const { t } = useI18n()
const appStore = useAppStore()
const authStore = useAuthStore()

const loading = ref(false)
const creating = ref(false)
const savingRoles = ref(false)
const savingPassword = ref(false)
const togglingStatus = ref(false)
const keyword = ref('')
const users = ref<AdminUser[]>([])
const selectedUserId = ref<number | null>(null)
const createMode = ref(false)
const createSubmitAttempted = ref(false)
const passwordSubmitAttempted = ref(false)
const passwordResetConfirming = ref(false)
const roleSavedFlash = ref(false)

const createForm = reactive({
  username: '',
  password: '',
  enabled: true,
  roles: ['OPERATOR'] as AdminRole[],
})

const editRoleDraft = ref<AdminRole[]>([])
const passwordDraft = ref('')

const roleOptions = computed<
  Array<{ label: string; value: AdminRole; description: string; toneClass: string }>
>(() => [
  {
    label: 'ADMIN',
    value: 'ADMIN',
    description: t('authUsers.roleAdminDescription'),
    toneClass: 'border-rose-500/25 bg-rose-500/8 text-rose-700 dark:text-rose-300',
  },
  {
    label: 'OPERATOR',
    value: 'OPERATOR',
    description: t('authUsers.roleOperatorDescription'),
    toneClass: 'border-sky-500/25 bg-sky-500/8 text-sky-700 dark:text-sky-300',
  },
  {
    label: 'TRADER',
    value: 'TRADER',
    description: t('authUsers.roleTraderDescription'),
    toneClass: 'border-emerald-500/25 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300',
  },
])

const filteredUsers = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return users.value
  return users.value.filter((item) => item.username.toLowerCase().includes(q))
})

const selectedUser = computed(() =>
  users.value.find((item) => item.id === selectedUserId.value) ?? null,
)

const totalUsers = computed(() => users.value.length)
const enabledUsers = computed(() => users.value.filter((item) => item.enabled).length)
const adminUsers = computed(() => users.value.filter((item) => item.roles.includes('ADMIN')).length)
const canManageUsers = computed(() => authStore.hasAnyPermission(['user:manage']))
const usernamePattern = /^[a-z0-9](?:[a-z0-9_-]{1,30}[a-z0-9])?$/

const createUsernameError = computed(() => {
  if (!createSubmitAttempted.value) return ''
  const value = createForm.username.trim()
  if (!value) return t('authUsers.usernameRequired')
  if (!usernamePattern.test(value)) return t('authUsers.usernameInvalid')
  return ''
})

const createPasswordError = computed(() => {
  if (!createSubmitAttempted.value) return ''
  const value = createForm.password
  if (!value.trim()) return t('authUsers.passwordRequired')
  if (value.length < 10) return t('authUsers.passwordTooShort')
  if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value)) {
    return t('authUsers.passwordWeak')
  }
  return ''
})

const createRolesError = computed(() => {
  if (!createSubmitAttempted.value || createForm.roles.length > 0) return ''
  return t('authUsers.rolesRequired')
})

const passwordResetError = computed(() => {
  if (!passwordSubmitAttempted.value) return ''
  const value = passwordDraft.value
  if (!value.trim()) return t('authUsers.passwordRequired')
  if (value.length < 10) return t('authUsers.passwordTooShort')
  if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value)) {
    return t('authUsers.passwordWeak')
  }
  return ''
})

watch(selectedUser, (value) => {
  editRoleDraft.value = (value?.roles || []) as AdminRole[]
})

function sortUsers(list: AdminUser[]) {
  return [...list].sort((a, b) => a.id - b.id)
}

function resetCreateForm() {
  createForm.username = ''
  createForm.password = ''
  createForm.enabled = true
  createForm.roles = ['OPERATOR']
  createSubmitAttempted.value = false
}

function toggleRole(target: AdminRole[], role: AdminRole) {
  const next = target.includes(role)
    ? target.filter((item) => item !== role)
    : [...target, role]
  return next
}

function toggleCreateRole(role: AdminRole) {
  createForm.roles = toggleRole(createForm.roles, role)
}

function toggleEditRole(role: AdminRole) {
  editRoleDraft.value = toggleRole(editRoleDraft.value, role)
}

function selectUser(id: number) {
  createMode.value = false
  selectedUserId.value = id
  passwordDraft.value = ''
  passwordSubmitAttempted.value = false
  passwordResetConfirming.value = false
}

function startCreateMode() {
  createMode.value = true
  selectedUserId.value = null
  passwordDraft.value = ''
  resetCreateForm()
  passwordResetConfirming.value = false
}

function cancelCreateMode() {
  createMode.value = false
  syncSelectedUser()
}

function getRoleCardClass(active: boolean, toneClass: string) {
  return active
    ? `${toneClass} shadow-[0_14px_28px_rgba(15,23,42,0.08)]`
    : 'border-border/70 bg-surface text-text hover:border-primary/25 hover:bg-surface-muted/70'
}

function getUserStatusClass(enabled: boolean) {
  return enabled
    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600'
    : 'border-amber-500/25 bg-amber-500/10 text-amber-600'
}

function getRolePillClass(role: string) {
  if (role === 'ADMIN') return 'border-rose-500/20 bg-rose-500/8 text-rose-700 dark:text-rose-300'
  if (role === 'OPERATOR') return 'border-sky-500/20 bg-sky-500/8 text-sky-700 dark:text-sky-300'
  return 'border-emerald-500/20 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300'
}

function syncSelectedUser() {
  if (createMode.value) return
  if (selectedUser.value) return
  selectedUserId.value = users.value[0]?.id ?? null
}

async function fetchUsers() {
  loading.value = true

  await executeApi({
    request: () => getAdminUsers(),
    fallbackMessage: t('authUsers.loadFailed'),
    onSuccess: (data) => {
      users.value = sortUsers(data)
      syncSelectedUser()
    },
    onFinally: () => {
      loading.value = false
    },
  })
}

async function handleCreateUser() {
  createSubmitAttempted.value = true

  if (!canManageUsers.value) {
    appStore.pushToast(t('auth.userManageForbidden'), 'error', 3200, t('toastSources.auth'))
    return
  }

  if (createUsernameError.value || createPasswordError.value || createRolesError.value) {
    appStore.pushToast(t('authUsers.validationFailed'), 'error', 3200, t('toastSources.auth'))
    return
  }

  creating.value = true

  await executeApi({
    request: () =>
      createAdminUser({
        username: createForm.username.trim(),
        password: createForm.password,
        roles: createForm.roles,
        enabled: createForm.enabled,
      }),
    fallbackMessage: t('authUsers.createFailed'),
    onSuccess: (data) => {
      users.value = sortUsers([...users.value, data])
      createMode.value = false
      selectedUserId.value = data.id
      resetCreateForm()
      appStore.pushToast(t('authUsers.createSuccess'), 'success', 2600, t('toastSources.auth'))
    },
    onError: (message, error) => {
      const apiCode =
        typeof error === 'object' && error !== null && 'apiCode' in error
          ? String((error as { apiCode?: unknown }).apiCode || '')
          : ''

      if (apiCode === 'AUTH_USERNAME_CONFLICT') {
        appStore.pushToast(t('authUsers.usernameConflict'), 'error', 3200, t('toastSources.auth'))
        return
      }

      appStore.pushToast(message, 'error', 3200, t('toastSources.auth'))
    },
    onFinally: () => {
      creating.value = false
    },
  })
}

async function handleSaveRoles() {
  if (!selectedUser.value) return
  if (!editRoleDraft.value.length) {
    appStore.pushToast(t('authUsers.rolesRequired'), 'error', 3200, t('toastSources.auth'))
    return
  }

  savingRoles.value = true

  await executeApi({
    request: () => updateAdminUserRoles(selectedUser.value!.id, { roles: editRoleDraft.value }),
    fallbackMessage: t('authUsers.rolesUpdateFailed'),
    onSuccess: (data) => {
      users.value = sortUsers(
        users.value.map((item) => (item.id === data.id ? data : item)),
      )
      roleSavedFlash.value = true
      setTimeout(() => {
        roleSavedFlash.value = false
      }, 1800)
      appStore.pushToast(t('authUsers.rolesUpdateSuccess'), 'success', 2600, t('toastSources.auth'))
    },
    onFinally: () => {
      savingRoles.value = false
    },
  })
}

async function handleToggleStatus() {
  if (!selectedUser.value) return

  togglingStatus.value = true

  await executeApi({
    request: () =>
      updateAdminUserStatus(selectedUser.value!.id, {
        enabled: !selectedUser.value!.enabled,
      }),
    fallbackMessage: t('authUsers.statusUpdateFailed'),
    onSuccess: (data) => {
      users.value = sortUsers(
        users.value.map((item) => (item.id === data.id ? data : item)),
      )
      appStore.pushToast(t('authUsers.statusUpdateSuccess'), 'success', 2600, t('toastSources.auth'))
    },
    onFinally: () => {
      togglingStatus.value = false
    },
  })
}

async function handleResetPassword() {
  passwordSubmitAttempted.value = true

  if (!selectedUser.value) return
  if (passwordResetError.value) {
    appStore.pushToast(passwordResetError.value, 'error', 3200, t('toastSources.auth'))
    return
  }

  if (!passwordResetConfirming.value) {
    passwordResetConfirming.value = true
    return
  }

  savingPassword.value = true

  await executeApi({
    request: () =>
      resetAdminUserPassword(selectedUser.value!.id, {
        password: passwordDraft.value,
      }),
    fallbackMessage: t('authUsers.passwordResetFailed'),
    onSuccess: () => {
      passwordDraft.value = ''
      passwordSubmitAttempted.value = false
      passwordResetConfirming.value = false
      appStore.pushToast(t('authUsers.passwordResetSuccess'), 'success', 2600, t('toastSources.auth'))
    },
    onFinally: () => {
      savingPassword.value = false
    },
  })
}

onMounted(() => {
  void fetchUsers()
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
              {{ t('authUsers.eyebrow') }}
            </p>
            <h2 class="mt-3 text-3xl font-semibold tracking-[-0.04em] text-text">
              {{ t('authUsers.title') }}
            </h2>
            <p class="mt-3 text-sm leading-7 text-muted">
              {{ t('authUsers.description') }}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/70 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p class="text-[11px] uppercase tracking-[0.18em] text-muted">{{ t('authUsers.totalUsers') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ totalUsers }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-emerald-500/15 bg-emerald-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-emerald-600/80">{{ t('authUsers.enabledUsers') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ enabledUsers }}</p>
            </div>
            <div class="rounded-[1.35rem] border border-rose-500/15 bg-rose-500/5 px-4 py-4">
              <p class="text-[11px] uppercase tracking-[0.18em] text-rose-600/80">{{ t('authUsers.adminUsers') }}</p>
              <p class="mt-3 text-2xl font-semibold text-text">{{ adminUsers }}</p>
            </div>
          </div>
        </div>
      </div>
    </AppCard>

    <div class="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)] xl:items-start">
      <div class="space-y-6 xl:sticky xl:top-24">
        <AppCard class="overflow-hidden">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">{{ t('authUsers.userList') }}</p>
            </div>
            <AppButton size="sm" @click="startCreateMode">{{ t('authUsers.createUser') }}</AppButton>
          </div>

          <div class="mt-3">
            <AppInput v-model="keyword" :placeholder="t('authUsers.searchPlaceholder')" />
          </div>

        </AppCard>

        <AppCard class="overflow-hidden">
          <div v-if="loading" class="py-10">
            <AppLoadingState />
          </div>

          <AppEmptyState v-else-if="filteredUsers.length === 0" :title="t('authUsers.empty')" />

          <div v-else class="space-y-2.5 xl:max-h-[calc(100vh-22rem)] xl:overflow-y-auto xl:pr-1">
            <button
              v-for="item in filteredUsers"
              :key="item.id"
              type="button"
              class="relative w-full rounded-[1.1rem] border px-3.5 py-3 text-left transition-all duration-200 cursor-pointer"
              :class="
                item.id === selectedUserId && !createMode
                  ? 'border-primary/45 bg-primary/10 shadow-[0_16px_32px_rgba(15,23,42,0.08)] ring-1 ring-primary/15'
                  : 'border-border/70 bg-surface-muted/40 hover:border-primary/25 hover:bg-surface-muted/70'
              "
              @click="selectUser(item.id)"
            >
              <span
                v-if="item.id === selectedUserId && !createMode"
                class="absolute inset-y-3 left-0 w-1 rounded-r-full bg-primary"
              ></span>

              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-text">{{ item.username }}</p>
                  <p class="mt-0.5 text-[11px] text-muted">#{{ item.id }}</p>
                </div>
                <span
                  class="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                  :class="getUserStatusClass(item.enabled)"
                >
                  {{ item.enabled ? t('authUsers.enabled') : t('authUsers.disabled') }}
                </span>
              </div>

              <div class="mt-2.5 flex flex-wrap gap-1.5">
                <span
                  v-for="role in item.roles"
                  :key="role"
                  class="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                  :class="getRolePillClass(role)"
                >
                  {{ role }}
                </span>
              </div>
            </button>
          </div>
        </AppCard>
      </div>

      <AppCard class="space-y-6">
        <template v-if="createMode">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">{{ t('authUsers.createModeTitle') }}</p>
            <h3 class="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text">{{ t('authUsers.createUser') }}</h3>
            <p class="mt-3 text-sm leading-7 text-muted">{{ t('authUsers.createModeHint') }}</p>
          </div>

          <div class="mx-auto max-w-5xl rounded-[1.6rem] border border-border/70 bg-surface/78 shadow-[0_22px_54px_rgba(15,23,42,0.06)]">
            <div class="border-b border-border/60 px-5 py-5 sm:px-6">
              <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.createUser') }}</p>
                  <p class="mt-2 text-sm leading-6 text-muted">{{ t('authUsers.createUserHint') }}</p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <span
                    class="rounded-full border px-3 py-1 text-xs font-medium"
                    :class="createForm.enabled ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600' : 'border-amber-500/25 bg-amber-500/10 text-amber-600'"
                  >
                    {{ createForm.enabled ? t('authUsers.enabled') : t('authUsers.disabled') }}
                  </span>
                  <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-xs font-medium text-text">
                    {{ createForm.roles.length }} {{ t('authUsers.roles') }}
                  </span>
                </div>
              </div>
            </div>

            <div class="space-y-8 px-5 py-6 sm:px-6">
              <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px] lg:items-start">
                <div class="grid gap-5 md:grid-cols-2">
                  <label class="space-y-2">
                    <span class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.username') }}</span>
                    <AppInput v-model="createForm.username" :placeholder="t('authUsers.username')" />
                    <p v-if="createUsernameError" class="text-xs text-danger">{{ createUsernameError }}</p>
                  </label>
                  <label class="space-y-2">
                    <span class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.password') }}</span>
                    <AppInput v-model="createForm.password" type="password" :placeholder="t('authUsers.password')" />
                    <p v-if="createPasswordError" class="text-xs text-danger">{{ createPasswordError }}</p>
                  </label>
                </div>

                <div class="rounded-[1.2rem] border border-border/60 bg-surface-muted/52 p-4">
                  <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.status') }}</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      class="rounded-full border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer"
                      :class="createForm.enabled ? 'border-primary/35 bg-primary/12 text-primary' : 'border-border/70 bg-surface text-text hover:border-primary/25'"
                      @click="createForm.enabled = true"
                    >
                      {{ t('authUsers.enabled') }}
                    </button>
                    <button
                      type="button"
                      class="rounded-full border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer"
                      :class="!createForm.enabled ? 'border-primary/35 bg-primary/12 text-primary' : 'border-border/70 bg-surface text-text hover:border-primary/25'"
                      @click="createForm.enabled = false"
                    >
                      {{ t('authUsers.disabled') }}
                    </button>
                  </div>
                </div>
              </div>

              <div class="rounded-[1.3rem] border border-border/60 bg-surface-muted/42 p-5">
                <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.roles') }}</p>
                    <p class="mt-2 text-sm leading-6 text-muted">{{ t('authUsers.detailHint') }}</p>
                  </div>
                  <p class="text-xs text-muted">{{ createForm.roles.length }} / {{ roleOptions.length }}</p>
                </div>

                <div class="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  <button
                    v-for="role in roleOptions"
                    :key="role.value"
                    type="button"
                    class="rounded-[1.05rem] border p-4 text-left transition-all duration-200 cursor-pointer"
                    :class="getRoleCardClass(createForm.roles.includes(role.value), role.toneClass)"
                    @click="toggleCreateRole(role.value)"
                  >
                    <div class="flex items-center justify-between gap-3">
                      <span class="text-sm font-semibold">{{ role.label }}</span>
                      <span
                        class="inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-1.5 text-[11px]"
                        :class="createForm.roles.includes(role.value) ? 'border-current' : 'border-border/70 text-muted'"
                      >
                        {{ createForm.roles.includes(role.value) ? 'OK' : '+' }}
                      </span>
                    </div>
                    <p class="mt-2 text-xs leading-5 opacity-80">{{ role.description }}</p>
                  </button>
                </div>
                <p v-if="createRolesError" class="mt-3 text-xs text-danger">{{ createRolesError }}</p>
              </div>
            </div>

            <div class="flex flex-col gap-4 border-t border-border/60 bg-surface-muted/32 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <div class="min-w-0">
                <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.createModeTitle') }}</p>
                <p class="mt-2 truncate text-sm text-text">
                  {{ createForm.username.trim() || t('authUsers.username') }}
                </p>
              </div>
              <div class="flex flex-wrap gap-3">
                <AppButton :disabled="creating || !canManageUsers" @click="handleCreateUser">
                  {{ creating ? t('common.saving') : t('authUsers.createUser') }}
                </AppButton>
                <AppButton variant="secondary" @click="cancelCreateMode">
                  {{ t('common.cancel') }}
                </AppButton>
              </div>
            </div>
          </div>

          <AppAlert v-if="createSubmitAttempted && (createUsernameError || createPasswordError || createRolesError)" variant="error">
            {{ t('authUsers.validationFailed') }}
          </AppAlert>
        </template>

        <template v-else-if="selectedUser">
          <div class="mx-auto max-w-5xl rounded-[1.6rem] border border-border/70 bg-surface/78 shadow-[0_22px_54px_rgba(15,23,42,0.06)]">
            <div class="border-b border-border/60 px-5 py-5 sm:px-6">
              <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.detailTitle') }}</p>
                  <h3 class="mt-2 text-2xl font-semibold tracking-[-0.03em] text-text">{{ selectedUser.username }}</h3>
                  <p class="mt-2 text-sm leading-6 text-muted">{{ t('authUsers.detailHint') }}</p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <span
                    class="rounded-full border px-3 py-1 text-xs font-medium"
                    :class="selectedUser.enabled ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600' : 'border-amber-500/25 bg-amber-500/10 text-amber-600'"
                  >
                    {{ selectedUser.enabled ? t('authUsers.enabled') : t('authUsers.disabled') }}
                  </span>
                  <span class="rounded-full border border-border/70 bg-surface-muted/60 px-3 py-1 text-xs font-medium text-text">
                    ID #{{ selectedUser.id }}
                  </span>
                </div>
              </div>
            </div>

            <div class="space-y-8 px-5 py-6 sm:px-6">
              <div class="rounded-[1.3rem] border border-border/60 bg-surface-muted/42 p-5">
                <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.roles') }}</p>
                    <p class="mt-2 text-sm leading-6 text-muted">{{ t('authUsers.lastUpdatedLabel') }}</p>
                  </div>
                  <p class="text-xs text-muted">{{ editRoleDraft.length }} / {{ roleOptions.length }}</p>
                </div>

                <div class="mt-4 flex flex-wrap gap-2">
                  <span
                    v-for="role in selectedUser.roles"
                    :key="role"
                    class="rounded-full border px-2.5 py-1 text-[11px] font-medium"
                    :class="getRolePillClass(role)"
                  >
                    {{ role }}
                  </span>
                </div>

                <div class="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  <button
                    v-for="role in roleOptions"
                    :key="role.value"
                    type="button"
                    class="rounded-[1.05rem] border p-4 text-left transition-all duration-200 cursor-pointer"
                    :class="getRoleCardClass(editRoleDraft.includes(role.value), role.toneClass)"
                    @click="toggleEditRole(role.value)"
                  >
                    <div class="flex items-center justify-between gap-3">
                      <span class="text-sm font-semibold">{{ role.label }}</span>
                      <span
                        class="inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-1.5 text-[11px]"
                        :class="editRoleDraft.includes(role.value) ? 'border-current' : 'border-border/70 text-muted'"
                      >
                        {{ editRoleDraft.includes(role.value) ? 'OK' : '+' }}
                      </span>
                    </div>
                    <p class="mt-2 text-xs leading-5 opacity-80">{{ role.description }}</p>
                  </button>
                </div>
              </div>

              <div class="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
                <div class="rounded-[1.2rem] border border-border/60 bg-surface-muted/52 p-4">
                  <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.status') }}</p>
                  <p class="mt-3 text-sm font-semibold text-text">
                    {{ selectedUser.enabled ? t('authUsers.enabled') : t('authUsers.disabled') }}
                  </p>
                  <p class="mt-2 text-xs leading-5 text-muted">{{ t('authUsers.detailHint') }}</p>
                  <div class="mt-4">
                    <AppButton :disabled="togglingStatus || !canManageUsers" @click="handleToggleStatus">
                      {{ togglingStatus ? t('common.updating') : selectedUser.enabled ? t('authUsers.disableUser') : t('authUsers.enableUser') }}
                    </AppButton>
                  </div>
                </div>

                <div class="rounded-[1.3rem] border border-border/60 bg-surface-muted/42 p-5">
                  <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.resetPassword') }}</p>
                  <p class="mt-2 text-sm leading-6 text-muted">{{ t('authUsers.resetPasswordHint') }}</p>
                  <div class="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <AppInput v-model="passwordDraft" type="password" :placeholder="t('authUsers.newPassword')" />
                    <AppButton :disabled="savingPassword || !canManageUsers" @click="handleResetPassword">
                      {{ savingPassword ? t('common.saving') : t('authUsers.savePassword') }}
                    </AppButton>
                  </div>
                  <p v-if="passwordResetError" class="mt-3 text-xs text-danger">{{ passwordResetError }}</p>
                  <AppAlert v-if="passwordResetConfirming && !passwordResetError" class="mt-4" variant="info">
                    <div class="space-y-3">
                      <p>{{ t('authUsers.passwordResetConfirm') }}</p>
                      <div class="flex flex-wrap gap-2">
                        <AppButton size="sm" :disabled="savingPassword" @click="handleResetPassword">
                          {{ savingPassword ? t('common.saving') : t('authUsers.confirmResetPassword') }}
                        </AppButton>
                        <AppButton
                          size="sm"
                          variant="secondary"
                          :disabled="savingPassword"
                          @click="passwordResetConfirming = false"
                        >
                          {{ t('common.cancel') }}
                        </AppButton>
                      </div>
                    </div>
                  </AppAlert>
                </div>
              </div>
            </div>

            <div class="flex flex-col gap-4 border-t border-border/60 bg-surface-muted/32 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <div class="min-w-0">
                <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted">{{ t('authUsers.selectedUser') }}</p>
                <p class="mt-2 truncate text-sm text-text">{{ selectedUser.username }}</p>
              </div>
              <div class="flex flex-wrap gap-3">
                <span
                  v-if="roleSavedFlash && !savingRoles"
                  class="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600"
                >
                  {{ t('common.saved') }}
                </span>
                <AppButton :disabled="savingRoles || !canManageUsers" @click="handleSaveRoles">
                  {{ savingRoles ? t('common.saving') : t('authUsers.saveRoles') }}
                </AppButton>
              </div>
            </div>
          </div>
        </template>

        <AppEmptyState v-else :title="t('authUsers.noSelection')" />
      </AppCard>
    </div>
  </section>
</template>
