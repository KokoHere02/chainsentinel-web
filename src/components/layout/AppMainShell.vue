<template>
  <div class="relative flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
    <div class="pointer-events-none absolute inset-x-0 top-0 h-px bg-primary/40"></div>

    <main class="relative z-10 flex-1 overflow-y-auto px-3 pb-6 sm:px-4 lg:px-5">
      <div class="mx-auto min-h-full w-full max-w-[1760px]">
        <slot />
      </div>
    </main>
  </div>
</template>
