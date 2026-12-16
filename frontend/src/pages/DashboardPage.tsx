import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import {
  approveInboxPayment,
  deleteInboxPayment,
  getInboxPayments,
  submitInboxPayment,
} from '../api/adminApi'
import { PaymentRecord } from '../types'

function axiosDetail(error: unknown): string {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : 'Request failed. Please try again.'
}

export default function DashboardPage() {
  const { auth, isAdmin } = useAuth()
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [clientId, setClientId] = useState('')
  const [transactionId, setTransactionId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getInboxPayments()
      setPayments(res.data || [])
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const pending = payments.filter((p) => p.status === 'pending')
  const recent = payments.filter((p) => p.status !== 'pending').slice(0, 8)

  async function handleApprove(payment: PaymentRecord) {
    if (!isAdmin) return
    if (!window.confirm(`Approve payment #${payment.id} for client ${payment.client_id}?`)) return
    setBusyId(payment.id)
    setError('')
    setNotice('')
    try {
      const res = await approveInboxPayment(payment.id)
      const plan = res.data?.license?.plan || 'lifetime'
      setNotice(
        `Payment #${payment.id} approved. Client ${payment.client_id} is now on ${plan}. Ask them to Sync in Hireline.`,
      )
      await loadData()
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(payment: PaymentRecord) {
    if (!isAdmin) return
    if (!window.confirm(`Delete payment #${payment.id}?`)) return
    setBusyId(payment.id)
    setError('')
    setNotice('')
    try {
      await deleteInboxPayment(payment.id)
      setNotice(`Payment #${payment.id} deleted.`)
      await loadData()
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setBusyId(null)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!isAdmin) return
    const cid = Number(clientId)
    if (!cid || !transactionId.trim()) {
      setError('Client ID and transaction ID are required.')
      return
    }
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const res = await submitInboxPayment(cid, transactionId.trim())
      setNotice(`Payment request #${res.data.payment_id} submitted for client ${cid}.`)
      setClientId('')
      setTransactionId('')
      await loadData()
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Inbox</h1>
        <p style={{ color: '#cbd5e1', marginBottom: 24 }}>
          Approve pending payments in place. Customers unlock lifetime after they Sync in Hireline.
        </p>

        {error && <div className="dashboard-alert">{error}</div>}
        {notice && <div className="dashboard-notice">{notice}</div>}

        <div className="dashboard-section">
          <div className="dashboard-section-header">
            <div>
              <h2>Pending payments</h2>
              <p className="dashboard-section-subtitle">One-click approve grants lifetime for that client.</p>
            </div>
          </div>
          <div className="dashboard-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Client</th>
                  <th>Transaction</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5}>Loading…</td>
                  </tr>
                ) : pending.length ? (
                  pending.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <strong>{payment.id}</strong>
                      </td>
                      <td>
                        <Link to={`/customers/${payment.client_id}`}>{payment.client_id}</Link>
                      </td>
                      <td>{payment.transaction_id}</td>
                      <td>{payment.status}</td>
                      <td>
                        <div className="dashboard-actions">
                          {isAdmin ? (
                            <>
                              <button
                                type="button"
                                className="primary-link-btn"
                                disabled={busyId === payment.id}
                                onClick={() => handleApprove(payment)}
                              >
                                {busyId === payment.id ? 'Working…' : 'Approve'}
                              </button>
                              <button
                                type="button"
                                className="danger-link-btn"
                                disabled={busyId === payment.id}
                                onClick={() => handleDelete(payment)}
                              >
                                Delete
                              </button>
                            </>
                          ) : (
                            'Admin only'
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5}>No pending payments.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {isAdmin ? (
          <div className="dashboard-section">
            <div className="dashboard-section-header">
              <div>
                <h2>Record a payment</h2>
                <p className="dashboard-section-subtitle">
                  Optional: log a transaction for a client, then approve from the inbox above.
                </p>
              </div>
            </div>
            <form className="inbox-submit-form" onSubmit={handleSubmit}>
              <label>
                Client ID
                <input value={clientId} onChange={(e) => setClientId(e.target.value)} inputMode="numeric" />
              </label>
              <label>
                Transaction ID
                <input value={transactionId} onChange={(e) => setTransactionId(e.target.value)} />
              </label>
              <button type="submit" className="sidebar-logout" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit payment'}
              </button>
            </form>
          </div>
        ) : null}

        <div className="dashboard-section">
          <div className="dashboard-section-header">
            <div>
              <h2>Recent activity</h2>
              <p className="dashboard-section-subtitle">Latest non-pending payment rows.</p>
            </div>
            <Link to="/customers" className="sidebar-link">
              View customers
            </Link>
          </div>
          <div className="dashboard-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Client</th>
                  <th>Transaction</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4}>Loading…</td>
                  </tr>
                ) : recent.length ? (
                  recent.map((payment) => (
                    <tr key={payment.id}>
                      <td>{payment.id}</td>
                      <td>
                        <Link to={`/customers/${payment.client_id}`}>{payment.client_id}</Link>
                      </td>
                      <td>{payment.transaction_id}</td>
                      <td>{payment.status}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>No recent payments.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dashboard-user-info">
          <p>
            Signed in as <strong>{auth.username ?? 'Guest'}</strong> ({auth.role ?? 'guest'}).
          </p>
        </div>
      </div>
    </div>
  )
}
