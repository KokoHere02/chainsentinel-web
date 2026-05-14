<script setup lang="ts">
import type { AlertRuleSeverity, AlertRuleType } from '../../types'
import { AppInput, AppSelect } from '../ui'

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
  <section class="ui-panel space-y-4 border-border/80 bg-surface/76 p-4">
    <div class="flex flex-col gap-3 border-b border-border/70 pb-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <p class="text-xs font-semibold text-text">{{ props.t('rules.basicSettings') }}</p>
      </div>
      <span v-if="props.selectedRuleId" class="max-w-full truncate font-mono text-[11px] text-muted">
        {{ props.selectedRuleId }}
      </span>
    </div>

    <div class="space-y-4">
      <label class="space-y-2">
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
            class="border px-3 py-2.5 text-left transition-colors duration-200"
            :class="
              props.form.type === option.value
                ? 'border-primary/45 bg-primary/10 text-text'
                : 'border-border/80 bg-surface text-muted hover:border-border hover:bg-surface-muted/90 hover:text-text'
            "
            @click="props.form.type = option.value"
          >
            <div class="flex items-center gap-3">
              <span
                class="flex h-4 w-4 shrink-0 items-center justify-center border transition-colors"
                :class="
                  props.form.type === option.value
                    ? 'border-primary/60 bg-primary/10'
                    : 'border-border-strong bg-surface'
                "
              ></span>
              <div class="min-w-0">
                <p class="text-sm font-medium">{{ option.label }}</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <div class="space-y-2">
          <span class="block text-sm font-medium text-text">{{ props.t('rules.severity') }}</span>
          <AppSelect
            :model-value="props.form.severity"
            :options="props.severityOptions"
            @update:model-value="emit('severity-change', $event)"
          />
        </div>

        <div class="space-y-2">
          <span class="block text-sm font-medium text-text">{{ props.t('rules.status') }}</span>
          <AppSelect
            :model-value="String(props.form.enabled)"
            :options="props.enabledOptions"
            @update:model-value="emit('enabled-change', $event)"
          />
        </div>
      </div>
    </div>
  </section>
</template>
