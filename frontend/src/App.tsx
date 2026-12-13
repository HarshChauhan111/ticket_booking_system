import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { AppLayout } from './components/layout/AppLayout'
import { ToastProvider } from './components/ui/ToastContext'
import { NotFoundPage } from './pages/NotFoundPage'

function PageShell({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
    </div>
  )
}

export function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route
              index
              element={
                <PageShell
                  title="Discover Upcoming Events"
                  subtitle="Event discovery and search will be wired in Phase 7."
                />
              }
            />
            <Route
              path="login"
              element={
                <PageShell
                  title="Sign In"
                  subtitle="Authentication forms will be implemented in Phase 6."
                />
              }
            />
            <Route
              path="register"
              element={
                <PageShell
                  title="Create Account"
                  subtitle="Registration form will be implemented in Phase 6."
                />
              }
            />
            <Route
              path="events/:id"
              element={
                <PageShell
                  title="Event Details"
                  subtitle="Detailed event view and booking modal will be wired in Phases 7-8."
                />
              }
            />
            <Route
              path="bookings"
              element={
                <PageShell
                  title="My Bookings"
                  subtitle="Personal booking history and cancellation will be wired in Phase 8."
                />
              }
            />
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
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  )
}

export default App
