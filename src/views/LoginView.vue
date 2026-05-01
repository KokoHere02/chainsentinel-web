<script setup lang="ts">
import { computed, onMounted, reactive, ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { hasStoredAuthSession } from '../utils/authSession'
import { validateStoredAuthSession } from '../api/auth'
import { AppAlert, AppButton, AppInput } from '../components/ui'
import { useAppStore } from '../stores/app'
import { useAuthStore } from '../stores/auth'

const appStore = useAppStore()
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const form = reactive({
  username: '',
  password: '',
})
const rememberMe = ref(true)
const showPassword = ref(false)
const showForgotPasswordHint = ref(false)
const validatingStoredSession = ref(false)
const capsLockOn = ref(false)

const redirectTarget = computed(() =>
  typeof route.query.redirect === 'string' && route.query.redirect ? route.query.redirect : '/',
)

const canSubmit = computed(() => Boolean(form.username.trim() && form.password.trim()))

watchEffect(() => {
  if (typeof document === 'undefined') {
    return
  }

  document.title = `${t('routes.login')} | ChainSentinel`
})

async function submitLogin() {
  if (!canSubmit.value || authStore.loggingIn || validatingStoredSession.value) {
    return
  }

  const result = await authStore.login(
    form.username.trim(),
    form.password,
    t('auth.loginFailed'),
    rememberMe.value,
  )

  if (!result) {
    return
  }

  await router.replace(redirectTarget.value)
}

async function validateExistingSessionOnLoginPage() {
  if (!hasStoredAuthSession()) {
    return
  }

  validatingStoredSession.value = true

  try {
    const result = await validateStoredAuthSession()

    if (result.status === 'valid') {
      await router.replace(redirectTarget.value)
      return
    }

    if (result.status === 'network-error') {
      appStore.pushToast(result.message, 'info', 4200, t('toastSources.auth'))
    }
  } finally {
    validatingStoredSession.value = false
  }
}

onMounted(() => {
  void validateExistingSessionOnLoginPage()
})

function updateCapsLockState(event: KeyboardEvent) {
  capsLockOn.value = event.getModifierState('CapsLock')
}

function clearCapsLockState() {
  capsLockOn.value = false
}
</script>

<template>
  <div class="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.14),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.16),transparent_34%),linear-gradient(180deg,#07111f_0%,#0a1527_42%,#0d172a_100%)] text-slate-50">
    <div class="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-[size:32px_32px] opacity-20"></div>
    <div class="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-10 lg:flex-row lg:items-center lg:px-10">
      <section class="flex flex-1 items-center py-10 lg:py-16">
        <div class="max-w-2xl">
          <p class="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-1.5 text-xs uppercase tracking-[0.32em] text-cyan-100/90">
            <span class="h-2 w-2 rounded-full bg-emerald-300"></span>
            {{ t('auth.badge') }}
          </p>
          <h1 class="max-w-xl text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl">
            {{ t('auth.heroTitle') }}
          </h1>
          <p class="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
            {{ t('auth.heroDescription') }}
          </p>

          <div class="mt-10 grid gap-4 sm:grid-cols-3">
            <article class="rounded-[1.6rem] border border-white/10 bg-white/6 p-5 backdrop-blur-md">
              <p class="text-[11px] uppercase tracking-[0.22em] text-slate-400">{{ t('auth.featureTokenTitle') }}</p>
              <p class="mt-3 text-sm leading-6 text-slate-200">{{ t('auth.featureTokenDescription') }}</p>
            </article>
            <article class="rounded-[1.6rem] border border-white/10 bg-white/6 p-5 backdrop-blur-md">
              <p class="text-[11px] uppercase tracking-[0.22em] text-slate-400">{{ t('auth.featureAuditTitle') }}</p>
              <p class="mt-3 text-sm leading-6 text-slate-200">{{ t('auth.featureAuditDescription') }}</p>
            </article>
            <article class="rounded-[1.6rem] border border-white/10 bg-white/6 p-5 backdrop-blur-md">
              <p class="text-[11px] uppercase tracking-[0.22em] text-slate-400">{{ t('auth.featureOpsTitle') }}</p>
              <p class="mt-3 text-sm leading-6 text-slate-200">{{ t('auth.featureOpsDescription') }}</p>
            </article>
          </div>
        </div>
      </section>

      <section class="flex w-full max-w-xl items-center justify-center py-6 lg:justify-end">
        <div class="w-full max-w-md rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.82),rgba(15,23,42,0.68))] p-7 shadow-[0_30px_70px_rgba(2,8,23,0.45)] backdrop-blur-xl sm:p-8">
          <div class="mb-8">
            <p class="text-[11px] uppercase tracking-[0.24em] text-cyan-200/70">{{ t('auth.formEyebrow') }}</p>
            <h2 class="mt-3 text-2xl font-semibold tracking-[-0.03em] text-white">{{ t('auth.signIn') }}</h2>
            <p class="mt-2 text-sm leading-6 text-slate-400">{{ t('auth.formDescription') }}</p>
          </div>

          <AppAlert
            v-if="validatingStoredSession"
            variant="info"
            class="mb-5 rounded-[1.25rem] border-cyan-400/20 !text-slate-100"
          >
            {{ t('auth.validatingSession') }}
          </AppAlert>

          <form class="space-y-5" @submit.prevent="submitLogin">
            <label class="block space-y-2">
              <span class="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">{{ t('auth.username') }}</span>
              <AppInput
                v-model="form.username"
                type="text"
                :placeholder="t('auth.usernamePlaceholder')"
                class="!rounded-2xl !border-white/10 !bg-white/6 !px-4 !py-3.5 !text-base !text-white placeholder:!text-slate-500"
                :disabled="validatingStoredSession"
              />
            </label>

            <label class="block space-y-2">
              <span class="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">{{ t('auth.password') }}</span>
              <div class="relative">
                <AppInput
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  :placeholder="t('auth.passwordPlaceholder')"
                  class="!rounded-2xl !border-white/10 !bg-white/6 !px-4 !py-3.5 !pr-24 !text-base !text-white placeholder:!text-slate-500"
                  :disabled="validatingStoredSession"
                  @keydown="updateCapsLockState"
                  @keyup="updateCapsLockState"
                  @blur="clearCapsLockState"
                />
                <button
                  type="button"
                  class="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/8 hover:text-white"
                  :disabled="validatingStoredSession"
                  @click="showPassword = !showPassword"
                >
                  {{ showPassword ? t('auth.hidePassword') : t('auth.showPassword') }}
                </button>
              </div>
              <p v-if="capsLockOn" class="text-xs text-amber-300">
                {{ t('auth.capsLockOn') }}
              </p>
            </label>

            <div class="flex items-center justify-between gap-4">
              <label class="inline-flex cursor-pointer items-center gap-3 text-sm text-slate-300">
                <input
                  v-model="rememberMe"
                  type="checkbox"
                  class="h-4 w-4 rounded border-white/20 bg-white/8 text-cyan-400 focus:ring-cyan-400/30"
                  :disabled="validatingStoredSession"
                />
                <span>{{ t('auth.rememberMe') }}</span>
              </label>

              <button
                type="button"
                class="text-sm text-cyan-200/90 transition-colors hover:text-cyan-100"
                :disabled="validatingStoredSession"
                @click="showForgotPasswordHint = !showForgotPasswordHint"
              >
                {{ t('auth.forgotPassword') }}
              </button>
            </div>

            <AppAlert
              v-if="showForgotPasswordHint"
              variant="info"
              class="rounded-[1.25rem] border-cyan-400/20 !text-slate-100"
            >
              {{ t('auth.forgotPasswordHint') }}
            </AppAlert>

            <AppButton type="submit" block :disabled="!canSubmit || authStore.loggingIn || validatingStoredSession" class="!rounded-2xl !py-3.5 !text-sm">
              {{ validatingStoredSession ? t('auth.validatingSessionShort') : authStore.loggingIn ? t('auth.signingIn') : t('auth.signIn') }}
            </AppButton>
          </form>

          <div class="mt-6 rounded-[1.25rem] border border-cyan-400/16 bg-cyan-400/8 px-4 py-3 text-sm text-cyan-50/90">
            <p class="font-medium">{{ t('auth.demoHintTitle') }}</p>
            <p class="mt-1 text-cyan-50/75">{{ t('auth.demoHintDescription') }}</p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
