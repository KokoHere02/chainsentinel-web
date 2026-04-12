<script setup lang="ts">
import type { AlertRuleSeverity, AlertRuleType } from '../../types'
import { AppCard, AppInput, AppSelect } from '../ui'

type RuleFormModel = {
  name: string
  type: AlertRuleType
  severity: AlertRuleSeverity
  enabled: boolean
}

const props = defineProps<{
  t: (key: string) => string
  form: RuleFormModel
  typeOptions: Array<{ label: string; value: AlertRuleType }>
  typeHints: Record<AlertRuleType, string>
  currentTypeLabel: string
  currentTypeHint: string
  severityOptions: Array<{ label: string; value: AlertRuleSeverity }>
  enabledOptions: Array<{ label: string; value: string }>
  selectedRuleId?: string | null
}>()

const emit = defineEmits<{
  'severity-change': [value: string]
  'enabled-change': [value: string]
}>()
</script>

<template>
  <AppCard class="space-y-6 rounded-[1.75rem] border-border/80 bg-surface/96 shadow-[0_18px_48px_rgba(15,23,42,0.06)]">
    <div class="space-y-5">
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">{{ props.t('rules.metadataEyebrow') }}</p>
        <h3 class="mt-2 text-lg font-semibold text-text">{{ props.t('rules.basicSettings') }}</h3>
        <p class="mt-1.5 text-sm leading-6 text-muted">{{ props.t('rules.basicSettingsHint') }}</p>
      </div>

      <label class="space-y-2.5">
        <span class="block text-sm font-medium text-text">{{ props.t('rules.name') }}</span>
        <AppInput
          v-model="props.form.name"
          type="text"
          placeholder="rule_eth_sepolia_amount_gte_100wei"
          class="w-full"
        />
      </label>

      <div class="space-y-3">
        <span class="block text-sm font-medium text-text">{{ props.t('rules.type') }}</span>
        <div class="grid gap-2 md:grid-cols-2">
          <button
            v-for="option in props.typeOptions"
            :key="option.value"
            type="button"
            class="rounded-[1rem] border px-4 py-3.5 text-left transition-[border-color,background-color,color,box-shadow] duration-200"
            :class="
              props.form.type === option.value
                ? 'border-primary/35 bg-primary/8 text-text shadow-[0_8px_18px_rgba(14,165,233,0.08)]'
                : 'border-border/80 bg-surface text-muted hover:border-border hover:bg-surface-muted/90 hover:text-text'
            "
            @click="props.form.type = option.value"
          >
            <div class="flex items-center gap-3">
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                :class="
                  props.form.type === option.value
                    ? 'border-primary/60 bg-primary/10'
                    : 'border-border-strong bg-surface'
                "
              ></span>
              <div class="min-w-0">
                <p class="text-sm font-medium">{{ option.label }}</p>
                <p class="mt-1 text-xs text-muted">
                  {{ props.t(props.typeHints[option.value]) }}
                </p>
              </div>
            </div>
            <div
              v-if="props.form.type === option.value"
              class="mt-3 h-1.5 w-12 rounded-full bg-primary/80"
            ></div>
          </button>
        </div>

        <div class="rounded-[1rem] border border-border/80 bg-surface-muted/55 px-4 py-3.5">
          <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/80">
            {{ props.t('rules.type') }}
          </p>
          <p class="mt-2 text-sm font-semibold text-text">{{ props.currentTypeLabel }}</p>
          <p class="mt-1.5 text-sm leading-6 text-muted">{{ props.currentTypeHint }}</p>
        </div>
      </div>

      <div class="grid gap-5 md:grid-cols-2">
        <div class="space-y-3">
          <span class="block text-sm font-medium text-text">{{ props.t('rules.severity') }}</span>
          <AppSelect
            :model-value="props.form.severity"
            :options="props.severityOptions"
            @update:model-value="emit('severity-change', $event)"
          />
        </div>

        <div class="space-y-3">
          <span class="block text-sm font-medium text-text">{{ props.t('rules.status') }}</span>
          <AppSelect
            :model-value="String(props.form.enabled)"
            :options="props.enabledOptions"
            @update:model-value="emit('enabled-change', $event)"
          />
        </div>
      </div>

      <div
        v-if="props.selectedRuleId"
        class="rounded-[1rem] border border-border/80 bg-surface-muted/55 px-4 py-3.5"
      >
        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/80">
          {{ props.t('rules.targetRuleId') }}
        </p>
        <p class="mt-2 text-sm font-semibold text-text">{{ props.selectedRuleId }}</p>
      </div>
    </div>
  </AppCard>
</template>
