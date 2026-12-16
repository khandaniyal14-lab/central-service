import { createContext, ReactNode, useContext, useEffect, useState } from 'react'
import { AuthState } from '../types'

interface AuthContextValue {
  auth: AuthState
  login: (authState: AuthState) => void
  logout: () => void
  isAuthenticated: boolean
  isAdmin: boolean
}

const initialAuth: AuthState = {
  username: null,
  role: null,
  access_token: null,
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AUTH_STORAGE_KEY = 'central-service-auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(initialAuth)

  useEffect(() => {
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AuthState
        if (parsed?.access_token && parsed?.username) {
          setAuth(parsed)
        } else {
          setAuth(initialAuth)
        }
      } catch {
        setAuth(initialAuth)
      }
    }
  }, [])

  const login = (authState: AuthState) => {
    setAuth(authState)
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authState))
  }

  const logout = () => {
    setAuth(initialAuth)
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
  }

  return (
    <AuthContext.Provider
      value={{
        auth,
        login,
        logout,
        isAuthenticated: Boolean(auth.username && auth.access_token),
        isAdmin: auth.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
