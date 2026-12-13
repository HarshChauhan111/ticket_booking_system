import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '../../api/auth.api'
import { bookingsApi } from '../../api/bookings.api'
import { eventsApi } from '../../api/events.api'
import { ToastProvider } from '../../components/ui/ToastContext'
import { AuthProvider } from '../../context/AuthContext'
import type { BookingItem, EventItem, User } from '../../types'
import { clearStoredToken, setStoredToken } from '../../utils/authStorage'
import { EventDetailsPage } from '../EventDetailsPage'
import { MyBookingsPage } from '../MyBookingsPage'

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
  },
}))

vi.mock('../../api/bookings.api', () => ({
  bookingsApi: {
    bookEvent: vi.fn(),
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}))

const mockUser: User = {
  _id: 'u1',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  role: 'user',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const mockEvent: EventItem = {
  _id: 'evt-1',
  eventCode: 'CONC-500',
  name: 'Symphony Under Stars',
  description: 'Live outdoor symphony concert.',
  venue: 'City Amphitheater',
  category: 'Music',
  dateTime: '2028-06-20T19:30:00.000Z',
  ticketPrice: 45,
  totalSeats: 100,
  availableSeats: 12,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const sampleBookings: BookingItem[] = [
  {
    _id: 'bkg-1',
    user: 'u1',
    event: {
      _id: 'evt-1',
      eventCode: 'CONC-500',
      name: 'Symphony Under Stars',
      venue: 'City Amphitheater',
      category: 'Music',
      dateTime: '2028-06-20T19:30:00.000Z',
      ticketPrice: 45,
    },
    tickets: 2,
    totalPrice: 90,
    bookedAt: '2026-12-01T10:00:00.000Z',
    status: 'confirmed',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
]

function renderRoutes(initialEntries: string[]) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

describe('Phase 8 — Booking Experience', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearStoredToken()
    setStoredToken('valid-jwt')
    vi.mocked(authApi.getMe).mockResolvedValue(mockUser)
  })

  describe('Booking Flow (EventDetailsPage + BookingModal)', () => {
    it('opens booking modal, updates total price preview, confirms booking, and updates available seats', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.getEventById).mockResolvedValueOnce(mockEvent)
      vi.mocked(bookingsApi.bookEvent).mockResolvedValueOnce({
        _id: 'bkg-new',
        user: 'u1',
        event: 'evt-1',
        tickets: 3,
        totalPrice: 135,
        bookedAt: '2026-12-13T12:00:00.000Z',
        status: 'confirmed',
        createdAt: '2026-12-13T12:00:00.000Z',
        updatedAt: '2026-12-13T12:00:00.000Z',
      })

      renderRoutes(['/events/evt-1'])

      const bookBtn = await screen.findByRole('button', { name: /book tickets/i })
      await waitFor(() => expect(bookBtn).toBeEnabled())
      await user.click(bookBtn)

      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getAllByText('$45.00').length).toBeGreaterThanOrEqual(1)

      const increaseBtn = within(dialog).getByRole('button', { name: /increase tickets/i })
      await user.click(increaseBtn)
      await user.click(increaseBtn)

      expect(within(dialog).getByText('$135.00')).toBeInTheDocument()

      await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }))

      await waitFor(() => {
        expect(bookingsApi.bookEvent).toHaveBeenCalledWith('evt-1', 3)
      })

      expect(
        await screen.findByRole('heading', { name: /booking confirmed/i })
      ).toBeInTheDocument()
      expect(screen.getByText('9 of 100 seats left')).toBeInTheDocument()
    })

    it('shows error inside modal when booking fails', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.getEventById).mockResolvedValueOnce(mockEvent)
      vi.mocked(bookingsApi.bookEvent).mockRejectedValueOnce(
        new Error('Only 1 seat(s) available for this event')
      )

      renderRoutes(['/events/evt-1'])

      const bookBtn = await screen.findByRole('button', { name: /book tickets/i })
      await waitFor(() => expect(bookBtn).toBeEnabled())
      await user.click(bookBtn)
      await user.click(await screen.findByRole('button', { name: /confirm booking/i }))

      expect(
        await screen.findByText(/only 1 seat\(s\) available/i)
      ).toBeInTheDocument()
    })
  })

  describe('MyBookingsPage', () => {
    it('renders personal bookings and handles cancellation flow', async () => {
      const user = userEvent.setup()
      vi.mocked(bookingsApi.getMyBookings).mockResolvedValueOnce(sampleBookings)
      vi.mocked(bookingsApi.cancelBooking).mockResolvedValueOnce({
        ...sampleBookings[0]!,
        status: 'cancelled',
      })

      renderRoutes(['/bookings'])

      expect(await screen.findByText('Symphony Under Stars')).toBeInTheDocument()
      expect(screen.getByText('$90.00')).toBeInTheDocument()
      expect(screen.getByText('confirmed')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /cancel booking/i }))
      expect(await screen.findByRole('dialog')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /confirm cancellation/i }))

      await waitFor(() => {
        expect(bookingsApi.cancelBooking).toHaveBeenCalledWith('bkg-1')
      })

      expect(await screen.findByText('cancelled')).toBeInTheDocument()
    })

    it('renders empty state when user has no bookings', async () => {
      vi.mocked(bookingsApi.getMyBookings).mockResolvedValueOnce([])

      renderRoutes(['/bookings'])

      expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument()
    })

    it('renders error state and retries when fetching bookings fails', async () => {
      const user = userEvent.setup()
      vi.mocked(bookingsApi.getMyBookings)
        .mockRejectedValueOnce(new Error('Failed to load bookings'))
        .mockResolvedValueOnce(sampleBookings)

      renderRoutes(['/bookings'])

      expect(await screen.findByText(/failed to load bookings/i)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /try again/i }))

      expect(await screen.findByText('Symphony Under Stars')).toBeInTheDocument()
    })
  })
})
