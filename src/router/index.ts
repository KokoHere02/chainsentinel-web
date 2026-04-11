import { createRouter, createWebHistory } from 'vue-router'

import ConsoleLayout from '../layouts/ConsoleLayout.vue'
import NotFoundView from '../views/NotFoundView.vue'
import { consoleRoutes } from './routes'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: ConsoleLayout,
      children: consoleRoutes,
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
      meta: { titleKey: 'routes.notFound' },
    },
  ],
  scrollBehavior(to, from) {
    if (
      to.path.startsWith('/monitor-rules') &&
      from.path.startsWith('/monitor-rules')
    ) {
      return false
    }

    return { top: 0 }
  },
})
