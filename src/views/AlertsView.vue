<template>
  <section class="space-y-6">
    <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
      <div class="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5 xl:flex-1">
          <div
            v-for="filter in filters"
            :key="filter"
            class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
          >
            {{ filter }}
          </div>
        </div>
        <button class="rounded-xl bg-brand-600 px-4 py-3 text-sm font-medium text-white">
          Search
        </button>
      </div>
    </div>

    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
      <div class="grid grid-cols-[120px_100px_minmax(220px,1fr)_220px_180px_140px] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
        <span>Severity</span>
        <span>Chain</span>
        <span>Target</span>
        <span>Rule</span>
        <span>Alert Time</span>
        <span>Status</span>
      </div>

      <div
        v-for="item in rows"
        :key="item.target"
        class="grid grid-cols-[120px_100px_minmax(220px,1fr)_220px_180px_140px] gap-4 border-b border-slate-100 px-5 py-4 text-sm last:border-b-0 hover:bg-slate-50"
      >
        <span class="font-medium" :class="item.severityClass">{{ item.severity }}</span>
        <span class="text-slate-600">{{ item.chain }}</span>
        <span class="font-mono text-slate-700">{{ item.target }}</span>
        <span class="text-slate-700">{{ item.rule }}</span>
        <span class="text-slate-500">{{ item.time }}</span>
        <span class="text-slate-600">{{ item.status }}</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const filters = ['Time Range', 'Chain', 'Severity', 'Status', 'Search address / tx / rule']

const rows = [
  {
    severity: 'Critical',
    severityClass: 'text-rose-600',
    chain: 'ETH',
    target: '0x91a...e12',
    rule: 'Suspicious Drain',
    time: '2026-04-11 09:21',
    status: 'New',
  },
  {
    severity: 'High',
    severityClass: 'text-orange-600',
    chain: 'Base',
    target: '0x22f...aa9',
    rule: 'High Value Transfer',
    time: '2026-04-11 09:19',
    status: 'Investigating',
  },
  {
    severity: 'Medium',
    severityClass: 'text-amber-600',
    chain: 'BSC',
    target: '0x0be...992',
    rule: 'Frequent Calls',
    time: '2026-04-11 09:12',
    status: 'Acknowledged',
  },
]
</script>
