import { useState } from 'react'
import { createClient } from '../api/clientApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function ClientCreatePage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!isRequired(name)) {
      setError('Client name is required.')
      return
    }

    setLoading(true)
    try {
      const response = await createClient(name, email || undefined)
      setMessage(`Client created with ID ${response.data.client_id}.`)
      setName('')
      setEmail('')
    } catch {
      setError('Unable to create client. Check input and backend connectivity.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Create Client</h1>
        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 10, background: '#2563eb', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Creating…' : 'Create Client'}
          </button>
          {message && <FeedbackMessage message={message} />}
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}

