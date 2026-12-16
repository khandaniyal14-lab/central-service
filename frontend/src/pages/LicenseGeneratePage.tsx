import { useState } from 'react'
import { generateLicense, getLicense } from '../api/licenseApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function LicenseGeneratePage() {
  const [clientId, setClientId] = useState('')
  const [license, setLicense] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const fetchLicense = async (useGenerate: boolean) => {
    if (!isRequired(clientId)) {
      setError('Client ID is required.')
      setLicense(null)
      return
    }

    const parsedClientId = Number(clientId)
    if (Number.isNaN(parsedClientId)) {
      setError('Client ID must be a valid number.')
      setLicense(null)
      return
    }

    setLoading(true)
    setError('')
    setLicense(null)
    try {
      const response = useGenerate ? await generateLicense(parsedClientId) : await getLicense(parsedClientId)
      setLicense(JSON.stringify(response.data, null, 2))
    } catch {
      setError('Unable to fetch license. Verify client ID and backend status.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">License Viewer</h1>
        <label style={{ display: 'block', marginBottom: 16 }}>
          Client ID
          <input
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
            style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
          />
        </label>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={loading}
            onClick={() => fetchLicense(true)}
            style={{ padding: 12, borderRadius: 10, background: '#2563eb', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            Generate License
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => fetchLicense(false)}
            style={{ padding: 12, borderRadius: 10, background: '#0f766e', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            Load License
          </button>
        </div>
        {error && <FeedbackMessage message={error} type="error" />}
        {license && (
          <pre style={{ whiteSpace: 'pre-wrap', marginTop: 16, background: '#f3f4f6', padding: 16, borderRadius: 12 }}>{license}</pre>
        )}
      </div>
    </div>
  )
}

