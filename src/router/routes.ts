import type { RouteRecordRaw } from 'vue-router'

type AppRouteMeta = {
  titleKey: string
  navLabelKey?: string
}

export type AppRouteDefinition = Omit<RouteRecordRaw, 'meta' | 'children'> & {
  meta: AppRouteMeta
  children?: AppRouteDefinition[]
}

export const consoleRoutes: AppRouteDefinition[] = [
  {
    path: '',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: {
      titleKey: 'routes.dashboard',
      navLabelKey: 'nav.dashboard',
    },
  },
  {
    path: 'alerts',
    name: 'alerts',
    component: () => import('../views/AlertsView.vue'),
    meta: {
      titleKey: 'routes.alerts',
      navLabelKey: 'nav.alerts',
    },
  },
  {
    path: 'monitor-rules',
    name: 'monitor-rules',
    component: () => import('../views/MonitorRulesView.vue'),
    meta: {
      titleKey: 'routes.monitorRules',
      navLabelKey: 'nav.monitorRules',
    },
    children: [
      {
        path: '',
        name: 'monitor-rules-index',
        component: () => import('../views/MonitorRulePlaceholderView.vue'),
        meta: {
          titleKey: 'routes.monitorRules',
        },
      },
      {
        path: 'create',
        name: 'monitor-rule-create',
        component: () => import('../views/MonitorRuleFormView.vue'),
        meta: {
          titleKey: 'routes.monitorRules',
        },
      },
      {
        path: ':id/edit',
        name: 'monitor-rule-edit',
        component: () => import('../views/MonitorRuleFormView.vue'),
        meta: {
          titleKey: 'routes.monitorRules',
        },
      },
      {
        path: ':id',
        name: 'monitor-rule-detail',
        component: () => import('../views/MonitorRuleDetailView.vue'),
        meta: {
          titleKey: 'routes.monitorRules',
        },
      },
    ],
  },
]
