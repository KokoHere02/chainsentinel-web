<script setup lang="ts">
import type { AlertRuleType } from '../../types'
import { AppButton, AppCard, AppInput } from '../ui'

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

type AmountFields = {
  chain: string
  network: string
  tokenType: string
  op: string
  threshold: string
  unit: string
  cooldownSec: string
}

const props = defineProps<{
  t: (key: string) => string
  form: RuleFormModel
  parseError: string
  jsonStatusLabel: string
  jsonLineCount: number
  isPriceThresholdRule: boolean
  isAmountRule: boolean
  priceThresholdFields: PriceThresholdFields
  amountFields: AmountFields
  operatorOptions: ReadonlyArray<{ label: string; value: string }>
  normalizedConditionJson: string
}>()

const emit = defineEmits<{
  format: []
  reset: []
}>()
</script>

<template>
  <AppCard
    :padded="false"
    class="overflow-hidden rounded-[1.85rem] border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.98),hsl(var(--surface-muted)/0.75))] shadow-[0_22px_56px_rgba(15,23,42,0.08)]"
  >
    <div class="border-b border-border/80 bg-surface/70 px-5 py-4 sm:px-6">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ props.t('rules.editorSurfaceEyebrow') }}</p>
          <h3 class="mt-2 text-base font-semibold text-text">{{ props.t('rules.conditionEditor') }}</h3>
          <p class="mt-1.5 text-sm leading-6 text-muted">{{ props.t('rules.conditionEditorHint') }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 lg:min-w-[22rem] lg:justify-end">
          <div class="flex flex-wrap items-center gap-2">
            <AppButton size="sm" variant="secondary" @click="emit('format')">
              {{ props.t('rules.formatJson') }}
            </AppButton>
            <AppButton size="sm" variant="secondary" @click="emit('reset')">
              {{ props.t('rules.resetTemplate') }}
            </AppButton>
            <span
              class="rounded-full border px-3 py-1 text-xs font-medium"
              :class="
                props.parseError
                  ? 'border-danger/20 bg-danger/10 text-danger'
                  : 'border-success/20 bg-success/10 text-success'
              "
            >
              {{ props.t('rules.jsonStatus') }}: {{ props.jsonStatusLabel }}
            </span>
            <span class="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
              {{ props.t('rules.lineCount') }}: {{ props.jsonLineCount }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
      <div
        v-if="props.isPriceThresholdRule"
        class="mb-5 rounded-[1.35rem] border border-border/80 bg-[linear-gradient(135deg,hsl(var(--surface-muted)/0.78),transparent)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
      >
        <div class="mb-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ props.t('rules.structuredFieldsEyebrow') }}</p>
          <h4 class="mt-2 text-sm font-semibold text-text">{{ props.t('rules.priceThresholdConfig') }}</h4>
          <p class="mt-1.5 text-sm text-muted">{{ props.t('rules.priceThresholdConfigHint') }}</p>
        </div>

        <div class="grid gap-4 md:grid-cols-2">
          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.symbol') }}</span>
            <AppInput
              v-model="props.priceThresholdFields.symbol"
              type="text"
              placeholder="BTC-USDT"
              class="flex-1"
            />
          </label>

          <div class="space-y-2.5">
            <span class="block text-sm font-medium text-text">{{ props.t('rules.operator') }}</span>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="option in props.operatorOptions"
                :key="option.value"
                type="button"
                class="rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors"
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

          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.threshold') }}</span>
            <AppInput
              v-model="props.priceThresholdFields.threshold"
              type="text"
              placeholder="100000"
              class="flex-1"
            />
          </label>

          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.cooldownSec') }}</span>
            <AppInput
              v-model="props.priceThresholdFields.cooldownSec"
              type="number"
              min="0"
              placeholder="300"
              class="flex-1"
            />
          </label>
        </div>
      </div>

      <div
        v-if="props.isAmountRule"
        class="mb-5 rounded-[1.35rem] border border-border/80 bg-[linear-gradient(135deg,hsl(var(--surface-muted)/0.78),transparent)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
      >
        <div class="mb-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ props.t('rules.structuredFieldsEyebrow') }}</p>
          <h4 class="mt-2 text-sm font-semibold text-text">{{ props.t('rules.amountConfig') }}</h4>
          <p class="mt-1.5 text-sm text-muted">{{ props.t('rules.amountConfigHint') }}</p>
        </div>

        <div class="grid gap-4 md:grid-cols-2">
          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.chain') }}</span>
            <AppInput v-model="props.amountFields.chain" type="text" placeholder="ETH" class="flex-1" />
          </label>

          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.network') }}</span>
            <AppInput v-model="props.amountFields.network" type="text" placeholder="sepolia" class="flex-1" />
          </label>

          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.tokenType') }}</span>
            <AppInput v-model="props.amountFields.tokenType" type="text" placeholder="ETH" class="flex-1" />
          </label>

          <div class="space-y-2.5">
            <span class="block text-sm font-medium text-text">{{ props.t('rules.operator') }}</span>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="option in props.operatorOptions"
                :key="`amount-${option.value}`"
                type="button"
                class="rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors"
                :class="
                  props.amountFields.op === option.value
                    ? 'border-primary/30 bg-primary/10 text-text'
                    : 'border-border bg-surface text-muted hover:bg-surface-muted hover:text-text'
                "
                @click="props.amountFields.op = option.value"
              >
                {{ option.label }}
              </button>
            </div>
          </div>

          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.threshold') }}</span>
            <AppInput v-model="props.amountFields.threshold" type="text" placeholder="100" class="flex-1" />
          </label>

          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.unit') }}</span>
            <AppInput v-model="props.amountFields.unit" type="text" placeholder="wei" class="flex-1" />
          </label>

          <label class="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 md:col-span-2">
            <span class="text-xs font-medium uppercase tracking-[0.08em] text-muted">{{ props.t('rules.cooldownSec') }}</span>
            <AppInput
              v-model="props.amountFields.cooldownSec"
              type="number"
              min="0"
              placeholder="300"
              class="flex-1"
            />
          </label>
        </div>
      </div>

      <div class="grid gap-4 xl:grid-cols-[minmax(0,1.16fr)_minmax(320px,0.84fr)]">
        <div class="rounded-[1.5rem] border border-slate-800/90 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.08),_transparent_24%),linear-gradient(180deg,_rgba(15,23,42,0.98),_rgba(2,6,23,1))] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div class="mb-4 flex items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
            <div class="flex items-center gap-2">
              <span class="h-2.5 w-2.5 rounded-full bg-rose-500"></span>
              <span class="h-2.5 w-2.5 rounded-full bg-amber-400"></span>
              <span class="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
            </div>
            <span class="text-[11px] uppercase tracking-[0.18em] text-slate-400">
              condition.json
            </span>
          </div>

          <textarea
            v-model="props.form.conditionJson"
            rows="18"
            class="min-h-[460px] w-full rounded-[1.15rem] border border-slate-800/0 bg-transparent px-2 py-2 font-mono text-sm leading-7 text-slate-100 transition-colors focus:border-primary/0 focus-visible:outline-none"
            spellcheck="false"
          ></textarea>
        </div>

        <div class="rounded-[1.45rem] border border-border/80 bg-surface-muted/70 p-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">{{ props.t('rules.parsedStateEyebrow') }}</p>
              <h4 class="mt-2 text-base font-semibold text-text">{{ props.t('rules.normalizedPreview') }}</h4>
              <p class="mt-1.5 text-sm leading-6 text-muted">{{ props.t('rules.normalizedPreviewDescription') }}</p>
            </div>
            <span
              class="rounded-full border px-3 py-1 text-[11px] font-medium"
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
            class="mt-4 max-h-[28rem] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100"
          >{{ props.normalizedConditionJson }}</pre>
          <div
            v-else
            class="mt-4 rounded-xl border border-dashed border-border/80 bg-surface px-4 py-8 text-sm leading-6 text-muted"
          >
            {{ props.t('rules.normalizedPreviewEmpty') }}
          </div>
        </div>
      </div>

      <div class="mt-5 rounded-[1.25rem] border border-border/80 bg-surface-muted/62 px-4 py-4">
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">
          {{ props.t('rules.editorNotesEyebrow') }}
        </p>
        <div class="mt-4 grid gap-3 text-sm leading-6 text-muted md:grid-cols-3">
          <p>{{ props.t('rules.editorNoteAlign') }}</p>
          <p>{{ props.t('rules.editorNoteFields') }}</p>
          <p :class="props.parseError ? 'text-danger' : 'text-success'">
            {{
              props.parseError
                ? props.t('rules.editorNoteFixJson')
                : props.t('rules.editorNoteSynced')
            }}
          </p>
        </div>
      </div>
    </div>
  </AppCard>
</template>
