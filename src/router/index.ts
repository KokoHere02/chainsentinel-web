import { createRouter, createWebHistory } from 'vue-router'

import ConsoleLayout from '../layouts/ConsoleLayout.vue'
import AlertsView from '../views/AlertsView.vue'
import DashboardView from '../views/DashboardView.vue'
import MonitorRulesView from '../views/MonitorRulesView.vue'
import NotFoundView from '../views/NotFoundView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: ConsoleLayout,
      children: [
        {
          path: '',
          name: 'dashboard',
          component: DashboardView,
          meta: { title: 'Dashboard' },
        },
        {
          path: 'alerts',
          name: 'alerts',
          component: AlertsView,
          meta: { title: 'Alerts Center' },
        },
        {
          path: 'monitor-rules',
          name: 'monitor-rules',
          component: MonitorRulesView,
          meta: { title: 'Monitor Rules' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
      meta: { title: 'Page Not Found' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : 'ChainSentinel'
  document.title = `${title} | ChainSentinel`
})
