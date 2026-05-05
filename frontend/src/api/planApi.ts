import api from './apiClient'

export function createPlan(name: string, features: string, price: number) {
  return api.post('/plan/create', {
    name,
    features,
    price
  })
}
