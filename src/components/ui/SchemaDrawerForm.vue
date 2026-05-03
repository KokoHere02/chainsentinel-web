<script setup lang="ts">
import AppButton from './AppButton.vue'
import AppInput from './AppInput.vue'
import AppSelect from './AppSelect.vue'

type SchemaDrawerField = {
  key: string
  type: 'text' | 'number' | 'boolean'
  placeholder: string
  min?: number
  step?: number
  span?: 1 | 2
  options?: Array<{ label: string; value: string | number }>
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    subtitle?: string
    fields: SchemaDrawerField[]
    formValue: Record<string, unknown>
    fieldErrors?: Record<string, string>
    enabledOptions: Array<{ label: string; value: string | number }>
    submitting?: boolean
    submitDisabled?: boolean
    submitLabel: string
    cancelLabel: string
    helperText?: string
    maxWidthClass?: string
  }>(),
  {
    subtitle: '',
    submitting: false,
    submitDisabled: false,
    helperText: '',
    maxWidthClass: 'max-w-[640px]',
  },
)

const emit = defineEmits<{
  close: []
  submit: []
  fieldChange: [payload: { key: string; value: string | boolean }]
}>()

function toSelectValue(value: unknown) {
  return value ? 'true' : 'false'
}

function onBooleanChange(key: string, value: string) {
  emit('fieldChange', { key, value: value !== 'false' })
}

function onTextChange(key: string, value: string) {
  emit('fieldChange', { key, value })
}
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-40">
    <Transition
      enter-active-class="transition-opacity duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-250 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="pointer-events-auto absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]"
        @click="emit('close')"
      />
    </Transition>
    <Transition
      enter-active-class="transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transform-gpu transition-transform duration-320 ease-in"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full"
    >
      <aside
        v-if="open"
        class="pointer-events-auto absolute right-0 top-0 h-full w-full border-l border-border/80 bg-surface p-5 shadow-soft"
        :class="maxWidthClass"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{{ title }}</p>
            <p v-if="subtitle" class="mt-1 text-xs text-primary/90">{{ subtitle }}</p>
          </div>
          <AppButton variant="secondary" size="sm" @click="emit('close')">{{ cancelLabel }}</AppButton>
        </div>

        <div class="mt-5 grid gap-3 md:grid-cols-2">
          <div
            v-for="field in fields"
            :key="field.key"
            :class="field.span === 2 ? 'md:col-span-2' : ''"
          >
            <label class="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted/80">
              {{ field.placeholder }}
            </label>
            <AppInput
              v-if="(field.type === 'text' || field.type === 'number') && !field.options"
              :model-value="String(formValue[field.key] ?? '')"
              :type="field.type"
              :min="field.type === 'number' ? field.min : undefined"
              :step="field.type === 'number' ? field.step : undefined"
              :disabled="field.disabled"
              placeholder=""
              @update:model-value="onTextChange(field.key, $event)"
            />
            <AppSelect
              v-else
              :model-value="field.type === 'boolean' ? toSelectValue(formValue[field.key]) : String(formValue[field.key] ?? '')"
              :options="field.options || enabledOptions"
              :disabled="field.disabled"
              @update:model-value="field.type === 'boolean' ? onBooleanChange(field.key, $event) : onTextChange(field.key, $event)"
            />
            <p v-if="fieldErrors?.[field.key]" class="mt-1 text-xs text-rose-500">
              {{ fieldErrors[field.key] }}
            </p>
          </div>
        </div>

        <div class="mt-5 flex gap-2">
          <AppButton :disabled="submitting || submitDisabled" @click="emit('submit')">{{ submitLabel }}</AppButton>
          <AppButton variant="secondary" :disabled="submitting" @click="emit('close')">{{ cancelLabel }}</AppButton>
        </div>

        <p v-if="helperText" class="mt-3 text-xs text-muted">{{ helperText }}</p>
      </aside>
    </Transition>
  </div>
</template>
