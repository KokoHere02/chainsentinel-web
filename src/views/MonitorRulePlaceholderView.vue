<script setup lang="ts">
import { AppEmptyState, PageHeader } from '../components/ui'
import { useRulesPageContext } from '../composables/useRulesPage'

const { t } = useRulesPageContext()
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('rules.ruleDetail')" :description="t('rules.ruleDetailLoadedFrom')" />

    <div class="rounded-[1.6rem] border border-dashed border-border/80 bg-[linear-gradient(180deg,hsl(var(--surface-muted)/0.7),transparent)] p-6">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(260px,0.9fr)]">
        <AppEmptyState
          :title="t('rules.selectRule')"
          :description="t('rules.placeholderDescription')"
        />

        <div class="rounded-[1.35rem] border border-border/80 bg-surface/82 px-5 py-5">
          <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">{{ t('rules.workspaceTips') }}</p>
          <div class="mt-4 space-y-3 text-sm leading-6 text-muted">
            <p>{{ t('rules.workspaceTipScan') }}</p>
            <p>{{ t('rules.workspaceTipInspect') }}</p>
            <p>{{ t('rules.workspaceTipCreate') }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
