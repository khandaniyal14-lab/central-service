import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import ProtectedRoute from '../components/ProtectedRoute'
import LoginPage from '../pages/LoginPage'
import DashboardPage from '../pages/DashboardPage'
import ClientCreatePage from '../pages/ClientCreatePage'
import PlanCreatePage from '../pages/PlanCreatePage'
import PaymentSubmitPage from '../pages/PaymentSubmitPage'
import PaymentApprovePage from '../pages/PaymentApprovePage'
import LicenseGeneratePage from '../pages/LicenseGeneratePage'
import LicenseCreatePage from '../pages/LicenseCreatePage'
import ProjectCreatePage from '../pages/ProjectCreatePage'
import UserCreatePage from '../pages/UserCreatePage'

export default function AppRoutes() {
  const { isAuthenticated } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/client-create"
        element={
          <ProtectedRoute>
            <ClientCreatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/plan-create"
        element={
          <ProtectedRoute>
            <PlanCreatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/subscription-create"
        element={
          <ProtectedRoute>
            <LicenseCreatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/payment-submit"
        element={
          <ProtectedRoute>
            <PaymentSubmitPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/license-create"
        element={
          <ProtectedRoute>
            <LicenseCreatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/project-create"
        element={
          <ProtectedRoute>
            <ProjectCreatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user-create"
        element={
          <ProtectedRoute>
            <UserCreatePage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to={isAuthenticated ? '/' : '/login'} replace />} />
    </Routes>
  )
}
