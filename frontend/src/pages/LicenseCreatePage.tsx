import { useState } from 'react'
import { createLicense } from '../api/licenseApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired, isDateMmDdYyyy } from '../utils/validators'

export default function LicenseCreatePage() {
  const [clientId, setClientId] = useState('')
  const [plan, setPlan] = useState('')
  const [features, setFeatures] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!isRequired(clientId) || !isRequired(plan) || !isRequired(features) || !isRequired(expiresAt)) {
      setError('All fields are required.')
      return
    }

    if (!isDateMmDdYyyy(expiresAt)) {
      setError('Expiration must be in MM/DD/YYYY format.')
      return
    }

    const parsedClientId = Number(clientId)
    if (Number.isNaN(parsedClientId)) {
      setError('Client ID must be a valid number.')
      return
    }

    setLoading(true)
    try {
      await createLicense({ client_id: parsedClientId, plan, features, expires_at: expiresAt })
      setMessage('License created successfully.')
      setClientId('')
      setPlan('')
      setFeatures('')
      setExpiresAt('')
    } catch {
      setError('Unable to create license. Confirm backend and field values.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Create License</h1>
        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Client ID
            <input
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Plan
            <input
              value={plan}
              onChange={(event) => setPlan(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Features (comma-separated)
            <input
              value={features}
              onChange={(event) => setFeatures(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Expires At (MM/DD/YYYY)
            <input
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 10, background: '#2563eb', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Creating…' : 'Create License'}
          </button>
          {message && <FeedbackMessage message={message} />}
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}

