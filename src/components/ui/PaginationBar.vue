<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from './AppButton.vue'

const props = withDefaults(
  defineProps<{
    summary: string
    prevDisabled?: boolean
    nextDisabled?: boolean
  }>(),
  {
    prevDisabled: false,
    nextDisabled: false,
  },
)

const emit = defineEmits<{
  previous: []
  next: []
}>()

const { t } = useI18n()
const prevText = computed(() => t('common.previous'))
const nextText = computed(() => t('common.next'))
</script>

<template>
  <div class="flex items-center justify-between rounded-[1.2rem] border border-border/80 bg-surface/84 px-4 py-3 text-sm text-muted shadow-soft backdrop-blur-sm">
    <div class="flex items-center gap-3">
      <div class="h-1 w-8 rounded-full bg-primary/40" />
      <span>{{ summary }}</span>
    </div>
    <div class="flex gap-2">
      <AppButton size="sm" variant="secondary" :disabled="prevDisabled" @click="emit('previous')">
        {{ prevText }}
      </AppButton>
      <AppButton size="sm" variant="secondary" :disabled="nextDisabled" @click="emit('next')">
        {{ nextText }}
      </AppButton>
    </div>
  </div>
</template>
