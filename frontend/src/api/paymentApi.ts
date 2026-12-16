import api from './apiClient'

export interface PaymentRecord {
  id: number
  client_id: number
  transaction_id: string
  status: string
}

export function submitPayment(clientId: number, transactionId: string) {
  return api.post<{
    payment_id: number
    client_id: number
    transaction_id: string
    status: string
    message: string
  }>('/payment/submit', {
    client_id: clientId,
    transaction_id: transactionId
  })
}

export function approvePayment(requestId: number) {
  return api.post('/payment/approve', {
    request_id: requestId
  })
}

export function getPayments() {
  return api.get<PaymentRecord[]>('/payment/list')
}

export function deletePayment(paymentId: number) {
  return api.delete(`/payment/${paymentId}`)
}
