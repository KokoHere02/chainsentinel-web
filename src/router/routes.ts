import type { RouteRecordRaw } from 'vue-router'

export type AppRouteMeta = {
  titleKey: string
  navLabelKey?: string
}

export const consoleRoutes: RouteRecordRaw[] = [
  {
    path: '',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: {
      titleKey: 'routes.dashboard',
      navLabelKey: 'nav.dashboard',
    } satisfies AppRouteMeta,
  },
  {
    path: 'alerts',
    name: 'alerts',
    component: () => import('../views/AlertsView.vue'),
    meta: {
      titleKey: 'routes.alerts',
      navLabelKey: 'nav.alerts',
    } satisfies AppRouteMeta,
  },
  {
    path: 'market-analysis',
    name: 'market-analysis',
    component: () => import('../views/MarketAnalysisView.vue'),
    meta: {
      titleKey: 'routes.marketAnalysis',
      navLabelKey: 'nav.marketAnalysis',
    } satisfies AppRouteMeta,
  },
  {
    path: 'events',
    name: 'events',
    component: () => import('../views/EventsView.vue'),
    meta: {
      titleKey: 'routes.events',
      navLabelKey: 'nav.events',
    } satisfies AppRouteMeta,
  },
  {
    path: 'monitor-config',
    name: 'monitor-config',
    component: () => import('../views/MonitorConfigView.vue'),
    meta: {
      titleKey: 'routes.monitorConfig',
      navLabelKey: 'nav.monitorConfig',
    } satisfies AppRouteMeta,
  },
  {
    path: 'health-scanner',
    name: 'health-scanner',
    component: () => import('../views/HealthScannerView.vue'),
    meta: {
      titleKey: 'routes.healthScanner',
      navLabelKey: 'nav.healthScanner',
    } satisfies AppRouteMeta,
  },
  {
    path: 'monitor-rules',
    name: 'monitor-rules',
    component: () => import('../views/MonitorRulesView.vue'),
    meta: {
      titleKey: 'routes.monitorRules',
      navLabelKey: 'nav.monitorRules',
    } satisfies AppRouteMeta,
    children: [
      {
        path: '',
        name: 'monitor-rules-index',
        component: () => import('../views/MonitorRulePlaceholderView.vue'),
        meta: {
          titleKey: 'routes.monitorRules',
        } satisfies AppRouteMeta,
      },
      {
        path: 'create',
        name: 'monitor-rule-create',
        component: () => import('../views/MonitorRuleFormView.vue'),
        meta: {
          titleKey: 'routes.monitorRules',
        } satisfies AppRouteMeta,
      },
      {
        path: ':id/edit',
        name: 'monitor-rule-edit',
        component: () => import('../views/MonitorRuleFormView.vue'),
        meta: {
          titleKey: 'routes.monitorRules',
        } satisfies AppRouteMeta,
      },
      {
        path: ':id',
        name: 'monitor-rule-detail',
        component: () => import('../views/MonitorRuleDetailView.vue'),
        meta: {
          titleKey: 'routes.monitorRules',
        } satisfies AppRouteMeta,
      },
    ],
  },
]
