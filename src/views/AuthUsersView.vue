<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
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
  resetAdminUserPassword,
  updateAdminUserRoles,
  updateAdminUserStatus,
} from '../api'
import { useAppStore } from '../stores/app'
import { useAuthStore } from '../stores/auth'

import type { AdminUser } from '../types/domain'

type AdminRole = 'ADMIN' | 'OPERATOR' | 'TRADER'
type DrawerMode = 'create' | 'edit' | 'password'

const { t } = useI18n()
const appStore = useAppStore()
const authStore = useAuthStore()

const loading = ref(false)
const creating = ref(false)
const savingEdit = ref(false)
const savingPassword = ref(false)
const keyword = ref('')
const users = ref<AdminUser[]>([])
const drawerMode = ref<DrawerMode | null>(null)
const drawerUser = ref<AdminUser | null>(null)
const createSubmitAttempted = ref(false)
const passwordSubmitAttempted = ref(false)
const passwordResetConfirming = ref(false)

const createForm = reactive({
  username: '',
  password: '',
  enabled: true,
  roles: ['OPERATOR'] as AdminRole[],
})

const editForm = reactive({
  enabled: true,
  roles: [] as AdminRole[],
})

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
const totalUsers = computed(() => users.value.length)
const enabledUsers = computed(() => users.value.filter((item) => item.enabled).length)
const disabledUsers = computed(() => Math.max(0, totalUsers.value - enabledUsers.value))
const adminUsers = computed(() => users.value.filter((item) => item.roles.includes('ADMIN')).length)
const canManageUsers = computed(() => authStore.hasAnyPermission(['user:manage']))
const drawerOpen = computed(() => drawerMode.value !== null)
const drawerTitle = computed(() => {
  if (drawerMode.value === 'create') return t('authUsers.createUser')
  if (drawerMode.value === 'password') return t('authUsers.resetPassword')
  return t('authUsers.detailTitle')
})
const drawerDescription = computed(() => {
  if (drawerMode.value === 'create') return t('authUsers.createModeHint')
  if (drawerMode.value === 'password') return drawerUser.value?.username || t('authUsers.resetPasswordHint')
  return drawerUser.value?.username || t('authUsers.detailHint')
})
const userMetrics = computed(() => [
  { label: t('authUsers.totalUsers'), value: totalUsers.value, tone: 'border-border/70 bg-surface text-muted' },
  { label: t('authUsers.enabledUsers'), value: enabledUsers.value, tone: 'border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300' },
  { label: t('authUsers.disabled'), value: disabledUsers.value, tone: 'border-amber-500/20 bg-amber-500/5 text-amber-700 dark:text-amber-300' },
  { label: t('authUsers.adminUsers'), value: adminUsers.value, tone: 'border-rose-500/20 bg-rose-500/5 text-rose-700 dark:text-rose-300' },
])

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
  return validatePassword(createForm.password)
})

const createRolesError = computed(() => {
  if (!createSubmitAttempted.value || createForm.roles.length > 0) return ''
  return t('authUsers.rolesRequired')
})

const passwordResetError = computed(() => {
  if (!passwordSubmitAttempted.value) return ''
  return validatePassword(passwordDraft.value)
})

function validatePassword(value: string) {
  if (!value.trim()) return t('authUsers.passwordRequired')
  if (value.length < 10) return t('authUsers.passwordTooShort')
  if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value)) {
    return t('authUsers.passwordWeak')
  }
  return ''
}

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

function resetPasswordForm() {
  passwordDraft.value = ''
  passwordSubmitAttempted.value = false
  passwordResetConfirming.value = false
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
  editForm.roles = toggleRole(editForm.roles, role)
}

function rolesEqual(left: string[], right: string[]) {
  const normalize = (value: string[]) => [...value].sort().join('|')
  return normalize(left) === normalize(right)
}

function openCreateDrawer() {
  resetCreateForm()
  resetPasswordForm()
  drawerUser.value = null
  drawerMode.value = 'create'
}

function openEditDrawer(user: AdminUser) {
  resetPasswordForm()
  drawerUser.value = user
  editForm.enabled = user.enabled
  editForm.roles = [...user.roles] as AdminRole[]
  drawerMode.value = 'edit'
}

function openPasswordDrawer(user: AdminUser) {
  resetPasswordForm()
  drawerUser.value = user
  drawerMode.value = 'password'
}

function closeDrawer() {
  drawerMode.value = null
  drawerUser.value = null
  resetCreateForm()
  resetPasswordForm()
}

function clearFilters() {
  keyword.value = ''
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

function getRoleCardClass(active: boolean, toneClass: string) {
  return active
    ? `${toneClass} ring-1 ring-current/10 shadow-[0_10px_24px_rgba(15,23,42,0.08)]`
    : 'border-border/70 bg-surface/86 text-text hover:border-primary/25 hover:bg-surface-muted/50'
}

function replaceUser(nextUser: AdminUser) {
  users.value = sortUsers(users.value.map((item) => (item.id === nextUser.id ? nextUser : item)))
  if (drawerUser.value?.id === nextUser.id) {
    drawerUser.value = nextUser
  }
}

async function fetchUsers() {
  loading.value = true

  await executeApi({
    request: () => getAdminUsers(),
    fallbackMessage: t('authUsers.loadFailed'),
    onSuccess: (data) => {
      users.value = sortUsers(data)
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
      closeDrawer()
      appStore.pushToast(t('authUsers.createSuccess'), 'success', 2600, t('toastSources.auth'))
    },
    onError: (message, error) => {
      const apiCode =
        typeof error === 'object' && error !== null && 'apiCode' in error
          ? String((error as { apiCode?: unknown }).apiCode || '')
          : ''

      appStore.pushToast(
        apiCode === 'AUTH_USERNAME_CONFLICT' ? t('authUsers.usernameConflict') : message,
        'error',
        3200,
        t('toastSources.auth'),
      )
    },
    onFinally: () => {
      creating.value = false
    },
  })
}

async function handleSaveEdit() {
  if (!drawerUser.value) return
  if (!editForm.roles.length) {
    appStore.pushToast(t('authUsers.rolesRequired'), 'error', 3200, t('toastSources.auth'))
    return
  }

  if (!canManageUsers.value) {
    appStore.pushToast(t('auth.userManageForbidden'), 'error', 3200, t('toastSources.auth'))
    return
  }

  savingEdit.value = true
  const targetUser = drawerUser.value

  await executeApi({
    request: async () => {
      let updatedUser = targetUser

      if (!rolesEqual(targetUser.roles, editForm.roles)) {
        updatedUser = await updateAdminUserRoles(targetUser.id, { roles: editForm.roles })
      }

      if (updatedUser.enabled !== editForm.enabled) {
        updatedUser = await updateAdminUserStatus(targetUser.id, { enabled: editForm.enabled })
      }

      return updatedUser
    },
    fallbackMessage: t('authUsers.rolesUpdateFailed'),
    onSuccess: (data) => {
      replaceUser(data)
      closeDrawer()
      appStore.pushToast(t('common.saved'), 'success', 2400, t('toastSources.auth'))
    },
    onFinally: () => {
      savingEdit.value = false
    },
  })
}

async function handleResetPassword() {
  passwordSubmitAttempted.value = true

  if (!drawerUser.value) return
  if (!canManageUsers.value) {
    appStore.pushToast(t('auth.userManageForbidden'), 'error', 3200, t('toastSources.auth'))
    return
  }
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
      resetAdminUserPassword(drawerUser.value!.id, {
        password: passwordDraft.value,
      }),
    fallbackMessage: t('authUsers.passwordResetFailed'),
    onSuccess: () => {
      closeDrawer()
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
  <section class="space-y-5 pb-10">
    <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">
          {{ t('authUsers.eyebrow') }}
        </p>
        <h2 class="mt-2 text-2xl font-semibold tracking-[-0.02em] text-text">
          {{ t('authUsers.title') }}
        </h2>
      </div>
      <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
        <span
          v-for="metric in userMetrics"
          :key="metric.label"
          class="rounded-full border px-3 py-1 text-xs font-medium"
          :class="metric.tone"
        >
          {{ metric.label }}: <span class="text-text">{{ metric.value }}</span>
        </span>
      </div>
    </div>

    <AppCard :padded="false" class="overflow-hidden">
      <div class="border-b border-border/70 px-4 py-3 sm:px-5">
        <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-text">{{ t('authUsers.userList') }}</p>
            <p class="mt-1 text-xs text-muted">{{ filteredUsers.length }} / {{ totalUsers }}</p>
          </div>

          <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div class="w-full sm:w-[22rem]">
              <AppInput v-model="keyword" :placeholder="t('authUsers.searchPlaceholder')" />
            </div>
            <button
              type="button"
              class="h-10 w-fit cursor-pointer rounded-md px-2.5 text-xs font-medium text-muted transition-colors duration-200 hover:text-text disabled:cursor-not-allowed disabled:opacity-35"
              :disabled="!keyword"
              @click="clearFilters"
            >
              {{ t('common.clear') }}
            </button>
            <div class="flex shrink-0 flex-nowrap gap-2">
              <AppButton class="shrink-0 whitespace-nowrap" size="sm" variant="secondary" :disabled="loading" @click="fetchUsers">
                {{ t('authSessions.refresh') }}
              </AppButton>
              <AppButton class="shrink-0 whitespace-nowrap" size="sm" :disabled="!canManageUsers" @click="openCreateDrawer">
                {{ t('authUsers.createUser') }}
              </AppButton>
            </div>
          </div>
        </div>
      </div>

      <div v-if="loading" class="py-12">
        <AppLoadingState />
      </div>

      <AppEmptyState v-else-if="filteredUsers.length === 0" class="py-12" :title="t('authUsers.empty')" />

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[920px] table-fixed text-left">
          <thead class="sticky top-0 z-[1]">
            <tr class="border-b border-border/70 bg-surface text-[11px] uppercase tracking-wide text-muted shadow-[0_1px_0_rgba(148,163,184,0.14)]">
              <th class="px-4 py-3">{{ t('authUsers.username') }}</th>
              <th class="px-4 py-3">{{ t('common.id') }}</th>
              <th class="px-4 py-3">{{ t('authUsers.roles') }}</th>
              <th class="px-4 py-3">{{ t('authUsers.status') }}</th>
              <th class="px-4 py-3 text-right">{{ t('common.edit') }}</th>
            </tr>
          </thead>
          <tbody class="text-sm">
            <tr
              v-for="item in filteredUsers"
              :key="item.id"
              class="border-b border-border/50 transition-colors duration-200 last:border-0 hover:bg-surface-muted/35"
            >
              <td class="px-4 py-4">
                <p class="truncate font-semibold text-text">{{ item.username }}</p>
              </td>
              <td class="px-4 py-4 text-muted">#{{ item.id }}</td>
              <td class="px-4 py-4">
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="role in item.roles"
                    :key="role"
                    class="rounded-full border px-2.5 py-1 text-[11px] font-medium"
                    :class="getRolePillClass(role)"
                  >
                    {{ role }}
                  </span>
                </div>
              </td>
              <td class="px-4 py-4">
                <span class="rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getUserStatusClass(item.enabled)">
                  {{ item.enabled ? t('authUsers.enabled') : t('authUsers.disabled') }}
                </span>
              </td>
              <td class="px-4 py-4">
                <div class="flex justify-end gap-2">
                  <AppButton size="sm" variant="secondary" :disabled="!canManageUsers" @click="openEditDrawer(item)">
                    {{ t('common.edit') }}
                  </AppButton>
                  <AppButton size="sm" variant="secondary" :disabled="!canManageUsers" @click="openPasswordDrawer(item)">
                    {{ t('authUsers.resetPassword') }}
                  </AppButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </AppCard>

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
          class="pointer-events-auto absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
          @click="closeDrawer"
        />
      </Transition>

      <Transition
        enter-active-class="transform-gpu transition duration-300 ease-out"
        enter-from-class="translate-y-4 scale-[0.98] opacity-0"
        enter-to-class="translate-y-0 scale-100 opacity-100"
        leave-active-class="transform-gpu transition duration-200 ease-in"
        leave-from-class="translate-y-0 scale-100 opacity-100"
        leave-to-class="translate-y-3 scale-[0.98] opacity-0"
      >
        <aside
          v-if="drawerOpen"
          class="pointer-events-auto absolute inset-x-0 bottom-0 top-0 flex w-full flex-col overflow-hidden border-border/80 bg-background shadow-[0_30px_90px_rgba(15,23,42,0.32)] sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-[min(82vh,720px)] sm:w-[min(760px,calc(100vw-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border"
        >
          <div class="flex h-full min-h-0 flex-col">
            <div class="border-b border-border/70 bg-surface/86 px-5 py-4 sm:px-6">
              <div class="flex items-start justify-between gap-4">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ drawerTitle }}</p>
                    <span
                      v-if="drawerUser"
                      class="rounded-full border border-border/70 bg-background/70 px-2.5 py-1 text-[11px] font-medium text-muted"
                    >
                      #{{ drawerUser.id }}
                    </span>
                  </div>
                  <h3 class="mt-2 truncate text-xl font-semibold tracking-[-0.02em] text-text">{{ drawerDescription }}</h3>
                  <p v-if="drawerMode === 'edit'" class="mt-2 text-xs leading-5 text-muted">{{ t('authUsers.detailHint') }}</p>
                  <p v-else-if="drawerMode === 'password'" class="mt-2 text-xs leading-5 text-muted">{{ t('authUsers.resetPasswordHint') }}</p>
                  <p v-else class="mt-2 text-xs leading-5 text-muted">{{ t('authUsers.createUserHint') }}</p>
                </div>
                <button
                  type="button"
                  class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-background/70 text-sm font-semibold text-muted transition-colors duration-200 hover:border-primary/30 hover:text-text"
                  @click="closeDrawer"
                >
                  X
                </button>
              </div>
            </div>

            <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <template v-if="drawerMode === 'create'">
                <section class="rounded-xl border border-border/70 bg-surface/82 p-4 shadow-[0_8px_22px_rgba(15,23,42,0.04)]">
                  <div class="mb-4 flex items-start justify-between gap-4">
                    <div>
                      <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('authUsers.createModeTitle') }}</p>
                      <h4 class="mt-1 text-base font-semibold text-text">{{ t('authUsers.createUser') }}</h4>
                    </div>
                    <span
                      class="rounded-full border px-2.5 py-1 text-[11px] font-medium"
                      :class="createForm.enabled ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600' : 'border-amber-500/25 bg-amber-500/10 text-amber-600'"
                    >
                      {{ createForm.enabled ? t('authUsers.enabled') : t('authUsers.disabled') }}
                    </span>
                  </div>

                  <div class="grid gap-3 sm:grid-cols-2">
                    <label class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('authUsers.username') }}</span>
                      <AppInput v-model="createForm.username" :placeholder="t('authUsers.username')" />
                      <span v-if="createUsernameError" class="text-xs text-danger">{{ createUsernameError }}</span>
                    </label>
                    <label class="grid gap-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('authUsers.password') }}</span>
                      <AppInput v-model="createForm.password" type="password" :placeholder="t('authUsers.password')" />
                      <span v-if="createPasswordError" class="text-xs text-danger">{{ createPasswordError }}</span>
                    </label>
                    <div class="grid gap-2 sm:col-span-2">
                      <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('authUsers.status') }}</span>
                      <div class="inline-grid w-full grid-cols-2 gap-1 rounded-xl border border-border/70 bg-background/70 p-1 sm:max-w-sm">
                        <button
                          type="button"
                          class="h-10 cursor-pointer rounded-lg px-3 text-sm font-medium transition-colors duration-200"
                          :class="createForm.enabled ? 'bg-primary text-primary-foreground shadow-[0_6px_14px_hsl(var(--primary)/0.22)]' : 'text-muted hover:text-text'"
                          @click="createForm.enabled = true"
                        >
                          {{ t('authUsers.enabled') }}
                        </button>
                        <button
                          type="button"
                          class="h-10 cursor-pointer rounded-lg px-3 text-sm font-medium transition-colors duration-200"
                          :class="!createForm.enabled ? 'bg-primary text-primary-foreground shadow-[0_6px_14px_hsl(var(--primary)/0.22)]' : 'text-muted hover:text-text'"
                          @click="createForm.enabled = false"
                        >
                          {{ t('authUsers.disabled') }}
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                <section class="mt-4 rounded-xl border border-border/70 bg-surface/82 p-4 shadow-[0_8px_22px_rgba(15,23,42,0.04)]">
                  <div class="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('authUsers.roles') }}</p>
                      <p class="mt-1 text-xs text-muted">{{ t('authUsers.detailHint') }}</p>
                    </div>
                    <span class="text-xs text-muted">{{ createForm.roles.length }} / {{ roleOptions.length }}</span>
                  </div>

                  <div class="grid gap-3 sm:grid-cols-2">
                    <button
                      v-for="role in roleOptions"
                      :key="role.value"
                      type="button"
                      class="cursor-pointer rounded-xl border p-4 text-left transition-all duration-200"
                      :class="getRoleCardClass(createForm.roles.includes(role.value), role.toneClass)"
                      @click="toggleCreateRole(role.value)"
                    >
                      <div class="flex items-center justify-between gap-3">
                        <span class="text-sm font-semibold">{{ role.label }}</span>
                        <span class="text-xs">{{ createForm.roles.includes(role.value) ? 'ON' : 'OFF' }}</span>
                      </div>
                      <p class="mt-2 text-xs leading-5 opacity-80">{{ role.description }}</p>
                    </button>
                  </div>
                  <p v-if="createRolesError" class="mt-3 text-xs text-danger">{{ createRolesError }}</p>
                </section>
              </template>

              <template v-else-if="drawerMode === 'edit' && drawerUser">
                <section class="rounded-xl border border-border/70 bg-surface/82 p-4 shadow-[0_8px_22px_rgba(15,23,42,0.04)]">
                  <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('authUsers.selectedUser') }}</p>
                      <h4 class="mt-1 text-base font-semibold text-text">{{ drawerUser.username }}</h4>
                      <p class="mt-1 text-xs text-muted">#{{ drawerUser.id }}</p>
                    </div>
                    <span class="w-fit rounded-full border px-2.5 py-1 text-[11px] font-medium" :class="getUserStatusClass(editForm.enabled)">
                      {{ editForm.enabled ? t('authUsers.enabled') : t('authUsers.disabled') }}
                    </span>
                  </div>

                  <div class="inline-grid w-full grid-cols-2 gap-1 rounded-xl border border-border/70 bg-background/70 p-1 sm:max-w-sm">
                    <button
                      type="button"
                      class="h-10 cursor-pointer rounded-lg px-3 text-sm font-medium transition-colors duration-200"
                      :class="editForm.enabled ? 'bg-primary text-primary-foreground shadow-[0_6px_14px_hsl(var(--primary)/0.22)]' : 'text-muted hover:text-text'"
                      @click="editForm.enabled = true"
                    >
                      {{ t('authUsers.enabled') }}
                    </button>
                    <button
                      type="button"
                      class="h-10 cursor-pointer rounded-lg px-3 text-sm font-medium transition-colors duration-200"
                      :class="!editForm.enabled ? 'bg-primary text-primary-foreground shadow-[0_6px_14px_hsl(var(--primary)/0.22)]' : 'text-muted hover:text-text'"
                      @click="editForm.enabled = false"
                    >
                      {{ t('authUsers.disabled') }}
                    </button>
                  </div>
                </section>

                <section class="mt-4 rounded-xl border border-border/70 bg-surface/82 p-4 shadow-[0_8px_22px_rgba(15,23,42,0.04)]">
                  <div class="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('authUsers.roles') }}</p>
                      <p class="mt-1 text-xs text-muted">{{ t('authUsers.lastUpdatedLabel') }}</p>
                    </div>
                    <span class="text-xs text-muted">{{ editForm.roles.length }} / {{ roleOptions.length }}</span>
                  </div>

                  <div class="grid gap-3 sm:grid-cols-2">
                    <button
                      v-for="role in roleOptions"
                      :key="role.value"
                      type="button"
                      class="cursor-pointer rounded-xl border p-4 text-left transition-all duration-200"
                      :class="getRoleCardClass(editForm.roles.includes(role.value), role.toneClass)"
                      @click="toggleEditRole(role.value)"
                    >
                      <div class="flex items-center justify-between gap-3">
                        <span class="text-sm font-semibold">{{ role.label }}</span>
                        <span class="text-xs">{{ editForm.roles.includes(role.value) ? 'ON' : 'OFF' }}</span>
                      </div>
                      <p class="mt-2 text-xs leading-5 opacity-80">{{ role.description }}</p>
                    </button>
                  </div>
                </section>
              </template>

              <template v-else-if="drawerMode === 'password' && drawerUser">
                <section class="rounded-xl border border-border/70 bg-surface/82 p-4 shadow-[0_8px_22px_rgba(15,23,42,0.04)]">
                  <div class="mb-4">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ t('authUsers.resetPassword') }}</p>
                    <h4 class="mt-1 text-base font-semibold text-text">{{ drawerUser.username }}</h4>
                    <p class="mt-1 text-xs text-muted">{{ t('authUsers.resetPasswordHint') }}</p>
                  </div>

                  <label class="grid gap-2">
                    <span class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{{ t('authUsers.newPassword') }}</span>
                    <AppInput v-model="passwordDraft" type="password" :placeholder="t('authUsers.newPassword')" />
                    <span v-if="passwordResetError" class="text-xs text-danger">{{ passwordResetError }}</span>
                  </label>

                  <AppAlert v-if="passwordResetConfirming && !passwordResetError" class="mt-4" variant="info">
                    {{ t('authUsers.passwordResetConfirm') }}
                  </AppAlert>
                </section>
              </template>
            </div>

            <div class="border-t border-border/70 bg-surface/86 px-5 py-4 sm:px-6">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p class="text-xs text-muted">{{ drawerTitle }}</p>
                <div class="flex flex-wrap gap-2 sm:justify-end">
                  <AppButton variant="secondary" :disabled="creating || savingEdit || savingPassword" @click="closeDrawer">
                    {{ t('common.cancel') }}
                  </AppButton>
                  <AppButton v-if="drawerMode === 'create'" :disabled="creating || !canManageUsers" @click="handleCreateUser">
                    {{ creating ? t('common.saving') : t('authUsers.createUser') }}
                  </AppButton>
                  <AppButton v-else-if="drawerMode === 'edit'" :disabled="savingEdit || !canManageUsers" @click="handleSaveEdit">
                    {{ savingEdit ? t('common.saving') : t('common.save') }}
                  </AppButton>
                  <AppButton v-else-if="drawerMode === 'password'" :disabled="savingPassword || !canManageUsers" @click="handleResetPassword">
                    {{ savingPassword ? t('common.saving') : passwordResetConfirming ? t('authUsers.confirmResetPassword') : t('authUsers.savePassword') }}
                  </AppButton>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </Transition>
    </div>
  </section>
</template>
