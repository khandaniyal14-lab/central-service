import api from './apiClient'

export interface LicensePayload {
  client_id: number
  plan: string
  features: string
  expires_at: string
}

export function generateLicense(clientId: number) {
  return api.get(`/license/generate/${clientId}`)
}

export function getLicense(clientId: number) {
  return api.get(`/license/${clientId}`)
}

export function getLicenses() {
  return api.get('/license/list')
}

export function createLicense(payload: LicensePayload) {
  return api.post('/license/create', payload)
}

export function deleteLicense(licenseId: number) {
  return api.delete(`/license/record/${licenseId}`)
}
