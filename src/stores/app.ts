import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

const desktopBreakpoint = 1024

export const useAppStore = defineStore('app', () => {
  const sidebarOpen = ref(true)

  const isDesktop = computed(() => {
    if (typeof window === 'undefined') {
      return true
    }

    return window.innerWidth >= desktopBreakpoint
  })

  function toggleSidebar() {
    sidebarOpen.value = !sidebarOpen.value
  }

  function openSidebar() {
    sidebarOpen.value = true
  }

  function closeSidebar() {
    sidebarOpen.value = false
  }

  return {
    sidebarOpen,
    isDesktop,
    toggleSidebar,
    openSidebar,
    closeSidebar,
  }
})
