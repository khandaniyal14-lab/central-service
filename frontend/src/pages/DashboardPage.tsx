import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getClients } from '../api/clientApi'
import { getProjects } from '../api/projectApi'
import { getLicenses } from '../api/licenseApi'

interface ClientRecord {
  id: number
  name: string
  email: string | null
}

interface ProjectRecord {
  id: number
  name: string
  api_key: string
}

interface LicenseRecord {
  id: number
  client_id: number
  plan: string
  features: string
  expires_at: string
  signature: string
}

export default function DashboardPage() {
  const { auth } = useAuth()
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [projects, setProjects] = useState<ProjectRecord[]>([])
  const [licenses, setLicenses] = useState<LicenseRecord[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError('')

      try {
        const [clientsRes, projectsRes, licensesRes] = await Promise.all([
          getClients(),
          getProjects(),
          getLicenses()
        ])

        setClients(clientsRes.data || [])
        setProjects(projectsRes.data || [])
        setLicenses(licensesRes.data || [])
      } catch {
        setError('Unable to load dashboard records. Please try again later.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Dashboard</h1>
        <p style={{ color: '#cbd5e1', marginBottom: 24 }}>
          Live records from the database for clients, projects, and licenses.
        </p>

        {error && <div className="dashboard-alert">{error}</div>}

        <div className="dashboard-section">
          <div className="dashboard-section-header">
            <div>
              <h2>Clients</h2>
              <p className="dashboard-section-subtitle">Latest client records from the database.</p>
            </div>
           
          </div>
          <div className="dashboard-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={3}>Loading clients…</td>
                  </tr>
                ) : clients.length ? (
                  clients.map((client) => (
                    <tr key={client.id}>
                      <td>{client.id}</td>
                      <td>{client.name}</td>
                      <td>{client.email || '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3}>No clients found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dashboard-section">
          <div className="dashboard-section-header">
            <div>
              <h2>Projects</h2>
              <p className="dashboard-section-subtitle">Project records and generated API keys.</p>
            </div>
          </div>
          <div className="dashboard-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>API Key</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={3}>Loading projects…</td>
                  </tr>
                ) : projects.length ? (
                  projects.map((project) => (
                    <tr key={project.id}>
                      <td>{project.id}</td>
                      <td>{project.name}</td>
                      <td>{project.api_key}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3}>No projects found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dashboard-section">
          <div className="dashboard-section-header">
            <div>
              <h2>Licenses</h2>
              <p className="dashboard-section-subtitle">License records stored in the system.</p>
            </div>
           
          </div>
          <div className="dashboard-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Client ID</th>
                  <th>Plan</th>
                  <th>Expires</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4}>Loading licenses…</td>
                  </tr>
                ) : licenses.length ? (
                  licenses.map((license) => (
                    <tr key={license.id}>
                      <td>{license.id}</td>
                      <td>{license.client_id}</td>
                      <td>{license.plan}</td>
                      <td>{license.expires_at}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>No licenses found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dashboard-user-info">
          <p>
            Signed in as <strong>{auth.username ?? 'Guest'}</strong> with role <strong>{auth.role ?? 'guest'}</strong>.
          </p>
        </div>
      </div>
    </div>
  )
}

