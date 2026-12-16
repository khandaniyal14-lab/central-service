import api from './apiClient'
import { AppRecord, CustomerDetail, CustomerSummary, PaymentRecord } from '../types'

export function getInboxPayments() {
  return api.get<PaymentRecord[]>('/admin/inbox/payments')
}

export function approveInboxPayment(paymentId: number) {
  return api.post(`/admin/payments/${paymentId}/approve`)
}

export function deleteInboxPayment(paymentId: number) {
  return api.delete(`/admin/payments/${paymentId}`)
}

export function submitInboxPayment(clientId: number, transactionId: string) {
  return api.post('/admin/payments/submit', {
    client_id: clientId,
    transaction_id: transactionId,
  })
}

export function getCustomers(q?: string) {
  return api.get<CustomerSummary[]>('/admin/customers', {
    params: q ? { q } : undefined,
  })
}

export function getCustomer(clientId: number) {
  return api.get<CustomerDetail>(`/admin/customers/${clientId}`)
}

export function grantLifetime(clientId: number) {
  return api.post(`/admin/customers/${clientId}/grant-lifetime`)
}

export function resetTrial(clientId: number) {
  return api.post(`/admin/customers/${clientId}/reset-trial`)
}

export function revokeCustomer(clientId: number) {
  return api.post(`/admin/customers/${clientId}/revoke`)
}

export function deleteCustomer(clientId: number) {
  return api.delete(`/admin/customers/${clientId}`)
}

export function getApps() {
  return api.get<AppRecord[]>('/admin/apps')
}

export function createApp(name: string) {
  return api.post<{
    project_id: number
    name: string
    api_key: string
    api_key_masked: string
    message: string
  }>('/admin/apps', { name })
}

export function rotateAppKey(projectId: number) {
  return api.post<{
    project_id: number
    name: string
    api_key: string
    api_key_masked: string
    message: string
  }>(`/admin/apps/${projectId}/rotate-key`)
}

export function deleteApp(projectId: number) {
  return api.delete(`/admin/apps/${projectId}`)
}
