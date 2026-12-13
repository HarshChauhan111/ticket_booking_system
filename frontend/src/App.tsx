import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminRoute } from './components/auth/AdminRoute'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AdminLayout } from './components/layout/AdminLayout'
import { AppLayout } from './components/layout/AppLayout'
import { ToastProvider, useToast } from './components/ui/ToastContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { EventDetailsPage } from './pages/EventDetailsPage'
import { EventsPage } from './pages/EventsPage'
import { LoginPage } from './pages/LoginPage'
import { MyBookingsPage } from './pages/MyBookingsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { CreateEventPage } from './pages/admin/CreateEventPage'
import { EditEventPage } from './pages/admin/EditEventPage'

function ConnectedAppLayout() {
  const { user, logout } = useAuth()
  const { showToast } = useToast()

  const handleLogout = () => {
    logout()
    showToast('You have been signed out.', 'info')
  }

  return <AppLayout user={user} onLogout={handleLogout} />
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<ConnectedAppLayout />}>
              <Route index element={<EventsPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="events/:id" element={<EventDetailsPage />} />
              <Route element={<ProtectedRoute />}>
                <Route path="bookings" element={<MyBookingsPage />} />
              </Route>
              <Route element={<AdminRoute />}>
                <Route path="admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="events/new" element={<CreateEventPage />} />
                  <Route path="events/:id/edit" element={<EditEventPage />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
