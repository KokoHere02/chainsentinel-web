export type AuthSession = {
  accessToken: string
  refreshToken: string
  tokenType: string
  userId: number
  username: string
  roles: string[]
}

export type AuthSessionStorageMode = 'local' | 'session'
export const AUTH_SESSION_CHANGED_EVENT = 'chainsentinel-auth-session-changed'

const authSessionStorageKey = 'chainsentinel-auth-session'

function isValidSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') {
    return false
  }

  const session = value as Partial<AuthSession>
  return (
    typeof session.accessToken === 'string' &&
    typeof session.refreshToken === 'string' &&
    typeof session.tokenType === 'string' &&
    typeof session.userId === 'number' &&
    typeof session.username === 'string' &&
    Array.isArray(session.roles)
  )
}

function canUseStorage() {
  return typeof localStorage !== 'undefined' && typeof sessionStorage !== 'undefined'
}

function emitAuthSessionChanged(session: AuthSession | null) {
  if (typeof window === 'undefined') {
    return
  }

  window.dispatchEvent(
    new CustomEvent<AuthSession | null>(AUTH_SESSION_CHANGED_EVENT, {
      detail: session,
    }),
  )
}

function readSessionFromStorage(storage: Storage) {
  const raw = storage.getItem(authSessionStorageKey)
  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as unknown
    return isValidSession(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function readStoredAuthSessionWithMode() {
  if (!canUseStorage()) {
    return null
  }

  const localSession = readSessionFromStorage(localStorage)
  if (localSession) {
    return {
      session: localSession,
      mode: 'local' as const,
    }
  }

  const sessionSession = readSessionFromStorage(sessionStorage)
  if (sessionSession) {
    return {
      session: sessionSession,
      mode: 'session' as const,
    }
  }

  return null
}

export function readStoredAuthSession() {
  return readStoredAuthSessionWithMode()?.session || null
}

export function writeStoredAuthSession(session: AuthSession, rememberMe = true) {
  if (!canUseStorage()) {
    return
  }

  const targetStorage = rememberMe ? localStorage : sessionStorage
  const otherStorage = rememberMe ? sessionStorage : localStorage

  targetStorage.setItem(authSessionStorageKey, JSON.stringify(session))
  otherStorage.removeItem(authSessionStorageKey)
  emitAuthSessionChanged(session)
}

export function clearStoredAuthSession() {
  if (!canUseStorage()) {
    return
  }

  localStorage.removeItem(authSessionStorageKey)
  sessionStorage.removeItem(authSessionStorageKey)
  emitAuthSessionChanged(null)
}

export function getStoredAccessToken() {
  return readStoredAuthSession()?.accessToken || ''
}

export function getStoredRefreshToken() {
  return readStoredAuthSession()?.refreshToken || ''
}

export function hasStoredAuthSession() {
  return Boolean(readStoredAuthSession()?.accessToken)
}
