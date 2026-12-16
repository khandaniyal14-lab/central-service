import api from './apiClient'

export function createClient(name: string, email?: string) {
  return api.post('/client/create', {
    name,
    email
  })
}

export function getClients() {
  return api.get('/client/list')
}

export function deleteClient(clientId: number) {
  return api.delete(`/client/${clientId}`)
}
