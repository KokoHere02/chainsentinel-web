import { createRouter, createWebHistory } from 'vue-router'

import { validateStoredAuthSession } from '../api/auth'
import ConsoleLayout from '../layouts/ConsoleLayout.vue'
import { hasStoredAuthSession } from '../utils/authSession'
import NotFoundView from '../views/NotFoundView.vue'
import { consoleRoutes } from './routes'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { titleKey: 'routes.login', public: true },
    },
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

router.beforeEach(async (to) => {
  const hasSession = hasStoredAuthSession()
  const isPublicRoute = Boolean((to.meta as { public?: boolean } | undefined)?.public)

  if (!isPublicRoute && !hasSession) {
    return {
      name: 'login',
      query: {
        redirect: to.fullPath,
      },
    }
  }

  if (!isPublicRoute && hasSession) {
    const validationResult = await validateStoredAuthSession()

    if (validationResult.status === 'valid' || validationResult.status === 'network-error') {
      return true
    }

    if (validationResult.status === 'invalid') {
      return {
        name: 'login',
        query: {
          redirect: to.fullPath,
        },
      }
    }
  }

  return true
})
