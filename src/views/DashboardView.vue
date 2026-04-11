<script setup lang="ts">
import { AppCard, PageHeader, StatCard } from '../components/ui'
import { useDashboardPage } from '../composables/useDashboardPage'

const { t, stats, severities } = useDashboardPage()
</script>

<template>
  <section class="space-y-6">
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <StatCard
        v-for="item in stats"
        :key="item.label"
        :label="item.label"
        :value="item.value"
        :hint="item.hint"
        :hint-class="item.tone"
      />
    </div>

    <div class="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
      <AppCard>
        <PageHeader :title="t('dashboard.alertTrend')" :description="t('dashboard.chartPlaceholder')">
          <template #actions>
            <div class="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-muted">
              {{ t('dashboard.last24Hours') }}
            </div>
          </template>
        </PageHeader>

        <div class="mt-6 flex h-72 items-center justify-center rounded-2xl border border-dashed border-border bg-surface-muted text-sm text-muted">
          {{ t('dashboard.chartPlaceholder') }}
        </div>
      </AppCard>

      <AppCard>
        <PageHeader :title="t('dashboard.severityMix')" :description="t('dashboard.severityMixHint')" />

        <div class="mt-6 space-y-4">
          <div
            v-for="item in severities"
            :key="item.label"
            class="flex items-center justify-between rounded-2xl bg-surface-muted px-4 py-3"
          >
            <div class="flex items-center gap-3">
              <span class="h-2.5 w-2.5 rounded-full" :class="item.dot"></span>
              <span class="text-sm font-medium text-text">{{ item.label }}</span>
            </div>
            <span class="text-sm text-muted">{{ item.value }}</span>
          </div>
        </div>
      </AppCard>
    </div>
  </section>
</template>
