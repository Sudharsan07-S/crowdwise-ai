import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ROLE_METADATA } from '../constants/roles'
import { useAuth } from '../context/useAuth'
import { LandingPage } from '../pages/LandingPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { AdminDashboard } from '../pages/dashboards/AdminDashboard'
import { OrganizerDashboard } from '../pages/dashboards/OrganizerDashboard'
import { VisitorDashboard } from '../pages/dashboards/VisitorDashboard'

function DashboardRoleRedirect() {
  const { activeRole } = useAuth()
  const target = ROLE_METADATA[activeRole]?.dashboardPath ?? '/dashboard/visitor'
  return <Navigate to={target} replace />
}

/**
 * Central application route map for public pages, authentication, and role dashboards.
 */
export function AppRouter() {
  return (
    <BrowserRouter basename="/crowdwise-ai">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/dashboard" element={<DashboardRoleRedirect />} />
        <Route path="/dashboard/visitor" element={<VisitorDashboard />} />
        <Route path="/dashboard/organizer" element={<OrganizerDashboard />} />
        <Route path="/dashboard/admin" element={<AdminDashboard />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
