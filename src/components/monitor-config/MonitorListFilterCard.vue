<script setup lang="ts">
import { AppButton, AppCard, AppInput, AppSelect } from '../ui'

interface MonitorListFilterModel {
  q: string
  chain: string
  enabled: string
  limit: string
}

const props = defineProps<{
  modelValue: MonitorListFilterModel
  chainPlaceholder: string
  keywordPlaceholder: string
  limitPlaceholder: string
  enabledOptions: Array<{ label: string; value: string | number }>
  loading?: boolean
  showExactSearch?: boolean
  searchLabel: string
  exactSearchLabel?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: MonitorListFilterModel]
  search: []
  searchExact: []
}>()

function patchModel(patch: Partial<MonitorListFilterModel>) {
  emit('update:modelValue', {
    ...props.modelValue,
    ...patch,
  })
}
</script>

<template>
  <AppCard>
    <div class="space-y-4">
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <AppInput
          :model-value="modelValue.q"
          type="text"
          :placeholder="keywordPlaceholder"
          class="min-w-0"
          @update:model-value="(value) => patchModel({ q: value })"
        />
        <AppInput
          :model-value="modelValue.chain"
          type="text"
          :placeholder="chainPlaceholder"
          class="min-w-0"
          @update:model-value="(value) => patchModel({ chain: value })"
        />
        <AppSelect
          :model-value="modelValue.enabled"
          :options="enabledOptions"
          @update:model-value="(value) => patchModel({ enabled: value })"
        />
        <AppInput
          :model-value="modelValue.limit"
          type="number"
          min="1"
          :placeholder="limitPlaceholder"
          class="min-w-0"
          @update:model-value="(value) => patchModel({ limit: value })"
        />
      </div>

      <div class="flex flex-wrap gap-3">
        <AppButton variant="secondary" :disabled="loading" @click="emit('search')">
          {{ searchLabel }}
        </AppButton>
        <AppButton v-if="showExactSearch" variant="secondary" :disabled="loading" @click="emit('searchExact')">
          {{ exactSearchLabel }}
        </AppButton>
      </div>
    </div>
  </AppCard>
</template>
