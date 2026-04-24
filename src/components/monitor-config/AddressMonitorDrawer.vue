<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { AppButton, AppInput, AppSelect } from '../ui'
import type { ChainConfig } from '../../types'
import { computed } from 'vue'

const props = defineProps<{
  modelValue: {
    address: string
    tag: string
    enabled: boolean
    scopes: Array<{
      chain: string
      network: string
      enabled: boolean
      tokens: Array<{
        tokenContract: string
        symbol: string
        decimals: string
        enabled: boolean
      }>
    }>
  }
  chains: ChainConfig[]
  submitting: boolean
}>()

const emit = defineEmits(['close', 'submit', 'update:modelValue'])

const { t } = useI18n()

const chainOptions = computed(() => {
  const seen = new Set<string>()
  return props.chains
    .filter(c => {
      if (seen.has(c.chain)) return false
      seen.add(c.chain)
      return true
    })
    .map(c => ({ label: c.chain, value: c.chain }))
})

function getNetworkOptions(chain: string) {
  return props.chains
    .filter(c => c.chain === chain)
    .map(c => ({ label: c.network, value: c.network }))
}

function addScope() {
  const newValue = { ...props.modelValue }
  newValue.scopes.push({
    chain: chainOptions.value[0]?.value || 'ETH',
    network: 'mainnet',
    enabled: true,
    tokens: []
  })
  emit('update:modelValue', newValue)
}

function removeScope(index: number) {
  if (confirm(t('monitorConfig.batchAddressConfirmDeleteScope'))) {
    const newValue = { ...props.modelValue }
    newValue.scopes.splice(index, 1)
    emit('update:modelValue', newValue)
  }
}

function addToken(scopeIndex: number) {
  const newValue = { ...props.modelValue }
  newValue.scopes[scopeIndex].tokens.push({
    tokenContract: 'NATIVE',
    symbol: '',
    decimals: '18',
    enabled: true
  })
  emit('update:modelValue', newValue)
}

function removeToken(scopeIndex: number, tokenIndex: number) {
  if (confirm(t('monitorConfig.batchAddressConfirmDeleteToken'))) {
    const newValue = { ...props.modelValue }
    newValue.scopes[scopeIndex].tokens.splice(tokenIndex, 1)
    emit('update:modelValue', newValue)
  }
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm transition-opacity">
    <Transition
      appear
      enter-active-class="transform transition ease-out duration-300"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transform transition ease-in duration-200"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full"
    >
      <aside class="flex h-full w-full max-w-2xl flex-col bg-card shadow-2xl overflow-hidden">
        <header class="border-b px-6 py-4">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-lg font-semibold text-card-foreground">
                {{ t('monitorConfig.batchAddressTitle') }}
              </h2>
              <p class="text-sm text-muted">
                {{ t('monitorConfig.batchAddressSubtitle') }}
              </p>
            </div>
            <button
              class="rounded-md p-2 text-muted hover:bg-accent hover:text-accent-foreground"
              @click="emit('close')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </header>

        <div class="flex-1 overflow-y-auto p-6 space-y-8">
          <!-- Level 1: Address -->
          <section class="space-y-4">
            <h3 class="flex items-center text-sm font-semibold text-primary">
              <span class="mr-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs">1</span>
              {{ t('monitorConfig.treeTypeAddress') }}
            </h3>
            <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <AppInput
                v-model="modelValue.address"
                :label="t('monitorConfig.addressValue')"
                placeholder="0x..."
              />
              <AppInput
                v-model="modelValue.tag"
                :label="t('monitorConfig.addressTag')"
                placeholder="Wallet Tag"
              />
            </div>
          </section>

          <!-- Level 2: Scopes -->
          <section class="space-y-5">
            <div class="flex items-center justify-between">
              <h3 class="flex items-center text-sm font-semibold text-primary">
                <span class="mr-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs">2</span>
                {{ t('monitorConfig.scopeConfig') }}
              </h3>
              <AppButton variant="secondary" size="sm" @click="addScope">
                + {{ t('monitorConfig.batchAddressAddScope') }}
              </AppButton>
            </div>

            <div v-for="(scope, sIdx) in modelValue.scopes" :key="sIdx" class="rounded-xl border bg-accent/20 p-5 space-y-5 shadow-sm">
              <div class="flex items-start justify-between">
                <h4 class="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
                  {{ t('monitorConfig.batchAddressScopeTitle', { index: sIdx + 1 }) }}
                </h4>
                <button class="text-destructive hover:text-destructive/80 transition-colors text-xs font-medium" @click="removeScope(sIdx)">
                  {{ t('common.delete') }}
                </button>
              </div>

              <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <AppSelect
                  v-model="scope.chain"
                  :label="t('monitorConfig.scopeChain')"
                  :options="chainOptions"
                />
                <AppSelect
                  v-model="scope.network"
                  :label="t('monitorConfig.scopeNetwork')"
                  :options="getNetworkOptions(scope.chain)"
                />
              </div>

              <!-- Level 3: Tokens -->
              <div class="pl-6 border-l-2 border-primary/10 space-y-4">
                <div class="flex items-center justify-between">
                  <h5 class="text-[10px] font-bold uppercase tracking-wider text-muted/60">
                    {{ t('monitorConfig.scopeTokenConfig') }}
                  </h5>
                  <AppButton variant="ghost" size="sm" class="h-7 text-[10px] px-2" @click="addToken(sIdx)">
                    + {{ t('monitorConfig.batchAddressAddToken') }}
                  </AppButton>
                </div>

                <div v-for="(token, tIdx) in scope.tokens" :key="tIdx" class="grid grid-cols-1 gap-4 rounded-lg border bg-card p-4 sm:grid-cols-4 relative group shadow-sm">
                  <AppInput
                    v-model="token.tokenContract"
                    :label="t('monitorConfig.scopeTokenContract')"
                    class="sm:col-span-2"
                  />
                  <AppInput
                    v-model="token.symbol"
                    :label="t('monitorConfig.tokenSymbol')"
                  />
                  <AppInput
                    v-model="token.decimals"
                    :label="t('monitorConfig.scopeTokenDecimals')"
                    type="number"
                  />
                  <button 
                    class="absolute -top-2 -right-2 hidden group-hover:flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-white shadow-md hover:bg-destructive/90 transition-transform active:scale-95"
                    @click="removeToken(sIdx, tIdx)"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer class="border-t bg-accent/20 px-6 py-4">
          <div class="flex items-center justify-end space-x-3">
            <AppButton variant="secondary" :disabled="submitting" @click="emit('close')">
              {{ t('common.cancel') }}
            </AppButton>
            <AppButton :loading="submitting" @click="emit('submit')">
              {{ submitting ? t('monitorConfig.addressCreating') : t('common.create') }}
            </AppButton>
          </div>
        </footer>
      </aside>
    </Transition>
  </div>
</template>
