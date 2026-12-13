import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Tag,
  Ticket,
  Users,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client'
import { eventsApi } from '../api/events.api'
import { BookingModal } from '../components/bookings/BookingModal'
import { Button } from '../components/ui/Button'
import { ErrorState } from '../components/ui/ErrorState'
import { SkeletonBox } from '../components/ui/Skeleton'
import { useAuth } from '../context/AuthContext'
import type { BookingItem, EventItem } from '../types'
import { formatCurrency, formatEventDate } from '../utils/format'

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const { user, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [event, setEvent] = useState<EventItem | null>(null)
  const [isPast, setIsPast] = useState(false)
  const [isLoading, setIsLoading] = useState(() => Boolean(id))
  const [error, setError] = useState<string | null>(() =>
    id ? null : 'Invalid event ID'
  )
  const [reloadTick, setReloadTick] = useState(0)
  const [isBookingOpen, setIsBookingOpen] = useState(false)

  useEffect(() => {
    if (!id) {
      return
    }

    let cancelled = false
    eventsApi
      .getEventById(id)
      .then((fetched) => {
        if (cancelled) return
        setEvent(fetched)
        setIsPast(new Date(fetched.dateTime).getTime() <= Date.now())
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
  }, [id, reloadTick])

  const handleRetry = () => {
    setIsLoading(true)
    setError(null)
    setReloadTick((prev) => prev + 1)
  }

  if (isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading event details">
        <SkeletonBox className="h-5 w-32" />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
            <SkeletonBox className="h-6 w-24 rounded-full" />
            <SkeletonBox className="h-9 w-3/4" />
            <SkeletonBox className="h-24 w-full" />
          </div>
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <SkeletonBox className="h-8 w-28" />
            <SkeletonBox className="h-11 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to events
        </Link>
        <ErrorState
          title="Could not load event"
          message={error ?? 'Event not found'}
          onRetry={handleRetry}
        />
      </div>
    )
  }

  const isSoldOut = event.availableSeats <= 0
  const isBookingDisabled = isSoldOut || isPast

  const handleBookClick = () => {
    if (authLoading) {
      return
    }
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/events/${event._id}` } } })
      return
    }
    setIsBookingOpen(true)
  }

  const handleBooked = (booking: BookingItem) => {
    setEvent((prev) =>
      prev
        ? {
            ...prev,
            availableSeats: Math.max(0, prev.availableSeats - booking.tickets),
          }
        : prev
    )
  }

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to all events
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              {event.category}
            </span>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium text-slate-600">
              {event.eventCode}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
            {event.name}
          </h1>

          <div className="mt-6 grid gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Date &amp; Time
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">
                  {formatEventDate(event.dateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Venue
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">
                  {event.venue}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-base font-semibold text-slate-900">
              About this event
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
              {event.description}
            </p>
          </div>
        </article>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:self-start">
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
            <span className="text-sm font-medium text-slate-500">
              Ticket price
            </span>
            <span className="text-3xl font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-600">
              <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Availability
            </span>
            {isSoldOut ? (
              <span className="font-semibold text-rose-600">Sold Out</span>
            ) : (
              <span className="font-semibold text-emerald-700">
                {event.availableSeats} of {event.totalSeats} seats left
              </span>
            )}
          </div>

          <div className="mt-6">
            <Button
              size="lg"
              className="w-full"
              disabled={isBookingDisabled || authLoading}
              onClick={handleBookClick}
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              {isSoldOut ? 'Sold Out' : isPast ? 'Event Ended' : 'Book Tickets'}
            </Button>

            {!user && !isBookingDisabled && (
              <p className="mt-2.5 text-center text-xs text-slate-500">
                You will be asked to sign in to complete your booking.
              </p>
            )}
          </div>
        </aside>
      </div>

      <BookingModal
        event={event}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        onBooked={handleBooked}
      />
    </div>
  )
}
