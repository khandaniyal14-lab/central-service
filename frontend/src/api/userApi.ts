import api from './apiClient'

export interface LoginResponse {
  username: string
  role: 'admin' | 'operator' | 'viewer'
  access_token: string
  token_type: string
}

export function login(username: string, password: string) {
  return api.post<LoginResponse>('/user/login', {
    username,
    password,
  })
}

export function createUser(username: string, password: string, role = 'operator') {
  return api.post('/user/create', {
    username,
    password,
    role,
  })
}
