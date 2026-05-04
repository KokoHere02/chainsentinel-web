import { apiDelete, apiGet, apiPatch, apiPost } from './core/http'
import { i18n } from '../i18n'
import {
  clearStoredAuthSession,
  readStoredAuthSessionWithMode,
  writeStoredAuthSession,
} from '../utils/authSession'

import type { AuthSession } from '../utils/authSession'
import type {
  AdminUser,
  AdminUserCreatePayload,
  AdminUserPasswordPayload,
  AdminUserRolesPayload,
  AdminUserStatusPayload,
  AuthActiveSession,
  AuthAuditItem,
  AuthAuditQueryParams,
  RevokeSessionResult,
} from '../types/domain'

export type LoginPayload = {
  username: string
  password: string
}

export type RefreshTokenPayload = {
  refreshToken: string
}

export type AuthMeResponse = {
  userId: number
  username: string
  roles: string[]
  tokenType?: string
}

export type AuthSessionValidationResult =
  | { status: 'valid' }
  | { status: 'invalid' }
  | { status: 'network-error'; message: string }

let validateSessionPromise: Promise<AuthSessionValidationResult> | null = null
let lastSessionValidationAt = 0

const ACCESS_TOKEN_REFRESH_BUFFER_MS = 60 * 1000
const SESSION_VALIDATION_CACHE_MS = 30 * 1000

function decodeJwtPayload(token: string) {
  const segments = token.split('.')
  if (segments.length < 2) {
    return null
  }

  try {
    const base64 = segments[1].replace(/-/g, '+').replace(/_/g, '/')
    const normalized = `${base64}${'='.repeat((4 - (base64.length % 4 || 4)) % 4)}`
    const decoded = atob(normalized)
    return JSON.parse(decoded) as Record<string, unknown>
  } catch {
    return null
  }
}

function shouldTrustAccessToken(accessToken: string) {
  const payload = decodeJwtPayload(accessToken)
  const exp = payload?.exp
  if (typeof exp !== 'number' || !Number.isFinite(exp)) {
    return false
  }

  return exp * 1000 - Date.now() > ACCESS_TOKEN_REFRESH_BUFFER_MS
}

export async function loginAuth(payload: LoginPayload) {
  return apiPost<AuthSession>('/api/auth/login', payload, {
    retry: { enabled: false },
  })
}

export async function refreshAuthToken(payload: RefreshTokenPayload) {
  return apiPost<AuthSession>('/api/auth/refresh', payload, {
    retry: { enabled: false },
  })
}

export async function logoutAuth(payload: RefreshTokenPayload) {
  return apiPost<null>('/api/auth/logout', payload, {
    retry: { enabled: false },
  })
}

export async function getAuthMe() {
  return apiGet<AuthMeResponse>('/api/auth/me', {
    retry: { enabled: false },
  })
}

export async function getAuthAudit(params?: AuthAuditQueryParams) {
  return apiGet<AuthAuditItem[]>('/api/auth/audit', {
    params,
    retry: { enabled: false },
  })
}

export async function getAuthSessions() {
  return apiGet<AuthActiveSession[]>('/api/auth/sessions', {
    retry: { enabled: false },
  })
}

export async function revokeAuthSession(tokenId: string) {
  return apiDelete<RevokeSessionResult>(`/api/auth/sessions/${tokenId}`, {
    retry: { enabled: false },
  })
}

export async function revokeAllAuthSessions() {
  return apiDelete<RevokeSessionResult>('/api/auth/sessions', {
    retry: { enabled: false },
  })
}

export async function logoutAllAuthSessions() {
  return apiPost<RevokeSessionResult>('/api/auth/logout-all', undefined, {
    retry: { enabled: false },
  })
}

export async function getAdminUsers() {
  return apiGet<AdminUser[]>('/api/admin/users', {
    retry: { enabled: false },
  })
}

export async function createAdminUser(payload: AdminUserCreatePayload) {
  return apiPost<AdminUser>('/api/admin/users', payload, {
    retry: { enabled: false },
  })
}

export async function resetAdminUserPassword(id: number, payload: AdminUserPasswordPayload) {
  return apiPatch<null>(`/api/admin/users/${id}/password`, payload, {
    retry: { enabled: false },
  })
}

export async function updateAdminUserRoles(id: number, payload: AdminUserRolesPayload) {
  return apiPatch<AdminUser>(`/api/admin/users/${id}/roles`, payload, {
    retry: { enabled: false },
  })
}

export async function updateAdminUserStatus(id: number, payload: AdminUserStatusPayload) {
  return apiPatch<AdminUser>(`/api/admin/users/${id}/status`, payload, {
    retry: { enabled: false },
  })
}

export async function validateStoredAuthSession() {
  const storedRecord = readStoredAuthSessionWithMode()
  const currentSession = storedRecord?.session
  const accessToken = currentSession?.accessToken || ''
  const refreshToken = storedRecord?.session.refreshToken || ''

  if (!storedRecord || !accessToken || !refreshToken) {
    clearStoredAuthSession()
    return { status: 'invalid' } as const
  }

  if (shouldTrustAccessToken(accessToken)) {
    return { status: 'valid' } as const
  }

  if (Date.now() - lastSessionValidationAt < SESSION_VALIDATION_CACHE_MS) {
    return { status: 'valid' } as const
  }

  const session = storedRecord.session

  if (!validateSessionPromise) {
    validateSessionPromise = getAuthMe()
      .then((profile) => {
        writeStoredAuthSession(
          {
            ...session,
            userId: profile.userId,
            username: profile.username,
            roles: Array.isArray(profile.roles) ? profile.roles : session.roles,
            tokenType: profile.tokenType || session.tokenType,
          },
          storedRecord.mode !== 'session',
        )
        lastSessionValidationAt = Date.now()
        return { status: 'valid' } as const
      })
      .catch((error: unknown) => {
        const hasHttpResponse =
          typeof error === 'object' &&
          error !== null &&
          'response' in error &&
          Boolean((error as { response?: unknown }).response)

        if (hasHttpResponse) {
          return refreshAuthToken({ refreshToken })
            .then((session) => {
              writeStoredAuthSession(session, storedRecord.mode !== 'session')
              lastSessionValidationAt = Date.now()
              return { status: 'valid' } as const
            })
            .catch((refreshError: unknown) => {
              const refreshHasHttpResponse =
                typeof refreshError === 'object' &&
                refreshError !== null &&
                'response' in refreshError &&
                Boolean((refreshError as { response?: unknown }).response)

              if (refreshHasHttpResponse) {
                clearStoredAuthSession()
                return { status: 'invalid' } as const
              }

              return {
                status: 'network-error' as const,
                message: i18n.global.t('auth.sessionValidationNetworkError'),
              }
            })
        }

        return {
          status: 'network-error' as const,
          message: i18n.global.t('auth.sessionValidationNetworkError'),
        }
      })
      .finally(() => {
        validateSessionPromise = null
      })
  }

  return validateSessionPromise
}
