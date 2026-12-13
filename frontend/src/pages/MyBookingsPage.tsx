import { useEffect, useState } from 'react'
import { Calendar, MapPin, Ticket } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { bookingsApi } from '../api/bookings.api'
import { getApiErrorMessage } from '../api/client'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { SkeletonBox } from '../components/ui/Skeleton'
import { useToast } from '../components/ui/ToastContext'
import type { BookingEventSummary, BookingItem } from '../types'
import { formatCurrency, formatEventDate } from '../utils/format'

function getEventSummary(event: BookingItem['event']): BookingEventSummary | null {
  if (typeof event === 'string') {
    return null
  }
  return event
}

export function MyBookingsPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [loadedAtMs, setLoadedAtMs] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(
    null
  )
  const [isCancelling, setIsCancelling] = useState(false)

  useEffect(() => {
    let cancelled = false

    bookingsApi
      .getMyBookings()
      .then((items) => {
        if (cancelled) return
        setBookings(items)
        setLoadedAtMs(Date.now())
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
  }, [reloadTick])

  const handleRetry = () => {
    setIsLoading(true)
    setError(null)
    setReloadTick((prev) => prev + 1)
  }

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return

    setIsCancelling(true)
    try {
      const updated = await bookingsApi.cancelBooking(bookingToCancel._id)
      setBookings((prev) =>
        prev.map((item) =>
          item._id === updated._id ? { ...item, status: updated.status } : item
        )
      )
      showToast('Booking cancelled and seats restored.', 'success')
      setBookingToCancel(null)
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error')
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-6 shadow-xs">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your ticket reservations and cancel eligible upcoming bookings.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4" aria-label="Loading bookings">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <SkeletonBox className="h-6 w-1/3" />
              <SkeletonBox className="mt-3 h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load bookings"
          message={error}
          onRetry={handleRetry}
        />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="You haven't booked any tickets yet. Explore upcoming events to reserve your seats."
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          actionLabel="Browse Events"
          onAction={() => navigate('/')}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventSummary = getEventSummary(booking.event)
            const eventTime = eventSummary
              ? new Date(eventSummary.dateTime).getTime()
              : 0
            const canCancel =
              booking.status === 'confirmed' &&
              eventSummary !== null &&
              eventTime > loadedAtMs

            return (
              <article
                key={booking._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {eventSummary && (
                      <span className="font-mono text-xs text-slate-400">
                        {eventSummary.eventCode}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900">
                    {eventSummary ? (
                      <Link
                        to={`/events/${eventSummary._id}`}
                        className="hover:text-indigo-600"
                      >
                        {eventSummary.name}
                      </Link>
                    ) : (
                      'Event Unavailable'
                    )}
                  </h2>

                  {eventSummary && (
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {formatEventDate(eventSummary.dateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {eventSummary.venue}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">
                      {booking.tickets}{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-lg font-bold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setBookingToCancel(booking)}
                    >
                      Cancel Booking
                    </Button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(bookingToCancel)}
        onClose={() => setBookingToCancel(null)}
        onConfirm={handleConfirmCancel}
        isLoading={isCancelling}
        title="Cancel this booking?"
        description={
          bookingToCancel
            ? `This will cancel your reservation for ${bookingToCancel.tickets} ${
                bookingToCancel.tickets === 1 ? 'ticket' : 'tickets'
              } and release the seats back to the event.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
      />
    </div>
  )
}

