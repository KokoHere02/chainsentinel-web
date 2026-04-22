<script setup lang="ts">
import AppEmptyState from './AppEmptyState.vue'
import AppLoadingState from './AppLoadingState.vue'
import DataTableShell from './DataTableShell.vue'

defineProps<{
  columnsClass: string
  headers: string[]
  headerAlignClasses?: string[]
  headerGapClass?: string
  loading: boolean
  loadingLabel: string
  emptyTitle: string
  rows: unknown[]
}>()
</script>

<template>
  <DataTableShell
    :columns-class="columnsClass"
    :headers="headers"
    :header-align-classes="headerAlignClasses"
    :header-gap-class="headerGapClass"
  >
    <AppLoadingState v-if="loading" :label="loadingLabel" />
    <AppEmptyState v-else-if="rows.length === 0" :title="emptyTitle" />
    <template v-else>
      <slot />
    </template>
  </DataTableShell>
</template>
