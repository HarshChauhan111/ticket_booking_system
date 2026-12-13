import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { eventsApi } from '../../api/events.api'
import { ToastProvider } from '../../components/ui/ToastContext'
import { AuthProvider } from '../../context/AuthContext'
import type { EventItem } from '../../types'
import { EventDetailsPage } from '../EventDetailsPage'
import { EventsPage } from '../EventsPage'

vi.mock('../../api/events.api', () => ({
  eventsApi: {
    listUpcoming: vi.fn(),
    searchEvents: vi.fn(),
    getEventById: vi.fn(),
  },
}))

const sampleEvents: EventItem[] = [
  {
    _id: 'evt-1',
    eventCode: 'MUS-101',
    name: 'Jazz Under the Stars',
    description: 'An unforgettable evening of live acoustic jazz.',
    venue: 'Riverside Amphitheater',
    category: 'Music',
    dateTime: '2027-05-20T19:00:00.000Z',
    ticketPrice: 55,
    totalSeats: 120,
    availableSeats: 42,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    _id: 'evt-2',
    eventCode: 'TECH-202',
    name: 'Full-Stack TypeScript Summit',
    description: 'Deep-dive architecture talks and workshops.',
    venue: 'Metro Convention Center',
    category: 'Technology',
    dateTime: '2027-06-15T09:30:00.000Z',
    ticketPrice: 149,
    totalSeats: 300,
    availableSeats: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

function renderRoutes(initialEntries: string[] = ['/']) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailsPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

describe('Phase 7 — Event Discovery & Details', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('EventsPage', () => {
    it('renders upcoming events and pagination', async () => {
      vi.mocked(eventsApi.listUpcoming).mockResolvedValueOnce({
        items: sampleEvents,
        total: 4,
        page: 1,
        limit: 9,
        totalPages: 2,
      })

      renderRoutes(['/'])

      expect(await screen.findByText('Jazz Under the Stars')).toBeInTheDocument()
      expect(screen.getByText('Full-Stack TypeScript Summit')).toBeInTheDocument()
      expect(screen.getByText('Riverside Amphitheater')).toBeInTheDocument()
      expect(screen.getByText('$55.00')).toBeInTheDocument()
      expect(screen.getByText('Sold Out')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /next/i })).toBeEnabled()
    })

    it('shows error state and retries when loading fails', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.listUpcoming)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          items: [sampleEvents[0]!],
          total: 1,
          page: 1,
          limit: 9,
          totalPages: 1,
        })

      renderRoutes(['/'])

      expect(await screen.findByRole('alert')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /try again/i }))

      expect(await screen.findByText('Jazz Under the Stars')).toBeInTheDocument()
    })

    it('shows empty state and resets filters when no events match', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.listUpcoming).mockResolvedValue({
        items: sampleEvents,
        total: 2,
        page: 1,
        limit: 9,
        totalPages: 1,
      })
      vi.mocked(eventsApi.searchEvents).mockResolvedValueOnce({
        items: [],
        total: 0,
        page: 1,
        limit: 9,
        totalPages: 0,
      })

      renderRoutes(['/'])
      expect(await screen.findByText('Jazz Under the Stars')).toBeInTheDocument()

      await user.type(screen.getByLabelText(/search events/i), 'NonExistent')
      await user.click(screen.getByRole('button', { name: /search|apply/i }))

      expect(await screen.findByText(/no events found/i)).toBeInTheDocument()
      const clearButtons = screen.getAllByRole('button', { name: /clear filters/i })
      await user.click(clearButtons[clearButtons.length - 1]!)

      await waitFor(() => {
        expect(screen.getByText('Jazz Under the Stars')).toBeInTheDocument()
      })
    })

    it('calls searchEvents with search, category, and price filters', async () => {
      const user = userEvent.setup()
      vi.mocked(eventsApi.listUpcoming).mockResolvedValueOnce({
        items: sampleEvents,
        total: 2,
        page: 1,
        limit: 9,
        totalPages: 1,
      })
      vi.mocked(eventsApi.searchEvents).mockResolvedValueOnce({
        items: [sampleEvents[0]!],
        total: 1,
        page: 1,
        limit: 9,
        totalPages: 1,
      })

      renderRoutes(['/'])
      await screen.findByText('Jazz Under the Stars')

      await user.type(screen.getByLabelText(/search events/i), 'Jazz')
      await user.type(screen.getByLabelText(/venue/i), 'Riverside')
      await user.selectOptions(screen.getByLabelText(/category/i), 'Music')
      await user.type(screen.getByLabelText(/min price/i), '20')
      await user.type(screen.getByLabelText(/max price/i), '100')
      await user.click(screen.getByRole('button', { name: /search|apply/i }))

      await waitFor(() => {
        expect(eventsApi.searchEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            q: 'Jazz',
            venue: 'Riverside',
            category: 'Music',
            minPrice: 20,
            maxPrice: 100,
            page: 1,
          })
        )
      })
    })
  })

  describe('EventDetailsPage', () => {
    it('renders event details and enabled Book Tickets button when seats are available', async () => {
      vi.mocked(eventsApi.getEventById).mockResolvedValueOnce(sampleEvents[0]!)

      renderRoutes(['/events/evt-1'])

      expect(await screen.findByRole('heading', { name: 'Jazz Under the Stars' })).toBeInTheDocument()
      expect(screen.getByText('MUS-101')).toBeInTheDocument()
      expect(screen.getByText('42 of 120 seats left')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /book tickets/i })).toBeEnabled()
    })

    it('renders disabled Sold Out button when availableSeats is 0', async () => {
      vi.mocked(eventsApi.getEventById).mockResolvedValueOnce(sampleEvents[1]!)

      renderRoutes(['/events/evt-2'])

      expect(await screen.findByRole('heading', { name: 'Full-Stack TypeScript Summit' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled()
    })
  })
})
