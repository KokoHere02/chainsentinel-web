import { apiPost } from './core/http'
import { i18n } from '../i18n'
import {
  clearStoredAuthSession,
  readStoredAuthSessionWithMode,
  writeStoredAuthSession,
} from '../utils/authSession'

import type { AuthSession } from '../utils/authSession'

export type LoginPayload = {
  username: string
  password: string
}

export type RefreshTokenPayload = {
  refreshToken: string
}

export type AuthSessionValidationResult =
  | { status: 'valid' }
  | { status: 'invalid' }
  | { status: 'network-error'; message: string }

let validateSessionPromise: Promise<AuthSessionValidationResult> | null = null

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

export async function validateStoredAuthSession() {
  const storedRecord = readStoredAuthSessionWithMode()
  const refreshToken = storedRecord?.session.refreshToken || ''

  if (!storedRecord || !refreshToken) {
    clearStoredAuthSession()
    return { status: 'invalid' } as const
  }

  if (!validateSessionPromise) {
    validateSessionPromise = refreshAuthToken({ refreshToken })
      .then((session) => {
        writeStoredAuthSession(session, storedRecord.mode !== 'session')
        return { status: 'valid' } as const
      })
      .catch((error: unknown) => {
        const isHttpStatusError =
          typeof error === 'object' &&
          error !== null &&
          'response' in error &&
          Boolean((error as { response?: unknown }).response)

        if (isHttpStatusError) {
          clearStoredAuthSession()
          return { status: 'invalid' } as const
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
