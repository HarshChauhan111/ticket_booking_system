import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminRoute } from './components/auth/AdminRoute'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AdminLayout } from './components/layout/AdminLayout'
import { AppLayout } from './components/layout/AppLayout'
import { ToastProvider, useToast } from './components/ui/ToastContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'

function PageShell({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
    </div>
  )
}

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
              <Route
                index
                element={
                  <PageShell
                    title="Discover Upcoming Events"
                    subtitle="Event discovery and search will be wired in Phase 7."
                  />
                }
              />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route
                path="events/:id"
                element={
                  <PageShell
                    title="Event Details"
                    subtitle="Detailed event view and booking modal will be wired in Phases 7-8."
                  />
                }
              />
              <Route element={<ProtectedRoute />}>
                <Route
                  path="bookings"
                  element={
                    <PageShell
                      title="My Bookings"
                      subtitle="Personal booking history and cancellation will be wired in Phase 8."
                    />
                  }
                />
              </Route>
              <Route element={<AdminRoute />}>
                <Route path="admin" element={<AdminLayout />}>
                  <Route
                    index
                    element={
                      <PageShell
                        title="Admin Dashboard"
                        subtitle="Event management console will be implemented in Phase 9."
                      />
                    }
                  />
                  <Route
                    path="events/new"
                    element={
                      <PageShell
                        title="Create Event"
                        subtitle="Create event form will be implemented in Phase 9."
                      />
                    }
                  />
                  <Route
                    path="events/:id/edit"
                    element={
                      <PageShell
                        title="Edit Event"
                        subtitle="Edit event form will be implemented in Phase 9."
                      />
                    }
                  />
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
