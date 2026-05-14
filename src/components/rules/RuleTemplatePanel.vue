<script setup lang="ts">
import { AppAlert, AppButton } from '../ui'
import type { AlertRuleSeverity, AlertRuleTemplate, AlertRuleType } from '../../types'

const props = defineProps<{
  t: (key: string) => string
  isEditMode: boolean
  payloadPreview: Record<string, unknown> | null
  requestMethodLabel: string
  ruleTemplates: AlertRuleTemplate[]
  templateActionError: string
  templatesLoading: boolean
  templateActionKey: string
  alertRuleTypeLabels: Record<AlertRuleType, string>
  alertSeverityLabels: Record<AlertRuleSeverity, string>
}>()

const emit = defineEmits<{
  'apply-template': [template: AlertRuleTemplate]
  'create-from-template': [template: AlertRuleTemplate]
}>()

function getTemplateTypeLabel(template: AlertRuleTemplate) {
  return props.alertRuleTypeLabels[template.type] || String(template.type || '--')
}
</script>

<template>
  <div class="space-y-4">
    <section class="ui-panel space-y-3 border-border/80 bg-surface/76 p-4">
      <div class="flex items-center justify-between gap-3 border-b border-border/70 pb-3">
        <h3 class="text-sm font-semibold text-text">{{ props.t('rules.payloadPreview') }}</h3>
        <span v-if="props.payloadPreview" class="border border-border/80 bg-surface-muted/60 px-2.5 py-1 text-xs font-medium text-muted">
          {{ props.requestMethodLabel }}
        </span>
      </div>

      <div v-if="props.payloadPreview" class="space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="border border-border/80 bg-surface px-2.5 py-1 text-xs font-medium text-muted">
            {{ props.t('rules.payloadEnabled') }}:
            {{ props.payloadPreview.enabled ? props.t('common.enabled') : props.t('common.disabled') }}
          </span>
          <span class="border border-border/80 bg-surface px-2.5 py-1 text-xs font-medium text-muted">
            {{ props.t('rules.payloadName') }}:
            {{ props.payloadPreview.name || props.t('common.empty') }}
          </span>
        </div>

        <pre
          class="max-h-[20rem] overflow-auto border border-slate-800 bg-slate-950 p-3 text-xs leading-6 text-slate-100"
        >{{ JSON.stringify(props.payloadPreview, null, 2) }}</pre>
      </div>

      <AppAlert v-else>
        {{ props.t('rules.payloadInvalid') }}
      </AppAlert>
    </section>

    <section
      v-if="!props.isEditMode"
      class="ui-panel self-start border-border/80 bg-surface/76 p-4 xl:sticky xl:top-24"
    >
      <div class="space-y-3 border-b border-border/70 pb-3">
        <div class="flex items-center justify-between gap-4">
          <h3 class="text-sm font-semibold text-text">{{ props.t('rules.templates') }}</h3>
          <span class="border border-border/70 bg-surface-muted/70 px-2.5 py-1 text-xs font-medium text-muted">
            {{ props.ruleTemplates.length }}
          </span>
        </div>

        <AppAlert v-if="props.templateActionError" class="border-danger/20 bg-danger/8 text-danger shadow-none">
          {{ props.templateActionError }}
        </AppAlert>

        <p v-if="props.templatesLoading" class="text-sm text-muted">
          {{ props.t('common.loading') }}
        </p>

        <p v-else-if="props.ruleTemplates.length === 0" class="text-sm text-muted">
          {{ props.t('rules.templateEmpty') }}
        </p>
      </div>

      <div
        v-if="!props.templatesLoading && props.ruleTemplates.length > 0"
        class="mt-3 space-y-2 xl:max-h-[20rem] xl:overflow-auto xl:pr-1"
      >
        <div
          v-for="template in props.ruleTemplates"
          :key="template.key"
          class="group border border-border/70 bg-surface/88 px-3 py-3 transition-colors duration-200 hover:border-primary/25 hover:bg-surface"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0">
              <div class="inline-flex bg-surface-muted px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                {{ getTemplateTypeLabel(template) }}
              </div>
              <p class="mt-2 truncate text-sm font-semibold text-text">{{ template.name }}</p>
            </div>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-2">
            <AppButton
              size="sm"
              variant="secondary"
              :disabled="Boolean(props.templateActionKey)"
              @click="emit('apply-template', template)"
            >
              {{ props.t('rules.templateApplyAction') }}
            </AppButton>
            <AppButton
              size="sm"
              variant="secondary"
              :disabled="Boolean(props.templateActionKey)"
              @click="emit('create-from-template', template)"
            >
              {{ props.templateActionKey === template.key ? props.t('common.saving') : props.t('common.use') }}
            </AppButton>
            <span class="ml-auto text-xs text-muted">
              {{ props.alertSeverityLabels[template.severity] }}
            </span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
