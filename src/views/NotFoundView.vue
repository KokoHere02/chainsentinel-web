<template>
  <main class="flex min-h-screen items-center justify-center px-6 py-12">
    <section class="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-soft">
      <p class="text-sm font-medium uppercase tracking-[0.18em] text-slate-400">404</p>
      <h1 class="mt-4 text-3xl font-semibold tracking-tight text-slate-900">Page not found</h1>
      <p class="mt-3 text-base text-slate-500">
        The page you requested does not exist in the current console scaffold.
      </p>

      <RouterLink
        to="/"
        class="mt-8 inline-flex rounded-xl bg-brand-600 px-5 py-3 text-sm font-medium text-white"
      >
        Back to Dashboard
      </RouterLink>
    </section>
  </main>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>
