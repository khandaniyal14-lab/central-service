import { AuthProvider } from './auth/AuthContext'
import AppRoutes from './routes/AppRoutes'
import NavBar from './components/NavBar'
import { useAuth } from './auth/AuthContext'
import './App.css'

function AppContent() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="app-shell">
      {isAuthenticated && (
        <aside className="sidebar">
          <NavBar />
        </aside>
      )}

      <main className="main-content">
        <AppRoutes />
      </main>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
