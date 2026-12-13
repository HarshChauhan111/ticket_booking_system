import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminRoute } from './components/auth/AdminRoute'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AdminLayout } from './components/layout/AdminLayout'
import { AppLayout } from './components/layout/AppLayout'
import { SkeletonBox } from './components/ui/Skeleton'
import { ToastProvider, useToast } from './components/ui/ToastContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { EventDetailsPage } from './pages/EventDetailsPage'
import { EventsPage } from './pages/EventsPage'
import { LoginPage } from './pages/LoginPage'
import { MyBookingsPage } from './pages/MyBookingsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'

const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
)
const CreateEventPage = lazy(() =>
  import('./pages/admin/CreateEventPage').then((m) => ({
    default: m.CreateEventPage,
  }))
)
const EditEventPage = lazy(() =>
  import('./pages/admin/EditEventPage').then((m) => ({
    default: m.EditEventPage,
  }))
)

function RouteLoadingFallback() {
  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
      <SkeletonBox className="h-8 w-48" />
      <SkeletonBox className="h-48 w-full" />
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
          <Suspense fallback={<RouteLoadingFallback />}>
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
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
