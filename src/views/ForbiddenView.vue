<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <main class="flex min-h-screen items-center justify-center px-6 py-12">
    <section class="w-full max-w-2xl overflow-hidden rounded-[2rem] border border-border/80 bg-surface/88 shadow-[var(--shadow-panel)] backdrop-blur-xl">
      <div class="relative overflow-hidden border-b border-border/70 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.16),transparent_30%),linear-gradient(135deg,hsl(var(--surface)),hsl(var(--surface-muted)/0.94))] px-8 py-10">
        <div class="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:22px_22px] opacity-20"></div>
        <div class="relative">
          <div class="inline-flex h-14 w-14 items-center justify-center rounded-[1.4rem] border border-primary/25 bg-primary/10 text-lg font-semibold text-primary">
            403
          </div>
          <h1 class="mt-6 text-3xl font-semibold tracking-[-0.03em] text-text">{{ t('forbidden.title') }}</h1>
          <p class="mt-3 max-w-xl text-base leading-7 text-muted">
            {{ t('forbidden.description') }}
          </p>
        </div>
      </div>

      <div class="px-8 py-8">
        <div class="rounded-[1.35rem] border border-border/70 bg-surface-muted/52 p-5">
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{{ t('forbidden.hintEyebrow') }}</p>
          <p class="mt-3 text-sm leading-7 text-text">
            {{ t('forbidden.hintDescription') }}
          </p>
        </div>

        <div class="mt-8 flex flex-wrap gap-3">
          <RouterLink
            to="/"
            class="inline-flex rounded-xl border border-primary/35 bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-[0_14px_30px_hsl(var(--primary)/0.22)]"
          >
            {{ t('forbidden.backHome') }}
          </RouterLink>
          <RouterLink
            to="/profile"
            class="inline-flex rounded-xl border border-border/80 bg-surface px-5 py-3 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
          >
            {{ t('forbidden.goProfile') }}
          </RouterLink>
        </div>
      </div>
    </section>
  </main>
</template>
