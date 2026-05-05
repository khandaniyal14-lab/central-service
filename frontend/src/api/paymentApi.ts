import api from './apiClient'

export function submitPayment(clientId: number, transactionId: string) {
  return api.post('/payment/submit', {
    client_id: clientId,
    transaction_id: transactionId
  })
}

export function approvePayment(requestId: number) {
  return api.post('/payment/approve', {
    request_id: requestId
  })
}
