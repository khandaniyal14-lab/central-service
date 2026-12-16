import { useState } from 'react'
import { approvePayment } from '../api/paymentApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function PaymentApprovePage() {
  const [requestId, setRequestId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!isRequired(requestId)) {
      setError('Request ID is required.')
      return
    }

    const parsedRequestId = Number(requestId)
    if (Number.isNaN(parsedRequestId)) {
      setError('Request ID must be a valid number.')
      return
    }

    setLoading(true)
    try {
      await approvePayment(parsedRequestId)
      setMessage('Payment approved successfully.')
      setRequestId('')
    } catch {
      setError('Unable to approve payment. Check backend and request ID.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Approve Payment</h1>
        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Payment Request ID
            <input
              value={requestId}
              onChange={(event) => setRequestId(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 10, background: '#2563eb', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Approving…' : 'Approve Payment'}
          </button>
          {message && <FeedbackMessage message={message} />}
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}

