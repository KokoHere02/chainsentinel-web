<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <main class="flex min-h-screen items-center justify-center px-6 py-12">
    <section class="w-full max-w-xl rounded-[2rem] border border-border/80 bg-surface/88 p-10 text-center shadow-[var(--shadow-panel)] backdrop-blur-xl">
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-[1.4rem] border border-primary/25 bg-primary/10 text-primary">
        404
      </div>
      <h1 class="mt-6 text-3xl font-semibold tracking-[-0.03em] text-text">{{ t('notFound.title') }}</h1>
      <p class="mt-3 text-base leading-7 text-muted">
        {{ t('notFound.description') }}
      </p>

      <RouterLink
        to="/"
        class="mt-8 inline-flex rounded-xl border border-primary/35 bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-[0_14px_30px_hsl(var(--primary)/0.22)]"
      >
        {{ t('notFound.backHome') }}
      </RouterLink>
    </section>
  </main>
</template>
