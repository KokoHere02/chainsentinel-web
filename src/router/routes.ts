import type { RouteRecordRaw } from 'vue-router'

export type AppRouteMeta = {
  titleKey: string
  navLabelKey?: string
  requiredPermissions?: string[]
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
      requiredPermissions: ['monitor:write'],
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
    path: 'trade-accounts',
    name: 'trade-accounts',
    component: () => import('../views/TradeAccountsView.vue'),
    meta: {
      titleKey: 'routes.tradeAccounts',
      navLabelKey: 'nav.tradeAccounts',
      requiredPermissions: ['trade:account'],
    } satisfies AppRouteMeta,
  },
  {
    path: 'trade-orders',
    name: 'trade-orders',
    component: () => import('../views/TradeOrdersView.vue'),
    meta: {
      titleKey: 'routes.tradeOrders',
      navLabelKey: 'nav.tradeOrders',
      requiredPermissions: ['trade:order'],
    } satisfies AppRouteMeta,
  },
  {
    path: 'trade-assets',
    name: 'trade-assets',
    component: () => import('../views/TradeAssetsView.vue'),
    meta: {
      titleKey: 'routes.tradeAssets',
      navLabelKey: 'nav.tradeAssets',
      requiredPermissions: ['trade:account'],
    } satisfies AppRouteMeta,
  },
  {
    path: 'trade-audit',
    name: 'trade-audit',
    component: () => import('../views/TradeAuditView.vue'),
    meta: {
      titleKey: 'routes.tradeAudit',
      navLabelKey: 'nav.tradeAudit',
      requiredPermissions: ['trade:audit'],
    } satisfies AppRouteMeta,
  },
  {
    path: 'auth-users',
    name: 'auth-users',
    component: () => import('../views/AuthUsersView.vue'),
    meta: {
      titleKey: 'routes.authUsers',
      navLabelKey: 'nav.authUsers',
      requiredPermissions: ['user:manage'],
    } satisfies AppRouteMeta,
  },
  {
    path: 'auth-audit',
    name: 'auth-audit',
    component: () => import('../views/AuthAuditView.vue'),
    meta: {
      titleKey: 'routes.authAudit',
      navLabelKey: 'nav.authAudit',
    } satisfies AppRouteMeta,
  },
  {
    path: 'auth-sessions',
    name: 'auth-sessions',
    component: () => import('../views/AuthSessionsView.vue'),
    meta: {
      titleKey: 'routes.authSessions',
      navLabelKey: 'nav.authSessions',
    } satisfies AppRouteMeta,
  },
  {
    path: 'profile',
    name: 'profile',
    component: () => import('../views/ProfileView.vue'),
    meta: {
      titleKey: 'routes.profile',
    } satisfies AppRouteMeta,
  },
  {
    path: 'monitor-rules',
    name: 'monitor-rules',
    component: () => import('../views/MonitorRulesView.vue'),
    meta: {
      titleKey: 'routes.monitorRules',
      navLabelKey: 'nav.monitorRules',
      requiredPermissions: ['rule:write'],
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
