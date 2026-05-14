<script setup lang="ts">
import { AppEmptyState } from '../components/ui'
import { useRulesPageContext } from '../composables/useRulesPage'

const { t } = useRulesPageContext()
</script>

<template>
  <div class="border-y border-border/60 py-10">
    <AppEmptyState :title="t('rules.selectRule')" />
  </div>
</template>
