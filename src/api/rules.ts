import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './core/http'

import type {
  AlertRule,
  AlertRuleConditionPayload,
  AlertRuleCreatePayload,
  AlertRuleEnableState,
  AlertRuleListParams,
  AlertRuleSeverity,
  AlertRuleTemplate,
  AlertRuleTestBatchPayload,
  AlertRuleTestBatchResult,
  AlertRuleTestPayload,
  AlertRuleTestResult,
  CreateRuleFromTemplatePayload,
} from '../types/domain'
import type { AlertRuleType } from '../types/enums'

export async function getRules(params?: AlertRuleListParams) {
  return apiGet<AlertRule[]>('/api/rules', { params })
}

export async function getRuleById(id: number | string) {
  return apiGet<AlertRule>(`/api/rules/${id}`)
}

export async function createRule(payload: AlertRuleCreatePayload) {
  return apiPost<AlertRule>('/api/rules', payload)
}

export async function updateRule(
  id: number | string,
  payload: {
    name: string
    condition: AlertRuleConditionPayload
    severity: AlertRuleSeverity
    enabled: boolean
  },
) {
  return apiPut<AlertRule>(`/api/rules/${id}`, payload)
}

export async function deleteRule(id: number | string) {
  return apiDelete<AlertRule>(`/api/rules/${id}`)
}

export async function updateRuleCondition(
  id: number | string,
  payload: { condition: AlertRuleConditionPayload },
) {
  return apiPatch<AlertRule>(`/api/rules/${id}/condition`, payload)
}

export async function setRuleEnabled(id: number | string, enabled: AlertRuleEnableState) {
  const action = enabled ? 'enable' : 'disable'
  return apiPatch<AlertRule>(`/api/rules/${id}/${action}`)
}

export async function getRuleTemplates() {
  return apiGet<AlertRuleTemplate[]>('/api/rule-templates')
}

export async function createRuleFromTemplate(payload: CreateRuleFromTemplatePayload) {
  return apiPost<AlertRule>(
    '/api/rule-templates/from-template',
    payload,
  )
}

export async function testRuleMatch(
  id: number | string,
  payload: AlertRuleTestPayload,
) {
  return apiPost<AlertRuleTestResult>(`/api/rules/${id}/test-match`, payload)
}

export async function testRuleMatchBatch(
  id: number | string,
  payload: AlertRuleTestBatchPayload,
) {
  return apiPost<AlertRuleTestBatchResult>(
    `/api/rules/${id}/test-match/batch`,
    payload,
  )
}

export type { AlertRuleType }
