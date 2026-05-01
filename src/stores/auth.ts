import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { i18n } from '../i18n'

import { executeApi, loginAuth, logoutAuth } from '../api'
import { useAppStore } from './app'
import {
  clearStoredAuthSession,
  readStoredAuthSession,
  writeStoredAuthSession,
} from '../utils/authSession'

import type { AuthSession } from '../utils/authSession'

export const useAuthStore = defineStore('auth', () => {
  const appStore = useAppStore()
  const session = ref<AuthSession | null>(null)
  const loggingIn = ref(false)
  const loggingOut = ref(false)
  const errorMessage = ref('')

  const isAuthenticated = computed(() => Boolean(session.value?.accessToken))
  const username = computed(() => session.value?.username || '')

  function initializeSession() {
    session.value = readStoredAuthSession()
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
      onSuccess: (data) => {
        session.value = data
        writeStoredAuthSession(data, rememberMe)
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
        clearStoredAuthSession()
        loggingOut.value = false
      },
    })
  }

  return {
    session,
    loggingIn,
    loggingOut,
    errorMessage,
    isAuthenticated,
    username,
    initializeSession,
    login,
    logout,
  }
})
