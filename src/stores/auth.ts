import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { i18n } from '../i18n'

import { executeApi, getAuthMe, loginAuth, logoutAuth } from '../api'
import { useAppStore } from './app'
import {
  AUTH_SESSION_CHANGED_EVENT,
  clearStoredAuthSession,
  readStoredAuthSession,
  writeStoredAuthSession,
} from '../utils/authSession'

import type { AuthSession } from '../utils/authSession'
import type { AuthMeResponse } from '../api/auth'

const ROLE_CAPABILITIES: Record<string, string[]> = {
  ADMIN: ['*'],
  OPERATOR: ['monitor:write', 'rule:write', 'alert:retry'],
  TRADER: ['trade:order'],
}

function normalizeRoles(roles: unknown) {
  if (!Array.isArray(roles)) {
    return []
  }

  return roles
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().toUpperCase())
}

function deriveCapabilities(roles: string[]) {
  const capabilitySet = new Set<string>()

  roles.forEach((role) => {
    ;(ROLE_CAPABILITIES[role] || []).forEach((capability) => capabilitySet.add(capability))
  })

  return Array.from(capabilitySet)
}

export const useAuthStore = defineStore('auth', () => {
  const appStore = useAppStore()
  const session = ref<AuthSession | null>(null)
  const permissions = ref<string[]>([])
  const loggingIn = ref(false)
  const loggingOut = ref(false)
  const syncingAuthContext = ref(false)
  const errorMessage = ref('')
  let hasBoundSessionListener = false

  const isAuthenticated = computed(() => Boolean(session.value?.accessToken))
  const username = computed(() => session.value?.username || '')
  const roles = computed(() => normalizeRoles(session.value?.roles || []))

  function hasPermission(permission: string) {
    const normalized = permission.trim()
    if (!normalized) return true
    if (permissions.value.includes('*')) {
      return true
    }
    return permissions.value.includes(normalized)
  }

  function hasAnyPermission(requiredPermissions: string[]) {
    if (!requiredPermissions.length) {
      return true
    }

    return requiredPermissions.some((permission) => hasPermission(permission))
  }

  function mergeSessionProfile(currentSession: AuthSession, profile: AuthMeResponse) {
    const normalizedRoles = normalizeRoles(profile.roles)

    return {
      ...currentSession,
      userId: profile.userId,
      username: profile.username,
      roles: normalizedRoles.length ? normalizedRoles : normalizeRoles(currentSession.roles),
      tokenType: profile.tokenType || currentSession.tokenType,
    } satisfies AuthSession
  }

  function syncSessionFromStorage() {
    session.value = readStoredAuthSession()
    permissions.value = session.value ? deriveCapabilities(normalizeRoles(session.value.roles)) : []
  }

  async function syncAuthContext(options?: { silent?: boolean }) {
    const currentSession = readStoredAuthSession()
    if (!currentSession?.accessToken) {
      session.value = null
      permissions.value = []
      return null
    }

    syncingAuthContext.value = true

    try {
      const profile = await getAuthMe()
      const mergedSession = mergeSessionProfile(currentSession, profile)
      const rememberMe = Boolean(localStorage.getItem('chainsentinel-auth-session'))
      writeStoredAuthSession(mergedSession, rememberMe)
      session.value = mergedSession
      permissions.value = deriveCapabilities(normalizeRoles(mergedSession.roles))
      return {
        profile,
        permissions: permissions.value,
      }
    } catch (error) {
      if (!options?.silent) {
        const message =
          error instanceof Error && error.message.trim()
            ? error.message
            : i18n.global.t('auth.contextSyncFailed')
        appStore.pushToast(message, 'error', 3200, i18n.global.t('toastSources.auth'))
      }
      return null
    } finally {
      syncingAuthContext.value = false
    }
  }

  function initializeSession() {
    syncSessionFromStorage()

    if (typeof window !== 'undefined' && !hasBoundSessionListener) {
      window.addEventListener(AUTH_SESSION_CHANGED_EVENT, syncSessionFromStorage as EventListener)
      hasBoundSessionListener = true
    }

    if (session.value?.accessToken) {
      void syncAuthContext({ silent: true })
    }
  }

  async function login(
    username: string,
    password: string,
    fallbackMessage: string,
    rememberMe = true,
  ) {
    loggingIn.value = true
    errorMessage.value = ''

    const result = await executeApi({
      request: () => loginAuth({ username, password }),
      fallbackMessage,
      onSuccess: async (data) => {
        session.value = data
        writeStoredAuthSession(data, rememberMe)
        await syncAuthContext({ silent: true })
      },
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, i18n.global.t('toastSources.auth'))
      },
      onFinally: () => {
        loggingIn.value = false
      },
    })

    return result
  }

  async function logout(fallbackMessage: string) {
    const refreshToken = session.value?.refreshToken || readStoredAuthSession()?.refreshToken || ''

    loggingOut.value = true
    errorMessage.value = ''

    await executeApi({
      request: () => (refreshToken ? logoutAuth({ refreshToken }) : Promise.resolve(null)),
      fallbackMessage,
      onError: (message) => {
        errorMessage.value = message
        appStore.pushToast(message, 'error', 3200, i18n.global.t('toastSources.auth'))
      },
      onFinally: () => {
        session.value = null
        permissions.value = []
        clearStoredAuthSession()
        loggingOut.value = false
      },
    })
  }

  function clearSessionState() {
    session.value = null
    permissions.value = []
    errorMessage.value = ''
    clearStoredAuthSession()
  }

  return {
    session,
    permissions,
    loggingIn,
    loggingOut,
    syncingAuthContext,
    errorMessage,
    isAuthenticated,
    username,
    roles,
    hasPermission,
    hasAnyPermission,
    initializeSession,
    syncAuthContext,
    clearSessionState,
    login,
    logout,
  }
})
