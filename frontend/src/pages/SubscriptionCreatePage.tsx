import { useState } from 'react'
import { createSubscription } from '../api/subscriptionApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function SubscriptionCreatePage() {
  const [clientId, setClientId] = useState('')
  const [planName, setPlanName] = useState('')
  const [expiryDate, setExpiryDate] = useState('') // ISO date string
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')

    // Basic validation
    if (!isRequired(clientId) || !isRequired(planName) || !isRequired(expiryDate)) {
      setError('Client ID, plan name, and expiry date are required.')
      return
    }

    const parsedClientId = Number(clientId)
    if (Number.isNaN(parsedClientId)) {
      setError('Client ID must be a valid number.')
      return
    }

    // Optional: validate date
    const expiry = new Date(expiryDate)
    if (isNaN(expiry.getTime())) {
      setError('Expiry date must be a valid date.')
      return
    }

    const formattedExpiry = `${String(expiry.getMonth() + 1).padStart(2, '0')}/${String(expiry.getDate()).padStart(2, '0')}/${expiry.getFullYear()}`

    setLoading(true)
    try {
      await createSubscription(parsedClientId, planName, formattedExpiry)
      setMessage(`Subscription for plan "${planName}" created successfully.`)
      setClientId('')
      setPlanName('')
      setExpiryDate('')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to create subscription. Confirm data and backend status.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Create Subscription</h1>
        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Client ID
            <input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>

          <label style={{ display: 'block', marginBottom: 16 }}>
            Plan Name
            <input
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>

          <label style={{ display: 'block', marginBottom: 16 }}>
            Expiry Date
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 10, background: '#2563eb', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Creating…' : 'Create Subscription'}
          </button>

          {message && <FeedbackMessage message={message} />}
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}
