import { http } from './core/http'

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
  const { data } = await http.get<AlertRule[]>('/api/rules', { params })
  return data
}

export async function getRuleById(id: number | string) {
  const { data } = await http.get<AlertRule>(`/api/rules/${id}`)
  return data
}

export async function createRule(payload: AlertRuleCreatePayload) {
  const { data } = await http.post<AlertRule>('/api/rules', payload)
  return data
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
  const { data } = await http.put<AlertRule>(`/api/rules/${id}`, payload)
  return data
}

export async function deleteRule(id: number | string) {
  const { data } = await http.delete<AlertRule>(`/api/rules/${id}`)
  return data
}

export async function updateRuleCondition(
  id: number | string,
  payload: { condition: AlertRuleConditionPayload },
) {
  const { data } = await http.patch<AlertRule>(`/api/rules/${id}/condition`, payload)
  return data
}

export async function setRuleEnabled(id: number | string, enabled: AlertRuleEnableState) {
  const action = enabled ? 'enable' : 'disable'
  const { data } = await http.patch<AlertRule>(`/api/rules/${id}/${action}`)
  return data
}

export async function getRuleTemplates() {
  const { data } = await http.get<AlertRuleTemplate[]>('/api/rule-templates')
  return data
}

export async function createRuleFromTemplate(payload: CreateRuleFromTemplatePayload) {
  const { data } = await http.post<AlertRule>(
    '/api/rule-templates/from-template',
    payload,
  )
  return data
}

export async function testRuleMatch(
  id: number | string,
  payload: AlertRuleTestPayload,
) {
  const { data } = await http.post<AlertRuleTestResult>(`/api/rules/${id}/test-match`, payload)
  return data
}

export async function testRuleMatchBatch(
  id: number | string,
  payload: AlertRuleTestBatchPayload,
) {
  const { data } = await http.post<AlertRuleTestBatchResult>(
    `/api/rules/${id}/test-match/batch`,
    payload,
  )
  return data
}

export type { AlertRuleType }
