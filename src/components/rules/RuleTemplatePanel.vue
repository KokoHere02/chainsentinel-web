<script setup lang="ts">
import { AppAlert, AppButton, AppCard } from '../ui'
import type { AlertRuleSeverity, AlertRuleTemplate, AlertRuleType } from '../../types'

const props = defineProps<{
  t: (key: string) => string
  isEditMode: boolean
  payloadPreview: Record<string, unknown> | null
  payloadPreviewHint: string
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
  <div
    class="grid gap-6"
    :class="
      props.isEditMode
        ? ''
        : 'xl:grid-cols-[minmax(0,0.92fr)_minmax(360px,1.08fr)] xl:items-start'
    "
  >
    <AppCard
      muted
      class="space-y-4 rounded-[1.7rem] border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface)/0.94),hsl(var(--surface-muted)/0.78))] shadow-[0_20px_48px_rgba(15,23,42,0.08)]"
    >
      <div>
        <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ props.t('rules.transportEyebrow') }}</p>
        <h3 class="mt-2 text-base font-semibold text-text">{{ props.t('rules.payloadPreview') }}</h3>
        <p class="mt-1 text-sm leading-6 text-muted">{{ props.payloadPreviewHint }}</p>
      </div>

      <div v-if="props.payloadPreview" class="space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full border border-border/80 bg-surface px-3 py-1 text-xs font-medium text-muted">
            {{ props.t('rules.requestMethod') }}: {{ props.requestMethodLabel }}
          </span>
          <span class="rounded-full border border-border/80 bg-surface px-3 py-1 text-xs font-medium text-muted">
            {{ props.t('rules.payloadEnabled') }}:
            {{ props.payloadPreview.enabled ? props.t('common.enabled') : props.t('common.disabled') }}
          </span>
          <span class="rounded-full border border-border/80 bg-surface px-3 py-1 text-xs font-medium text-muted">
            {{ props.t('rules.payloadName') }}:
            {{ props.payloadPreview.name || props.t('common.empty') }}
          </span>
        </div>

        <pre
          class="overflow-auto rounded-[1.4rem] border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-slate-100"
        >{{ JSON.stringify(props.payloadPreview, null, 2) }}</pre>
      </div>

      <AppAlert v-else>
        {{ props.t('rules.payloadInvalid') }}
      </AppAlert>
    </AppCard>

    <AppCard
      v-if="!props.isEditMode"
      muted
      class="self-start rounded-[1.6rem] border-border/80 bg-surface/92 shadow-[0_16px_40px_rgba(15,23,42,0.05)] xl:sticky xl:top-24"
    >
      <div class="space-y-4 border-b border-border/70 pb-5">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">
              {{ props.t('rules.templates') }}
            </p>
            <h3 class="mt-2 text-base font-semibold text-text">{{ props.t('rules.templates') }}</h3>
            <p class="mt-1 text-sm leading-6 text-muted">{{ props.t('rules.templatesHint') }}</p>
          </div>
          <span class="rounded-full border border-border/70 bg-surface-muted/90 px-3 py-1 text-xs font-medium text-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
            {{ props.ruleTemplates.length }}
          </span>
        </div>

        <div class="rounded-[1rem] border border-border/70 bg-surface-muted/60 px-4 py-3 text-sm leading-6 text-muted">
          {{ props.t('rules.templateApplyAction') }} / {{ props.t('common.use') }}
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
        class="mt-5 space-y-3 xl:max-h-[42rem] xl:overflow-auto xl:pr-1"
      >
        <div
          v-for="template in props.ruleTemplates"
          :key="template.key"
          class="group rounded-[1.2rem] border border-border/70 bg-surface/94 px-4 py-4 transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/15 hover:bg-surface hover:shadow-[0_16px_32px_rgba(14,165,233,0.08)]"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0">
              <div class="inline-flex rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                {{ getTemplateTypeLabel(template) }}
              </div>
              <p class="mt-3 text-sm font-semibold text-text">{{ template.name }}</p>
              <p class="mt-2 line-clamp-2 text-sm leading-6 text-muted">{{ template.description }}</p>
            </div>
          </div>

          <div class="mt-4 flex flex-wrap items-center gap-2">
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
    </AppCard>
  </div>
</template>
