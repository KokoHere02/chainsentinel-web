<script setup lang="ts">
import { AppEmptyState, PageHeader } from '../components/ui'
import { useRulesPageContext } from '../composables/useRulesPage'

const { t } = useRulesPageContext()
</script>

<template>
  <PageHeader :title="t('rules.ruleDetail')" :description="t('rules.ruleDetailLoadedFrom')" />
  <AppEmptyState class="mt-6" :title="t('rules.selectRule')" />
</template>
