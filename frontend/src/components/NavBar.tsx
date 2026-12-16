import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function NavBar() {
  const { auth, logout, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  if (!isAuthenticated) {
    return null
  }

  return (
    <div className="sidebar-panel">
      <div className="sidebar-brand">
        <div>
          <div className="sidebar-title">Central</div>
          <div className="sidebar-subtitle">{auth.role ? `Role: ${auth.role}` : 'Not signed in'}</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" end className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Inbox
        </NavLink>
        <NavLink to="/customers" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Customers
        </NavLink>
        <NavLink to="/apps" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Apps
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/login')
          }}
          className="sidebar-logout"
        >
          Logout
        </button>
      </div>
    </div>
  )
}
