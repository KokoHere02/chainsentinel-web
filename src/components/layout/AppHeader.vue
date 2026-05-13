<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

const props = defineProps<{
  title: string
  primaryGroups?: Array<{
    label: string
    value: string
    items: Array<{
      label: string
      value: string
      to: string
      groupLabel: string
    }>
  }>
  primaryOptions?: Array<{
    label: string
    value: string
    to: string
    groupLabel: string
  }>
  currentPrimary?: string
  sectionOptions?: Array<{
    label: string
    value: string
  }>
  currentSection?: string
  themeLabel: string
  username: string
  loggingOut: boolean
  currentLocale: string
  languageOptions: Array<{
    label: string
    value: string
  }>
}>()

const emit = defineEmits<{
  toggleTheme: []
  changePrimary: [value: string]
  changeSection: [value: string]
  changeLocale: [value: string]
  logout: []
}>()

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const userMenuOpen = ref(false)
const openPrimaryGroup = ref('')
const userMenuRef = ref<HTMLElement | null>(null)
const primaryNavRef = ref<HTMLElement | null>(null)

const hasSectionOptions = computed(() => Boolean(props.sectionOptions?.length))
const hasPrimaryOptions = computed(() => Boolean(props.primaryOptions?.length))
const activePrimaryGroup = computed(() =>
  props.primaryGroups?.find((group) => group.items.some((item) => item.value === props.currentPrimary))?.value || '',
)
const userInitials = computed(() => {
  const value = props.username.trim()
  if (!value) return '?'
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
})

async function goToProfile() {
  userMenuOpen.value = false
  if (route.name === 'profile') return
  await router.push({ name: 'profile' })
}

function toggleUserMenu() {
  if (props.loggingOut) return
  userMenuOpen.value = !userMenuOpen.value
  openPrimaryGroup.value = ''
}

function togglePrimaryGroup(value: string) {
  openPrimaryGroup.value = openPrimaryGroup.value === value ? '' : value
  userMenuOpen.value = false
}

function choosePrimary(value: string) {
  emit('changePrimary', value)
  openPrimaryGroup.value = ''
}

function handleDocumentClick(event: MouseEvent) {
  const target = event.target as Node
  if (userMenuRef.value?.contains(target)) {
    return
  }
  userMenuOpen.value = false

  if (primaryNavRef.value?.contains(target)) {
    return
  }
  openPrimaryGroup.value = ''
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
})
</script>

<template>
  <header class="sticky top-2 z-40 mb-4 border border-border/80 bg-surface/90 backdrop-blur-2xl">
    <div
      class="flex min-h-[3.25rem] items-center justify-between gap-4 overflow-visible bg-surface/70 px-3 ring-1 ring-white/5 sm:px-4"
    >
      <div class="flex min-w-0 flex-1 items-center gap-4">
        <RouterLink to="/" class="group flex shrink-0 items-center gap-3 border-r border-border/70 pr-4 transition-colors">
          <span class="relative inline-flex h-8 w-8 items-center justify-center rounded border border-primary/35 bg-primary/12 text-[12px] font-black tracking-normal text-primary shadow-[0_0_18px_hsl(var(--primary)/0.16)]">
            CS
            <span class="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-surface bg-success"></span>
          </span>
          <span class="hidden leading-none sm:block">
            <span class="block text-sm font-semibold text-text">ChainSentinel</span>
          </span>
        </RouterLink>

        <nav ref="primaryNavRef" class="hidden min-w-0 flex-1 items-center gap-1.5 lg:flex" aria-label="Primary navigation">
          <div v-for="group in primaryGroups" :key="group.value" class="relative">
            <button
              type="button"
              class="relative inline-flex h-[3.25rem] items-center gap-2 px-2.5 text-sm font-semibold transition-colors"
              :class="
                activePrimaryGroup === group.value || openPrimaryGroup === group.value
                  ? 'text-primary after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:rounded-full after:bg-primary'
                  : 'text-muted hover:text-text'
              "
              @click="togglePrimaryGroup(group.value)"
            >
              <span>{{ group.label }}</span>
              <svg viewBox="0 0 24 24" class="h-3.5 w-3.5 transition-transform" :class="openPrimaryGroup === group.value ? 'rotate-180' : ''" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M7 10l5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>

            <Transition name="nav-menu">
              <div
                v-if="openPrimaryGroup === group.value"
                class="absolute left-0 top-[calc(100%+0.45rem)] z-50 w-64 rounded border border-border-strong bg-surface-elevated p-1.5 shadow-panel"
              >
                <button
                  v-for="item in group.items"
                  :key="item.value"
                  type="button"
                  class="flex w-full items-center justify-between rounded px-3 py-2.5 text-left text-sm font-semibold transition-colors"
                  :class="currentPrimary === item.value ? 'bg-primary/12 text-primary' : 'text-text hover:bg-surface-muted'"
                  @click="choosePrimary(item.value)"
                >
                  <span>{{ item.label }}</span>
                  <span v-if="currentPrimary === item.value" class="h-1.5 w-1.5 rounded-full bg-primary"></span>
                </button>
              </div>
            </Transition>
          </div>
        </nav>

        <div v-if="hasPrimaryOptions" class="relative min-w-0 flex-1 lg:hidden">
          <label class="sr-only" for="header-primary-select-mobile">Primary navigation</label>
          <select
            id="header-primary-select-mobile"
            :value="currentPrimary"
            class="ui-field h-9 w-full max-w-[15rem] cursor-pointer appearance-none truncate rounded-lg py-0 pl-3 pr-8 text-xs font-semibold"
            @change="emit('changePrimary', ($event.target as HTMLSelectElement).value)"
          >
            <optgroup v-for="group in primaryGroups" :key="group.value" :label="group.label">
              <option v-for="item in group.items" :key="item.value" :value="item.value">
                {{ item.label }}
              </option>
            </optgroup>
          </select>
          <svg viewBox="0 0 24 24" class="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M7 10l5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2 sm:gap-3">
        <nav
          v-if="hasSectionOptions"
          class="hidden items-center overflow-hidden rounded-lg border border-border/80 bg-surface/72 p-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] xl:flex"
          :aria-label="title"
        >
          <button
            v-for="item in sectionOptions"
            :key="item.value"
            type="button"
            class="h-8 cursor-pointer rounded-md px-3 text-xs font-black tracking-[0.06em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
            :class="
              currentSection === item.value
                ? 'bg-primary text-primary-foreground shadow-[0_8px_18px_hsl(var(--primary)/0.16)]'
                : 'text-muted hover:bg-surface-muted hover:text-text'
            "
            @click="emit('changeSection', item.value)"
          >
            {{ item.label }}
          </button>
        </nav>

        <div v-if="hasSectionOptions" class="relative xl:hidden">
          <label class="sr-only" for="header-section-select-mobile">{{ title }}</label>
          <select
            id="header-section-select-mobile"
            :value="currentSection"
            class="ui-field h-9 max-w-[8.75rem] cursor-pointer appearance-none truncate rounded-lg py-0 pl-3 pr-8 text-xs font-semibold"
            @change="emit('changeSection', ($event.target as HTMLSelectElement).value)"
          >
            <option v-for="item in sectionOptions" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
          <svg viewBox="0 0 24 24" class="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M7 10l5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>

        <button
          type="button"
            class="hidden rounded border border-border bg-surface/82 px-3 py-1.5 text-sm font-semibold text-text transition-colors hover:bg-surface-muted md:inline-flex"
          @click="emit('toggleTheme')"
        >
          {{ themeLabel }}
        </button>

        <div class="hidden overflow-hidden rounded border border-border bg-surface/82 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] sm:flex">
          <button
            v-for="item in languageOptions"
            :key="item.value"
            type="button"
            class="px-3 py-1.5 text-sm font-semibold transition-colors"
            :class="
              currentLocale === item.value
                ? 'bg-primary text-primary-foreground shadow-[0_8px_18px_hsl(var(--primary)/0.18)]'
                : 'text-muted hover:bg-surface-muted hover:text-text'
            "
            @click="emit('changeLocale', item.value)"
          >
            {{ item.label }}
          </button>
        </div>

        <div ref="userMenuRef" class="relative">
          <button
            type="button"
            class="flex items-center gap-2 rounded border border-border bg-surface/82 px-2.5 py-1.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
            :disabled="loggingOut"
            @click="toggleUserMenu"
          >
            <span
              class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/18 bg-[linear-gradient(135deg,hsl(var(--primary)/0.18),hsl(var(--accent)/0.2))] text-xs font-semibold tracking-[0.08em] text-primary"
            >
              {{ userInitials }}
            </span>
            <p class="hidden max-w-28 truncate text-sm font-medium text-text sm:block">{{ username }}</p>
            <span class="hidden text-xs text-muted transition-transform sm:inline-flex" :class="userMenuOpen ? 'rotate-180' : ''" aria-hidden="true">
              <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M7 10l5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </button>

          <Transition name="user-menu">
            <div
              v-if="userMenuOpen"
              class="absolute right-0 top-[calc(100%+0.5rem)] z-50 min-w-[12rem] rounded border border-border-strong bg-surface-elevated p-2 shadow-panel"
            >
              <button
                type="button"
                class="flex w-full items-center justify-between rounded px-3 py-2 text-sm text-text transition-colors hover:bg-surface-muted"
                @click="goToProfile"
              >
                <span>{{ t('auth.profileCenter') }}</span>
                <svg viewBox="0 0 24 24" class="h-4 w-4 text-muted" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                class="mt-1 flex w-full items-center justify-between rounded px-3 py-2 text-sm text-text transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="loggingOut"
                @click="emit('logout'); userMenuOpen = false"
              >
                <span>{{ t('auth.logout') }}</span>
                <span v-if="loggingOut" class="text-xs text-muted">{{ t('auth.loggingOut') }}</span>
              </button>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.user-menu-enter-active,
.user-menu-leave-active,
.nav-menu-enter-active,
.nav-menu-leave-active {
  transition:
    opacity 180ms ease-out,
    transform 180ms ease-out;
}

.user-menu-enter-from,
.user-menu-leave-to,
.nav-menu-enter-from,
.nav-menu-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .user-menu-enter-active,
  .user-menu-leave-active,
  .nav-menu-enter-active,
  .nav-menu-leave-active {
    transition: none;
  }

  .user-menu-enter-from,
  .user-menu-leave-to,
  .nav-menu-enter-from,
  .nav-menu-leave-to {
    transform: none;
  }
}
</style>
