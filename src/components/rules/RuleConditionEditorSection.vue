<script setup lang="ts">
import { ref } from 'vue'

import type { AlertRuleType } from '../../types'
import { AppButton, AppInput, AppSelect } from '../ui'

type RuleFormModel = {
  type: AlertRuleType
  conditionJson: string
}

type PriceThresholdFields = {
  symbol: string
  op: string
  threshold: string
  cooldownSec: string
}

type EventConditionRow = {
  key: number
  field: string
  op: string
  valueInput: string
}

const props = defineProps<{
  t: (key: string) => string
  form: RuleFormModel
  parseError: string
  jsonStatusLabel: string
  jsonLineCount: number
  isPriceRule: boolean
  priceThresholdFields: PriceThresholdFields
  operatorOptions: ReadonlyArray<{ label: string; value: string }>
  eventConditionRows: EventConditionRow[]
  eventFieldOptions: Array<{ label: string; value: string }>
  eventOperatorOptions: Array<{ label: string; value: string }>
  normalizedConditionJson: string
  addEventCondition: () => void
  removeEventCondition: (index: number) => void
}>()

const emit = defineEmits<{
  format: []
  reset: []
}>()

const activeTab = ref<'structured' | 'json' | 'preview'>('structured')

function isArrayOperator(op: string) {
  return op === 'in' || op === 'not_in'
}
</script>

<template>
  <section class="ui-panel flex min-h-[38rem] flex-col overflow-hidden border-border/80 bg-surface/76">
    <div class="border-b border-border/80 bg-surface-muted/42 px-4 py-3">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 class="text-sm font-semibold text-text">{{ props.t('rules.conditionEditor') }}</h3>
        </div>
        <div class="flex flex-wrap items-center gap-2 lg:justify-end">
          <div class="grid grid-cols-3 border border-border/80 bg-surface p-1">
            <button
              type="button"
              class="px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="activeTab === 'structured' ? 'bg-primary/12 text-primary' : 'text-muted hover:bg-surface-muted/70 hover:text-text'"
              @click="activeTab = 'structured'"
            >
              {{ props.t('rules.conditionEditor') }}
            </button>
            <button
              type="button"
              class="px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="activeTab === 'json' ? 'bg-primary/12 text-primary' : 'text-muted hover:bg-surface-muted/70 hover:text-text'"
              @click="activeTab = 'json'"
            >
              JSON
            </button>
            <button
              type="button"
              class="px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="activeTab === 'preview' ? 'bg-primary/12 text-primary' : 'text-muted hover:bg-surface-muted/70 hover:text-text'"
              @click="activeTab = 'preview'"
            >
              {{ props.t('rules.normalizedPreview') }}
            </button>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <AppButton size="sm" variant="secondary" @click="emit('format')">
              {{ props.t('rules.formatJson') }}
            </AppButton>
            <AppButton size="sm" variant="secondary" @click="emit('reset')">
              {{ props.t('rules.resetTemplate') }}
            </AppButton>
          </div>
        </div>
      </div>
    </div>

    <div class="flex flex-1 flex-col space-y-4 p-4">
      <div
        v-if="activeTab === 'structured' && props.isPriceRule"
        class="flex min-h-[30rem] flex-col border border-border/80 bg-surface-muted/42"
      >
        <div class="flex items-center justify-between border-b border-border/70 px-3 py-2.5">
          <h4 class="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{{ props.t('rules.priceThresholdConfig') }}</h4>
          <span class="font-mono text-[11px] text-muted">PRICE</span>
        </div>

        <div class="grid gap-0 border-b border-border/70 md:grid-cols-[1.1fr_1fr]">
          <label class="border-b border-border/70 px-3 py-3 md:border-b-0 md:border-r">
            <span class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{{ props.t('rules.symbol') }}</span>
            <AppInput
              v-model="props.priceThresholdFields.symbol"
              type="text"
              placeholder="BTC-USDT"
              class="font-mono"
            />
          </label>

          <div class="px-3 py-3">
            <span class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{{ props.t('rules.operator') }}</span>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="option in props.operatorOptions"
                :key="option.value"
                type="button"
                class="border px-3 py-2 text-left text-sm font-medium transition-colors"
                :class="
                  props.priceThresholdFields.op === option.value
                    ? 'border-primary/30 bg-primary/10 text-text'
                    : 'border-border bg-surface text-muted hover:bg-surface-muted hover:text-text'
                "
                @click="props.priceThresholdFields.op = option.value"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="grid gap-0 md:grid-cols-2">
          <label class="border-b border-border/70 px-3 py-3 md:border-b-0 md:border-r">
            <span class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{{ props.t('rules.threshold') }}</span>
            <AppInput v-model="props.priceThresholdFields.threshold" type="text" placeholder="100000" class="font-mono" />
          </label>

          <label class="px-3 py-3">
            <span class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{{ props.t('rules.cooldownSec') }}</span>
            <AppInput v-model="props.priceThresholdFields.cooldownSec" type="number" min="0" placeholder="300" class="font-mono" />
          </label>
        </div>
      </div>

      <div
        v-else-if="activeTab === 'structured'"
        class="flex min-h-[30rem] flex-col border border-border/80 bg-surface-muted/42"
      >
        <div class="flex flex-col gap-3 border-b border-border/70 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 class="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{{ props.t('rules.eventConditionsTitle') }}</h4>
          </div>
          <AppButton size="sm" @click="props.addEventCondition">
            {{ props.t('rules.eventAddCondition') }}
          </AppButton>
        </div>

        <div class="hidden border-b border-border/70 bg-surface/48 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted lg:grid lg:grid-cols-[44px_1.05fr_0.9fr_1.25fr_44px]">
          <span>#</span>
          <span>{{ props.t('rules.eventField') }}</span>
          <span>{{ props.t('rules.eventOperator') }}</span>
          <span>{{ props.t('rules.eventValue') }}</span>
          <span></span>
        </div>

        <div class="flex-1 divide-y divide-border/70">
          <div
            v-for="(row, index) in props.eventConditionRows"
            :key="row.key"
            class="bg-surface/72 px-3 py-3"
          >
            <div class="grid gap-3 lg:grid-cols-[44px_1.05fr_0.9fr_1.25fr_44px] lg:items-center">
              <span class="hidden font-mono text-xs text-muted lg:block">{{ String(index + 1).padStart(2, '0') }}</span>
              <label class="space-y-2">
                <span class="block text-xs font-medium text-muted lg:hidden">{{ props.t('rules.eventField') }}</span>
                <AppSelect
                  v-model="row.field"
                  :options="props.eventFieldOptions"
                />
              </label>

              <label class="space-y-2">
                <span class="block text-xs font-medium text-muted lg:hidden">{{ props.t('rules.eventOperator') }}</span>
                <AppSelect
                  v-model="row.op"
                  :options="props.eventOperatorOptions"
                />
              </label>

              <label class="space-y-2">
                <span class="block text-xs font-medium text-muted lg:hidden">{{ props.t('rules.eventValue') }}</span>
                <AppInput
                  v-model="row.valueInput"
                  type="text"
                  :placeholder="isArrayOperator(row.op) ? 'ETH, BSC' : 'ETH'"
                  class="w-full"
                />
              </label>

              <button
                type="button"
                class="h-10 border border-danger/20 bg-danger/8 px-3 text-sm font-semibold text-danger transition-colors hover:bg-danger/12"
                :title="props.t('rules.eventRemoveCondition')"
                @click="props.removeEventCondition(index)"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="activeTab === 'json'" class="border border-slate-800/90 bg-slate-950 p-3">
        <div class="mb-3 flex items-center justify-between gap-3 border-b border-slate-800/80 pb-2">
          <span class="text-[11px] uppercase tracking-[0.18em] text-slate-400">
            condition.json
          </span>
          <div class="flex items-center gap-2">
            <span
              class="border px-2 py-0.5 text-[11px] font-medium"
              :class="
                props.parseError
                  ? 'border-danger/30 bg-danger/10 text-danger'
                  : 'border-success/30 bg-success/10 text-success'
              "
            >
              {{ props.jsonStatusLabel }}
            </span>
            <span class="border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-400">
              {{ props.jsonLineCount }}
            </span>
          </div>
        </div>

        <textarea
          v-model="props.form.conditionJson"
          rows="22"
          class="min-h-[560px] w-full border border-slate-800/0 bg-transparent px-2 py-2 font-mono text-sm leading-7 text-slate-100 transition-colors focus:border-primary/0 focus-visible:outline-none"
          spellcheck="false"
        ></textarea>
      </div>

      <div v-else class="border border-border/80 bg-surface-muted/52 p-3">
        <div class="flex items-center justify-between gap-3">
          <h4 class="text-sm font-semibold text-text">{{ props.t('rules.normalizedPreview') }}</h4>
          <span
            class="border px-2.5 py-1 text-[11px] font-medium"
            :class="
              props.parseError
                ? 'border-danger/20 bg-danger/10 text-danger'
                : 'border-success/20 bg-success/10 text-success'
            "
          >
            {{ props.parseError ? props.t('rules.invalidJson') : props.t('rules.validJson') }}
          </span>
        </div>

        <pre
          v-if="props.normalizedConditionJson"
          class="mt-3 max-h-[34rem] min-h-[22rem] overflow-auto border border-slate-800 bg-slate-950 p-3 text-xs leading-6 text-slate-100"
        >{{ props.normalizedConditionJson }}</pre>
        <div
          v-else
          class="mt-3 border border-dashed border-border/80 bg-surface px-4 py-8 text-sm leading-6 text-muted"
        >
          {{ props.t('rules.normalizedPreviewEmpty') }}
        </div>
      </div>
    </div>
  </section>
</template>
