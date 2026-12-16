import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCustomers } from '../api/adminApi'
import { CustomerSummary } from '../types'

function axiosDetail(error: unknown): string {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : 'Unable to load customers.'
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async (q?: string) => {
    setLoading(true)
    setError('')
    try {
      const res = await getCustomers(q)
      setCustomers(res.data || [])
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    loadData(query.trim() || undefined)
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Customers</h1>
        <p style={{ color: '#cbd5e1', marginBottom: 24 }}>
          Search by client id, name, email, plan, or machine id. Open a customer for support actions.
        </p>

        {error && <div className="dashboard-alert">{error}</div>}

        <form className="inbox-submit-form" onSubmit={handleSearch} style={{ marginBottom: 24 }}>
          <label style={{ flex: 1 }}>
            Search
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. 7 or Hireline or machine id"
            />
          </label>
          <button type="submit" className="sidebar-logout">
            Search
          </button>
        </form>

        <div className="dashboard-table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Plan</th>
                <th>Days left</th>
                <th>Machine</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7}>Loading…</td>
                </tr>
              ) : customers.length ? (
                customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customer.id}</td>
                    <td>{customer.name}</td>
                    <td>{customer.email || '—'}</td>
                    <td>{customer.plan || '—'}</td>
                    <td>{customer.plan === 'lifetime' ? 'Unlimited' : (customer.days_left ?? '—')}</td>
                    <td>{customer.machine_id ? `${customer.machine_id.slice(0, 8)}…` : '—'}</td>
                    <td>
                      <Link to={`/customers/${customer.id}`}>Open</Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7}>No customers found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
