<script setup lang="ts">
import { RouterView } from 'vue-router'
import { useRouter } from 'vue-router'

import { AppHeader, AppMainShell } from '../components/layout'
import { useConsoleLayout } from '../composables/useConsoleLayout'

const router = useRouter()
const { appStore, authStore, primaryNavigationGroups, primaryNavigationOptions, currentPrimaryNavigation, pageTitle, headerSectionOptions, headerSectionValue, themeLabel, languageOptions, t } =
  useConsoleLayout()

function handleChangeLocale(value: string) {
  if (value === 'zh-CN' || value === 'en-US') {
    appStore.setLocale(value)
  }
}

function handleChangeSection(value: string) {
  appStore.setHeaderSectionValue(value)
}

async function handleChangePrimaryNavigation(value: string) {
  const target = primaryNavigationOptions.value.find((item) => item.value === value)
  if (!target) return
  await router.push(target.to)
}

async function handleLogout() {
  await authStore.logout(t('auth.logoutFailed'))
  await router.push({ name: 'login' })
}
</script>

<template>
  <div class="h-screen overflow-hidden bg-background text-text transition-colors">
    <div class="flex h-screen">
      <AppMainShell>
        <AppHeader
          :title="pageTitle"
          :primary-groups="primaryNavigationGroups"
          :primary-options="primaryNavigationOptions"
          :current-primary="currentPrimaryNavigation"
          :section-options="headerSectionOptions"
          :current-section="headerSectionValue"
          :theme-label="themeLabel"
          :username="authStore.username"
          :logging-out="authStore.loggingOut"
          :current-locale="appStore.locale"
          :language-options="languageOptions"
          @change-primary="handleChangePrimaryNavigation"
          @toggle-theme="appStore.toggleTheme"
          @change-section="handleChangeSection"
          @change-locale="handleChangeLocale"
          @logout="handleLogout"
        />

        <RouterView />
      </AppMainShell>
    </div>
  </div>
</template>
