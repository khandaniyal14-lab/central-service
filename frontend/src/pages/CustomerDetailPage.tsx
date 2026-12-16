import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import {
  deleteCustomer,
  getCustomer,
  grantLifetime,
  resetTrial,
  revokeCustomer,
} from '../api/adminApi'
import { CustomerDetail } from '../types'

function axiosDetail(error: unknown): string {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : 'Request failed.'
}

export default function CustomerDetailPage() {
  const { clientId } = useParams()
  const id = Number(clientId)
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const [customer, setCustomer] = useState<CustomerDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError('')
    try {
      const res = await getCustomer(id)
      setCustomer(res.data)
    } catch (err) {
      setError(axiosDetail(err))
      setCustomer(null)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function runAction(key: string, confirmText: string, action: () => Promise<unknown>, success: string) {
    if (!isAdmin) return
    if (!window.confirm(confirmText)) return
    setBusy(key)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(success)
      await loadData()
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setBusy('')
    }
  }

  if (!id) {
    return (
      <div className="page-container">
        <div className="card">Invalid customer id.</div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="card">
        <div className="dashboard-section-header">
          <div>
            <p className="dashboard-section-subtitle" style={{ marginTop: 0 }}>
              <Link to="/customers">← Customers</Link>
            </p>
            <h1 className="section-title" style={{ marginBottom: 8 }}>
              Customer #{id}
            </h1>
            {customer ? (
              <p style={{ color: '#cbd5e1', margin: 0 }}>
                {customer.name}
                {customer.email ? ` · ${customer.email}` : ''}
              </p>
            ) : null}
          </div>
        </div>

        {error && <div className="dashboard-alert">{error}</div>}
        {notice && <div className="dashboard-notice">{notice}</div>}

        {loading ? (
          <p style={{ color: '#94a3b8' }}>Loading…</p>
        ) : customer ? (
          <>
            <div className="license-meta customer-meta">
              <div className="license-meta-item">
                <span>Plan</span>
                <strong>{customer.plan || '—'}</strong>
              </div>
              <div className="license-meta-item">
                <span>Days left</span>
                <strong>
                  {customer.plan === 'lifetime' ? 'Unlimited' : (customer.days_left ?? '—')}
                </strong>
              </div>
              <div className="license-meta-item">
                <span>Expires</span>
                <strong>{customer.expires_at || '—'}</strong>
              </div>
              <div className="license-meta-item">
                <span>Machine</span>
                <strong>{customer.machine_id || '—'}</strong>
              </div>
            </div>

            {isAdmin ? (
              <div className="customer-actions">
                <button
                  type="button"
                  className="sidebar-logout"
                  disabled={!!busy}
                  onClick={() =>
                    runAction(
                      'grant',
                      `Grant lifetime to client #${id}?`,
                      () => grantLifetime(id),
                      'Lifetime granted. Customer should Sync in Hireline.',
                    )
                  }
                >
                  {busy === 'grant' ? 'Working…' : 'Grant lifetime'}
                </button>
                <button
                  type="button"
                  className="sidebar-logout"
                  disabled={!!busy}
                  onClick={() =>
                    runAction(
                      'reset',
                      `Reset client #${id} to a fresh 30-day trial?`,
                      () => resetTrial(id),
                      'Reset to trial.',
                    )
                  }
                >
                  {busy === 'reset' ? 'Working…' : 'Reset trial'}
                </button>
                <button
                  type="button"
                  className="danger-link-btn"
                  disabled={!!busy}
                  onClick={() =>
                    runAction(
                      'revoke',
                      `Revoke license for client #${id}?`,
                      () => revokeCustomer(id),
                      'License revoked.',
                    )
                  }
                >
                  {busy === 'revoke' ? 'Working…' : 'Revoke'}
                </button>
                <button
                  type="button"
                  className="danger-link-btn"
                  disabled={!!busy}
                  onClick={() =>
                    runAction(
                      'delete',
                      `Delete client #${id} and related payments/licenses/subscriptions?`,
                      async () => {
                        await deleteCustomer(id)
                        navigate('/customers')
                      },
                      'Customer deleted.',
                    )
                  }
                >
                  {busy === 'delete' ? 'Working…' : 'Delete customer'}
                </button>
              </div>
            ) : (
              <p style={{ color: '#94a3b8' }}>Support actions require admin role.</p>
            )}

            <div className="dashboard-section">
              <h2>Payments</h2>
              <div className="dashboard-table-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Transaction</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customer.payments.length ? (
                      customer.payments.map((row) => (
                        <tr key={row.id}>
                          <td>{row.id}</td>
                          <td>{row.transaction_id}</td>
                          <td>{row.status}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3}>No payments.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="dashboard-section">
              <h2>Licenses</h2>
              <div className="dashboard-table-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Plan</th>
                      <th>Project</th>
                      <th>Machine</th>
                      <th>Expires</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customer.licenses.length ? (
                      customer.licenses.map((row) => (
                        <tr key={row.id}>
                          <td>{row.id}</td>
                          <td>{row.plan}</td>
                          <td>{row.project_id ?? '—'}</td>
                          <td>{row.machine_id || '—'}</td>
                          <td>{row.expires_at || '—'}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5}>No licenses.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <p style={{ color: '#94a3b8' }}>Customer not found.</p>
        )}
      </div>
    </div>
  )
}
