import { useState } from 'react'
import { submitPayment } from '../api/paymentApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function PaymentSubmitPage() {
  const [clientId, setClientId] = useState('')
  const [transactionId, setTransactionId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!isRequired(clientId) || !isRequired(transactionId)) {
      setError('Client ID and transaction ID are required.')
      return
    }

    const parsedClientId = Number(clientId)
    if (Number.isNaN(parsedClientId)) {
      setError('Client ID must be a valid number.')
      return
    }

    setLoading(true)
    try {
      await submitPayment(parsedClientId, transactionId)
      setMessage('Payment submitted successfully.')
      setClientId('')
      setTransactionId('')
    } catch {
      setError('Unable to submit payment. Check the backend and IDs.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Submit Payment</h1>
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
            Transaction ID
            <input
              value={transactionId}
              onChange={(event) => setTransactionId(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 10, background: '#2563eb', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Submitting…' : 'Submit Payment'}
          </button>
          {message && <FeedbackMessage message={message} />}
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}

