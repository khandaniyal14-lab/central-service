import { useState } from 'react'
import { createPlan } from '../api/planApi'
import FeedbackMessage from '../components/FeedbackMessage'
import { isRequired } from '../utils/validators'

export default function PlanCreatePage() {
  const [name, setName] = useState('')
  const [features, setFeatures] = useState('')
  const [price, setPrice] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!isRequired(name) || !isRequired(features) || !isRequired(price)) {
      setError('Name, features, and price are required.')
      return
    }

    const parsedPrice = Number(price)
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Price must be a valid non-negative number.')
      return
    }

    setLoading(true)
    try {
      await createPlan(name, features, parsedPrice)
      setMessage('Plan created successfully.')
      setName('')
      setFeatures('')
      setPrice('')
    } catch {
      setError('Unable to create plan. Check backend connection and payload.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="card">
        <h1 className="section-title">Create Plan</h1>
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
            Features (comma-separated)
            <input
              value={features}
              onChange={(event) => setFeatures(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: 16 }}>
            Price
            <input
              type="number"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 10, background: '#2563eb', color: 'white', border: 'none', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Creating…' : 'Create Plan'}
          </button>
          {message && <FeedbackMessage message={message} />}
          {error && <FeedbackMessage message={error} type="error" />}
        </form>
      </div>
    </div>
  )
}

