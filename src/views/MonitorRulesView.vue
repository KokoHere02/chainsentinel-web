<template>
  <section class="space-y-6">
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <article
        v-for="item in stats"
        :key="item.label"
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
      >
        <p class="text-sm text-slate-500">{{ item.label }}</p>
        <p class="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{{ item.value }}</p>
      </article>
    </div>

    <div class="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-lg font-semibold text-slate-900">Rules List</h2>
          <button class="rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white">
            New Rule
          </button>
        </div>

        <div class="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
          Search / Filter placeholder
        </div>

        <div class="space-y-3">
          <article
            v-for="item in rules"
            :key="item.name"
            class="rounded-2xl border border-slate-200 p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
          >
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="font-medium text-slate-900">{{ item.name }}</p>
                <p class="mt-1 text-sm text-slate-500">{{ item.status }} · {{ item.risk }}</p>
              </div>
              <span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {{ item.chain }}
              </span>
            </div>
          </article>
        </div>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
        <h2 class="text-lg font-semibold text-slate-900">Rule Editor</h2>
        <p class="mt-1 text-sm text-slate-500">Placeholder for grouped rule configuration form</p>

        <div class="mt-6 grid gap-4 md:grid-cols-2">
          <div
            v-for="field in fields"
            :key="field"
            class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
          >
            {{ field }}
          </div>
        </div>

        <div class="mt-6 flex justify-end gap-3">
          <button class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700">
            Cancel
          </button>
          <button class="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white">
            Save Rule
          </button>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
const stats = [
  { label: 'Total Rules', value: '126' },
  { label: 'Enabled', value: '91' },
  { label: 'Paused', value: '35' },
  { label: 'Hits 24h', value: '4,928' },
]

const rules = [
  { name: 'Whale Transfer Alert', status: 'Enabled', risk: 'High Risk', chain: 'ETH' },
  { name: 'Contract Interaction Spike', status: 'Enabled', risk: 'Medium', chain: 'Base' },
  { name: 'LP Drain Warning', status: 'Paused', risk: 'Critical', chain: 'BSC' },
]

const fields = [
  'Rule Name',
  'Chain Selector',
  'Monitor Target',
  'Trigger Condition',
  'Notification Channels',
  'Active Time Window',
]
</script>
