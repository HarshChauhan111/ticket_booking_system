import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '../../api/auth.api'
import { eventsApi } from '../../api/events.api'
import { AdminRoute } from '../../components/auth/AdminRoute'
import { AdminLayout } from '../../components/layout/AdminLayout'
import { ToastProvider } from '../../components/ui/ToastContext'
import { AuthProvider } from '../../context/AuthContext'
import type { EventItem, User } from '../../types'
import { clearStoredToken, setStoredToken } from '../../utils/authStorage'
import { AdminDashboardPage } from '../admin/AdminDashboardPage'
import { CreateEventPage } from '../admin/CreateEventPage'
import { EditEventPage } from '../admin/EditEventPage'

vi.mock('../../api/auth.api', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    getMe: vi.fn(),
  },
}))

vi.mock('../../api/events.api', () => ({
  eventsApi: {
    listUpcoming: vi.fn(),
    searchEvents: vi.fn(),
    getEventById: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
  },
}))

const mockAdmin: User = {
  _id: 'a1',
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'admin',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const sampleEvent: EventItem = {
  _id: 'evt-1',
  eventCode: 'TECH-100',
  name: 'Cloud Architecture Expo',
  description: 'A full-day engineering conference on scalable cloud systems.',
  venue: 'Metro Hall',
  category: 'Technology',
  dateTime: '2028-09-15T10:00:00.000Z',
  ticketPrice: 120,
  totalSeats: 200,
  availableSeats: 50,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function renderAdminRoutes(initialEntries: string[] = ['/admin']) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/" element={<div>Public Home</div>} />
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="events/new" element={<CreateEventPage />} />
                <Route path="events/:id/edit" element={<EditEventPage />} />
              </Route>
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

describe('Phase 9 — Admin Dashboard & Event Management', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearStoredToken()
    setStoredToken('admin-jwt')
    vi.mocked(authApi.getMe).mockResolvedValue(mockAdmin)
  })

  describe('AdminDashboardPage', () => {
    it('renders managed events and handles Add Seats flow', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.listUpcoming).mockResolvedValueOnce({
        items: [sampleEvent],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      })
      vi.mocked(eventsApi.addSeats).mockResolvedValueOnce({
        ...sampleEvent,
        totalSeats: 250,
        availableSeats: 100,
      })

      renderAdminRoutes(['/admin'])

      expect(await screen.findByText('Cloud Architecture Expo')).toBeInTheDocument()
      expect(screen.getByText('50 / 200')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /add seats/i }))
      const dialog = await screen.findByRole('dialog')
      const seatsInput = dialog.querySelector('input[type="number"]') as HTMLInputElement
      await user.clear(seatsInput)
      await user.type(seatsInput, '50')
      await user.click(screen.getByRole('button', { name: /confirm add seats/i }))

      await waitFor(() => {
        expect(eventsApi.addSeats).toHaveBeenCalledWith('evt-1', 50)
      })
      expect(await screen.findByText('100 / 250')).toBeInTheDocument()
    })

    it('deletes an event after confirmation', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.listUpcoming).mockResolvedValueOnce({
        items: [sampleEvent],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      })
      vi.mocked(eventsApi.deleteEvent).mockResolvedValueOnce(undefined)

      renderAdminRoutes(['/admin'])

      expect(await screen.findByText('Cloud Architecture Expo')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /delete/i }))
      expect(await screen.findByRole('dialog')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /confirm delete/i }))

      await waitFor(() => {
        expect(eventsApi.deleteEvent).toHaveBeenCalledWith('evt-1')
      })
      await waitFor(() => {
        expect(screen.queryByText('Cloud Architecture Expo')).not.toBeInTheDocument()
      })
    })
  })

  describe('CreateEventPage', () => {
    it('shows validation errors on empty submission', async () => {
      const user = userEvent.setup()
      renderAdminRoutes(['/admin/events/new'])

      const submitBtn = await screen.findByRole('button', { name: /create event/i })
      await user.click(submitBtn)

      expect(await screen.findByText(/event code must be at least 2/i)).toBeInTheDocument()
      expect(eventsApi.createEvent).not.toHaveBeenCalled()
    })

    it('creates a new event and redirects back to /admin', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.createEvent).mockResolvedValueOnce(sampleEvent)
      vi.mocked(eventsApi.listUpcoming).mockResolvedValueOnce({
        items: [sampleEvent],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      })

      renderAdminRoutes(['/admin/events/new'])

      await user.type(await screen.findByLabelText(/event code/i), 'TECH-100')
      await user.type(screen.getByLabelText(/event name/i), 'Cloud Architecture Expo')
      await user.selectOptions(screen.getByLabelText(/category/i), 'Technology')
      await user.type(screen.getByLabelText(/venue/i), 'Metro Hall')
      await user.type(screen.getByLabelText(/date & time/i), '2028-09-15T10:00')
      await user.clear(screen.getByLabelText(/ticket price/i))
      await user.type(screen.getByLabelText(/ticket price/i), '120')
      await user.clear(screen.getByLabelText(/total seats/i))
      await user.type(screen.getByLabelText(/total seats/i), '200')
      await user.type(
        screen.getByLabelText(/description/i),
        'A full-day engineering conference on scalable cloud systems.'
      )

      await user.click(screen.getByRole('button', { name: /create event/i }))

      await waitFor(() => {
        expect(eventsApi.createEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            eventCode: 'TECH-100',
            name: 'Cloud Architecture Expo',
            venue: 'Metro Hall',
            category: 'Technology',
            ticketPrice: 120,
            totalSeats: 200,
          })
        )
      })
      expect(await screen.findByText('Cloud Architecture Expo')).toBeInTheDocument()
    })
  })

  describe('EditEventPage', () => {
    it('loads existing event and submits updates', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.getEventById).mockResolvedValueOnce(sampleEvent)
      vi.mocked(eventsApi.updateEvent).mockResolvedValueOnce({
        ...sampleEvent,
        name: 'Updated Cloud Expo',
      })
      vi.mocked(eventsApi.listUpcoming).mockResolvedValueOnce({
        items: [{ ...sampleEvent, name: 'Updated Cloud Expo' }],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      })

      renderAdminRoutes(['/admin/events/evt-1/edit'])

      const nameInput = await screen.findByLabelText(/event name/i)
      expect(nameInput).toHaveValue('Cloud Architecture Expo')

      await user.clear(nameInput)
      await user.type(nameInput, 'Updated Cloud Expo')
      await user.click(screen.getByRole('button', { name: /save changes/i }))

      await waitFor(() => {
        expect(eventsApi.updateEvent).toHaveBeenCalledWith(
          'evt-1',
          expect.objectContaining({
            name: 'Updated Cloud Expo',
          })
        )
      })
      expect(await screen.findByText('Updated Cloud Expo')).toBeInTheDocument()
    })
  })
})

