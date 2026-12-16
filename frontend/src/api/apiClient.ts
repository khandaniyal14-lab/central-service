import axios from 'axios'

const AUTH_STORAGE_KEY = 'central-service-auth'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:7000',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (raw) {
      const auth = JSON.parse(raw) as { access_token?: string | null }
      if (auth.access_token) {
        config.headers.Authorization = `Bearer ${auth.access_token}`
      }
    }
  } catch {
    // ignore bad storage
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY)
      if (!window.location.pathname.includes('/login')) {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export default api
