import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function NavBar() {
  const { auth, logout, isAdmin, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  if (!isAuthenticated) {
    return null
  }

  return (
    <div className="sidebar-panel">
      <div className="sidebar-brand">
        <div>
          <div className="sidebar-title">Subscription Manager</div>
          <div className="sidebar-subtitle">{auth.role ? `Role: ${auth.role}` : 'Not signed in'}</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Dashboard
        </NavLink>
        <NavLink to="/client-create" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Create Client
        </NavLink>
        <NavLink to="/plan-create" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Create Plan
        </NavLink>
        <NavLink to="/license-create" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Create License
        </NavLink>
        <NavLink to="/payment-submit" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Submit Payment
        </NavLink>
        <NavLink to="/project-create" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          Create Project
        </NavLink>
        {isAdmin && (
          <NavLink to="/user-create" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
            Create User
          </NavLink>
        )}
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
