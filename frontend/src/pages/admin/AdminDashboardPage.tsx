import { useEffect, useState } from 'react'
import { CalendarPlus, Pencil, PlusCircle, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../api/client'
import { eventsApi } from '../../api/events.api'
import { AddSeatsModal } from '../../components/admin/AddSeatsModal'
import { Button } from '../../components/ui/Button'
import { ConfirmModal } from '../../components/ui/ConfirmModal'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Pagination } from '../../components/ui/Pagination'
import { SkeletonBox } from '../../components/ui/Skeleton'
import { useToast } from '../../components/ui/ToastContext'
import type { EventItem } from '../../types'
import { formatCurrency, formatEventDate } from '../../utils/format'

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [events, setEvents] = useState<EventItem[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [eventForSeats, setEventForSeats] = useState<EventItem | null>(null)
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false

    eventsApi
      .listUpcoming(page, 20)
      .then((data) => {
        if (cancelled) return
        setEvents(data.items)
        setTotal(data.total)
        setTotalPages(Math.max(1, data.totalPages))
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(getApiErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [page, reloadTick])

  const handleRetry = () => {
    setIsLoading(true)
    setError(null)
    setReloadTick((prev) => prev + 1)
  }

  const handlePageChange = (nextPage: number) => {
    setIsLoading(true)
    setError(null)
    setPage(nextPage)
  }

  const handleSeatsAdded = (updated: EventItem) => {
    setEvents((prev) =>
      prev.map((item) => (item._id === updated._id ? updated : item))
    )
  }

  const handleConfirmDelete = async () => {
    if (!eventToDelete) return
    setIsDeleting(true)
    try {
      await eventsApi.deleteEvent(eventToDelete._id)
      setEvents((prev) => prev.filter((item) => item._id !== eventToDelete._id))
      setTotal((prev) => Math.max(0, prev - 1))
      showToast(`Deleted "${eventToDelete.name}".`, 'success')
      setEventToDelete(null)
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  const totalCapacity = events.reduce((sum, evt) => sum + evt.totalSeats, 0)
  const totalAvailable = events.reduce((sum, evt) => sum + evt.availableSeats, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage upcoming events, update details, and allocate additional seats.
          </p>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          New Event
        </Link>
      </div>

      {!isLoading && !error && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Upcoming Events
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{total}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Available Seats (Page)
            </p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">
              {totalAvailable}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total Capacity (Page)
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {totalCapacity}
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <SkeletonBox className="h-10 w-full" />
          <SkeletonBox className="h-10 w-full" />
          <SkeletonBox className="h-10 w-full" />
        </div>
      ) : error ? (
        <ErrorState
          title="Failed to load events"
          message={error}
          onRetry={handleRetry}
        />
      ) : events.length === 0 ? (
        <EmptyState
          title="No upcoming events"
          description="Create your first event to start accepting ticket bookings."
          actionLabel="Create Event"
          onAction={() => navigate('/admin/events/new')}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Seats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{event.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className="font-mono">{event.eventCode}</span> ·{' '}
                        {event.category} · {event.venue}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">
                      {formatEventDate(event.dateTime)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-medium text-slate-900">
                      {formatCurrency(event.ticketPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-700">
                      {event.availableSeats} / {event.totalSeats}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setEventForSeats(event)}
                        >
                          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Seats
                        </Button>
                        <Link
                          to={`/admin/events/${event._id}/edit`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEventToDelete(event)}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 pb-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      )}

      <AddSeatsModal
        event={eventForSeats}
        onClose={() => setEventForSeats(null)}
        onSeatsAdded={handleSeatsAdded}
      />

      <ConfirmModal
        isOpen={Boolean(eventToDelete)}
        onClose={() => setEventToDelete(null)}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        title="Delete event?"
        description={
          eventToDelete
            ? `Are you sure you want to delete "${eventToDelete.name}" (${eventToDelete.eventCode})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Confirm Delete"
      />
    </div>
  )
}

