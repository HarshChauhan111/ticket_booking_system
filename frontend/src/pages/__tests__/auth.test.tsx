import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '../../api/auth.api'
import { AdminRoute } from '../../components/auth/AdminRoute'
import { ProtectedRoute } from '../../components/auth/ProtectedRoute'
import { ToastProvider } from '../../components/ui/ToastContext'
import { AuthProvider } from '../../context/AuthContext'
import { clearStoredToken, getStoredToken, setStoredToken } from '../../utils/authStorage'
import { LoginPage } from '../LoginPage'
import { RegisterPage } from '../RegisterPage'

vi.mock('../../api/auth.api', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    getMe: vi.fn(),
  },
}))

const mockUser = {
  _id: 'u1',
  name: 'Jane Doe',
  email: 'jane@example.com',
  role: 'user' as const,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const mockAdmin = {
  ...mockUser,
  _id: 'a1',
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'admin' as const,
}

function renderWithProviders(initialEntries: string[] = ['/login']) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/" element={<div>Events Home</div>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/bookings" element={<div>Protected Bookings</div>} />
            </Route>
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<div>Admin Console</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

describe('Phase 6 — Frontend Authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearStoredToken()
  })

  describe('LoginPage', () => {
    it('shows validation errors for invalid email and empty password', async () => {
      const user = userEvent.setup()
      renderWithProviders(['/login'])

      await user.type(screen.getByLabelText(/email address/i), 'not-an-email')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      expect(await screen.findByText(/valid email/i)).toBeInTheDocument()
      expect(await screen.findByText(/password is required/i)).toBeInTheDocument()
      expect(authApi.login).not.toHaveBeenCalled()
    })

    it('submits credentials, stores token, and navigates on success', async () => {
      const user = userEvent.setup()
      vi.mocked(authApi.login).mockResolvedValueOnce({
        user: mockUser,
        token: 'jwt-login-token',
      })

      renderWithProviders(['/login'])

      await user.type(screen.getByLabelText(/email address/i), 'jane@example.com')
      await user.type(screen.getByLabelText(/^password$/i), 'Password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(authApi.login).toHaveBeenCalledWith({
          email: 'jane@example.com',
          password: 'Password123',
        })
      })
      expect(getStoredToken()).toBe('jwt-login-token')
      expect(await screen.findByText('Events Home')).toBeInTheDocument()
    })

    it('displays API error message when login fails', async () => {
      const user = userEvent.setup()
      vi.mocked(authApi.login).mockRejectedValueOnce(
        new Error('Invalid email or password')
      )

      renderWithProviders(['/login'])

      await user.type(screen.getByLabelText(/email address/i), 'jane@example.com')
      await user.type(screen.getByLabelText(/^password$/i), 'WrongPass1')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument()
    })
  })

  describe('RegisterPage', () => {
    it('validates weak password and mismatched confirm password', async () => {
      const user = userEvent.setup()
      renderWithProviders(['/register'])

      await user.type(screen.getByLabelText(/full name/i), 'Jane Doe')
      await user.type(screen.getByLabelText(/email address/i), 'jane@example.com')
      await user.type(screen.getByLabelText(/^password$/i), 'weak')
      await user.type(screen.getByLabelText(/confirm password/i), 'different')
      await user.click(screen.getByRole('button', { name: /create account/i }))

      expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument()
      expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument()
      expect(authApi.register).not.toHaveBeenCalled()
    })

    it('registers user, stores token, and redirects home', async () => {
      const user = userEvent.setup()
      vi.mocked(authApi.register).mockResolvedValueOnce({
        user: mockUser,
        token: 'jwt-reg-token',
      })

      renderWithProviders(['/register'])

      await user.type(screen.getByLabelText(/full name/i), 'Jane Doe')
      await user.type(screen.getByLabelText(/email address/i), 'jane@example.com')
      await user.type(screen.getByLabelText(/^password$/i), 'Password123')
      await user.type(screen.getByLabelText(/confirm password/i), 'Password123')
      await user.click(screen.getByRole('button', { name: /create account/i }))

      await waitFor(() => {
        expect(authApi.register).toHaveBeenCalledWith({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'Password123',
        })
      })
      expect(getStoredToken()).toBe('jwt-reg-token')
      expect(await screen.findByText('Events Home')).toBeInTheDocument()
    })
  })

  describe('Route Guards & Session Restoration', () => {
    it('redirects unauthenticated users from /bookings to /login', async () => {
      renderWithProviders(['/bookings'])
      expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
    })

    it('allows authenticated user to access /bookings via restored token', async () => {
      setStoredToken('existing-token')
      vi.mocked(authApi.getMe).mockResolvedValueOnce(mockUser)

      renderWithProviders(['/bookings'])
      expect(await screen.findByText('Protected Bookings')).toBeInTheDocument()
    })

    it('blocks normal users from /admin and allows admin users', async () => {
      setStoredToken('user-token')
      vi.mocked(authApi.getMe).mockResolvedValueOnce(mockUser)

      const { unmount } = renderWithProviders(['/admin'])
      expect(await screen.findByText('Events Home')).toBeInTheDocument()
      unmount()

      setStoredToken('admin-token')
      vi.mocked(authApi.getMe).mockResolvedValueOnce(mockAdmin)

      renderWithProviders(['/admin'])
      expect(await screen.findByText('Admin Console')).toBeInTheDocument()
    })
  })
})

