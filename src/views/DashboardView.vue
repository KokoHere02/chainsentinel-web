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
        <p class="mt-2 text-sm" :class="item.tone">{{ item.hint }}</p>
      </article>
    </div>

    <div class="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
      <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
        <div class="mb-6 flex items-center justify-between">
          <div>
            <h2 class="text-lg font-semibold text-slate-900">Alert Trend</h2>
            <p class="text-sm text-slate-500">Placeholder for ECharts area</p>
          </div>
          <div class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            24 Hours
          </div>
        </div>

        <div class="flex h-72 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
          Trend chart placeholder
        </div>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
        <h2 class="text-lg font-semibold text-slate-900">Severity Mix</h2>
        <p class="mt-1 text-sm text-slate-500">Current alert distribution</p>

        <div class="mt-6 space-y-4">
          <div
            v-for="item in severities"
            :key="item.label"
            class="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"
          >
            <div class="flex items-center gap-3">
              <span class="h-2.5 w-2.5 rounded-full" :class="item.dot"></span>
              <span class="text-sm font-medium text-slate-700">{{ item.label }}</span>
            </div>
            <span class="text-sm text-slate-500">{{ item.value }}</span>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
const stats = [
  { label: 'Alerts Today', value: '1,284', hint: '+12.8% from yesterday', tone: 'text-emerald-600' },
  { label: 'Critical Alerts', value: '32', hint: '4 unresolved incidents', tone: 'text-rose-600' },
  { label: 'Active Rules', value: '126', hint: '91 currently enabled', tone: 'text-slate-500' },
  { label: 'Online Channels', value: '8', hint: 'All delivery channels healthy', tone: 'text-sky-600' },
]

const severities = [
  { label: 'Critical', value: '12%', dot: 'bg-rose-500' },
  { label: 'High', value: '21%', dot: 'bg-orange-500' },
  { label: 'Medium', value: '38%', dot: 'bg-amber-500' },
  { label: 'Low', value: '29%', dot: 'bg-teal-500' },
]
</script>
