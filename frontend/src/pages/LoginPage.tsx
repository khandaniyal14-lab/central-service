import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api/userApi'
import { useAuth } from '../auth/AuthContext'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { login: loginAction } = useAuth()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!isRequired(username) || !isRequired(password)) {
      setError('Username and password are required.')
      return
    }

    setLoading(true)
    try {
      const response = await login(username, password)
      const data = response.data
      if (!data.access_token) {
        setError('Login succeeded but no access token was returned. Restart Central API.')
        return
      }
      loginAction({
        username: data.username,
        role: data.role,
        access_token: data.access_token,
      })
      navigate('/')
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string }; status?: number }; message?: string }
      const detail = axiosErr.response?.data?.detail
      if (typeof detail === 'string') {
        setError(detail)
      } else if (axiosErr.response?.status) {
        setError(`Login failed (HTTP ${axiosErr.response.status}). Is Central API on port 7000 running?`)
      } else {
        setError('Login failed. Check Central API is running at http://localhost:7000')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card" style={{ maxWidth: 420, margin: '0 auto' }}>
        <h1 className="section-title">Sign in</h1>
        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', marginBottom: 12 }}>
            Username
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: 12 }}>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: 12,
              borderRadius: 10,
              border: 'none',
              background: '#2563eb',
              color: 'white',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}
