export interface AuthState {
  username: string | null
  role: 'admin' | 'operator' | 'viewer' | null
}

export interface ApiResponse<T> {
  data: T
}

export interface LicenseData {
  plan: string
  features: string
  expires_at: string
  signature: string
}
