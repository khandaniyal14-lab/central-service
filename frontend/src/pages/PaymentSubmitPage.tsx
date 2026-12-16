import { useState } from 'react'
import { Link } from 'react-router-dom'
import { submitPayment } from '../api/paymentApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function PaymentSubmitPage() {
  const [clientId, setClientId] = useState('')
  const [transactionId, setTransactionId] = useState('')
  const [message, setMessage] = useState('')
  const [paymentId, setPaymentId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setPaymentId(null)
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
      const response = await submitPayment(parsedClientId, transactionId)
      const id = response.data.payment_id
      setPaymentId(id)
      setMessage(
        `Payment submitted successfully. Request / Payment ID: ${id}. Use this ID on Approve Payment.`
      )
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
        <p style={{ color: '#94a3b8', marginBottom: 16 }}>
          After submit, copy the Payment ID and open Approve Payment (or check Dashboard → Payments).
        </p>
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
          {paymentId !== null && (
            <div
              style={{
                marginTop: 16,
                padding: 14,
                borderRadius: 10,
                background: '#0f172a',
                border: '1px solid #334155',
                color: '#e2e8f0',
              }}
            >
              <div style={{ fontSize: 13, color: '#94a3b8' }}>Payment Request ID</div>
              <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{paymentId}</div>
              <div style={{ marginTop: 10, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/payment-approve" style={{ color: '#93c5fd' }}>
                  Go to Approve Payment
                </Link>
                <Link to="/" style={{ color: '#93c5fd' }}>
                  View on Dashboard
                </Link>
              </div>
            </div>
          )}
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}
