import { FormEvent, useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { createApp, deleteApp, getApps, rotateAppKey } from '../api/adminApi'
import { AppRecord } from '../types'

function axiosDetail(error: unknown): string {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : 'Request failed.'
}

export default function AppsPage() {
  const { isAdmin } = useAuth()
  const [apps, setApps] = useState<AppRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [name, setName] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [revealedKey, setRevealedKey] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getApps()
      setApps(res.data || [])
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    if (!isAdmin || !name.trim()) return
    setError('')
    setNotice('')
    setRevealedKey('')
    try {
      const res = await createApp(name.trim())
      setRevealedKey(res.data.api_key)
      setNotice(`${res.data.message} for ${res.data.name}.`)
      setName('')
      await loadData()
    } catch (err) {
      setError(axiosDetail(err))
    }
  }

  async function handleRotate(app: AppRecord) {
    if (!isAdmin) return
    if (!window.confirm(`Rotate API key for ${app.name}? Apps using the old key will stop syncing.`)) return
    setBusyId(app.id)
    setError('')
    setNotice('')
    setRevealedKey('')
    try {
      const res = await rotateAppKey(app.id)
      setRevealedKey(res.data.api_key)
      setNotice(res.data.message)
      await loadData()
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(app: AppRecord) {
    if (!isAdmin) return
    if (
      !window.confirm(
        `Delete app ${app.name}? Related licenses/subscriptions for this project will be removed.`,
      )
    ) {
      return
    }
    setBusyId(app.id)
    setError('')
    setNotice('')
    try {
      await deleteApp(app.id)
      setNotice(`App ${app.name} deleted.`)
      await loadData()
    } catch (err) {
      setError(axiosDetail(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Apps</h1>
        <p style={{ color: '#cbd5e1', marginBottom: 24 }}>
          Projects and API keys used by Hireline (and future apps). Keys are masked; rotate when needed.
        </p>

        {error && <div className="dashboard-alert">{error}</div>}
        {notice && <div className="dashboard-notice">{notice}</div>}
        {revealedKey ? (
          <div className="dashboard-notice">
            <p style={{ margin: 0 }}>
              New API key (copy now): <code>{revealedKey}</code>
            </p>
          </div>
        ) : null}

        {isAdmin ? (
          <form className="inbox-submit-form" onSubmit={handleCreate} style={{ marginBottom: 24 }}>
            <label style={{ flex: 1 }}>
              New app name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hireline" />
            </label>
            <button type="submit" className="sidebar-logout">
              Create app
            </button>
          </form>
        ) : null}

        <div className="dashboard-table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>API key</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4}>Loading…</td>
                </tr>
              ) : apps.length ? (
                apps.map((app) => (
                  <tr key={app.id}>
                    <td>{app.id}</td>
                    <td>{app.name}</td>
                    <td>
                      <code>{app.api_key_masked}</code>
                    </td>
                    <td>
                      {isAdmin ? (
                        <div className="dashboard-actions">
                          <button
                            type="button"
                            className="primary-link-btn"
                            disabled={busyId === app.id}
                            onClick={() => handleRotate(app)}
                          >
                            {busyId === app.id ? 'Working…' : 'Rotate key'}
                          </button>
                          <button
                            type="button"
                            className="danger-link-btn"
                            disabled={busyId === app.id}
                            onClick={() => handleDelete(app)}
                          >
                            Delete
                          </button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4}>No apps found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
