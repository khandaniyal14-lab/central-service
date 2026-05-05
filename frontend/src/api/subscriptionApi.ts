// subscriptionApi.ts
import axios from "axios"

// Signature: (clientId: number, planName: string, expiresAt: string)
// Backend now accepts plan and expires_at as MM/DD/YYYY string.
export const createSubscription = (clientId: number, planName: string, expiresAt: string) => {
  return axios.post("http://127.0.0.1:7000/subscription/create", {
    client_id: clientId,
    plan: planName,
    expires_at: expiresAt
  }, {
    headers: { "Content-Type": "application/json" }
  })
}