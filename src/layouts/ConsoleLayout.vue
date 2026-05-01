<script setup lang="ts">
import { RouterView } from 'vue-router'
import { useRouter } from 'vue-router'

import { AppHeader, AppMainShell, AppSidebar } from '../components/layout'
import { useConsoleLayout } from '../composables/useConsoleLayout'

const router = useRouter()
const { appStore, authStore, navigationItems, pageTitle, themeLabel, languageOptions, t } =
  useConsoleLayout()

function handleChangeLocale(value: string) {
  if (value === 'zh-CN' || value === 'en-US') {
    appStore.setLocale(value)
  }
}

async function handleLogout() {
  await authStore.logout(t('auth.logoutFailed'))
  await router.push({ name: 'login' })
}
</script>

<template>
  <div class="h-screen overflow-hidden bg-background text-text transition-colors">
    <div class="flex h-screen">
      <button
        v-if="appStore.sidebarOpen"
        type="button"
        aria-label="Close sidebar overlay"
        class="fixed inset-0 z-20 bg-slate-900/28 backdrop-blur-[1px] lg:hidden"
        @click="appStore.closeSidebar"
      ></button>

      <AppSidebar
        :open="appStore.sidebarOpen"
        :collapsed="appStore.sidebarCollapsed"
        :navigation-items="navigationItems"
        :subtitle="t('layout.subtitle')"
      />

      <AppMainShell>
        <AppHeader
          :title="pageTitle"
          :console-label="t('layout.console')"
          :search-placeholder="t('layout.searchPlaceholder')"
          :theme-label="themeLabel"
          :sidebar-collapsed="appStore.sidebarCollapsed"
          :username="authStore.username"
          :logging-out="authStore.loggingOut"
          :current-locale="appStore.locale"
          :language-options="languageOptions"
          @toggle-sidebar="appStore.toggleSidebar"
          @toggle-sidebar-collapsed="appStore.toggleSidebarCollapsed"
          @toggle-theme="appStore.toggleTheme"
          @change-locale="handleChangeLocale"
          @logout="handleLogout"
        />

        <RouterView />
      </AppMainShell>
    </div>
  </div>
</template>
