export interface AuthState {
  username: string | null
  role: 'admin' | 'operator' | 'viewer' | null
  access_token: string | null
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

export interface CustomerSummary {
  id: number
  name: string
  email: string | null
  plan: string | null
  expires_at: string | null
  days_left: number | null
  machine_id: string | null
  project_id: number | null
}

export interface CustomerDetail extends CustomerSummary {
  licenses: Array<{
    id: number
    plan: string
    project_id: number | null
    machine_id: string | null
    expires_at: string | null
    features: string
  }>
  subscriptions: Array<{
    id: number
    plan_id: number
    status: string
    project_id: number | null
    machine_id: string | null
    expires_at: string | null
  }>
  payments: Array<{
    id: number
    transaction_id: string
    status: string
  }>
}

export interface AppRecord {
  id: number
  name: string
  api_key_masked: string
}

export interface PaymentRecord {
  id: number
  client_id: number
  transaction_id: string
  status: string
}
