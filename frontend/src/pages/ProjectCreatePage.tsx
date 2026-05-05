import { useState } from 'react'
import { createProject } from '../api/projectApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function ProjectCreatePage() {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')
    setApiKey('')

    if (!isRequired(name)) {
      setError('Project name is required.')
      return
    }

    setLoading(true)
    try {
      const response = await createProject(name)
      setApiKey(response.data.api_key)
      setMessage('Project created successfully.')
      setName('')
    } catch {
      setError('Unable to create project. Confirm backend connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Create Project</h1>
        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Project Name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 10, background: '#2563eb', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Creating…' : 'Create Project'}
          </button>
          {message && <FeedbackMessage message={message} />}
          {apiKey && (
            <div style={{ marginTop: 16 }}>
              <strong>Project API key:</strong>
              <pre style={{ background: '#f3f4f6', padding: 12, borderRadius: 12 }}>{apiKey}</pre>
            </div>
          )}
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}

