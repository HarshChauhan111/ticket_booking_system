import { useState } from 'react'
import { CheckCircle2, Minus, Plus, Ticket } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { bookingsApi } from '../../api/bookings.api'
import { getApiErrorMessage } from '../../api/client'
import type { BookingItem, EventItem } from '../../types'
import { formatCurrency, formatEventDate } from '../../utils/format'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/ToastContext'

export interface BookingModalProps {
  event: EventItem
  isOpen: boolean
  onClose: () => void
  onBooked: (booking: BookingItem) => void
}

export function BookingModal({
  event,
  isOpen,
  onClose,
  onBooked,
}: BookingModalProps) {
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [tickets, setTickets] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(
    null
  )

  const maxSeats = Math.max(1, event.availableSeats)
  const totalPrice = event.ticketPrice * tickets

  const handleClose = () => {
    setTickets(1)
    setError(null)
    setConfirmedBooking(null)
    onClose()
  }

  const adjustTickets = (delta: number) => {
    setError(null)
    setTickets((prev) => Math.min(maxSeats, Math.max(1, prev + delta)))
  }

  const handleConfirm = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      const booking = await bookingsApi.bookEvent(event._id, tickets)
      setConfirmedBooking(booking)
      onBooked(booking)
      showToast('Tickets booked successfully!', 'success')
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={confirmedBooking ? 'Booking Confirmed' : 'Reserve Tickets'}
      description={
        confirmedBooking
          ? `Your seats for ${event.name} are reserved.`
          : `${event.name} · ${formatEventDate(event.dateTime)}`
      }
    >
      {confirmedBooking ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div className="text-sm text-emerald-900">
              <p className="font-semibold">Booking confirmed!</p>
              <p className="mt-1 text-emerald-700">
                {confirmedBooking.tickets}{' '}
                {confirmedBooking.tickets === 1 ? 'ticket' : 'tickets'} reserved
                for {formatCurrency(confirmedBooking.totalPrice)}.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={handleClose}>
              Done
            </Button>
            <Button
              onClick={() => {
                handleClose()
                navigate('/bookings')
              }}
            >
              View My Bookings
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <p className="text-sm font-medium text-slate-900">
                Ticket quantity
              </p>
              <p className="text-xs text-slate-500">
                {event.availableSeats} seats available
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={tickets <= 1 || isSubmitting}
                onClick={() => adjustTickets(-1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                aria-label="Selected ticket count"
                className="w-8 text-center text-base font-semibold text-slate-900"
              >
                {tickets}
              </span>
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={tickets >= maxSeats || isSubmitting}
                onClick={() => adjustTickets(1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Price per ticket</span>
              <span>{formatCurrency(event.ticketPrice)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Quantity</span>
              <span>× {tickets}</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-base font-bold text-slate-900">
              <span>Total</span>
              <span>{formatCurrency(totalPrice)}</span>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirm} isLoading={isSubmitting}>
              <Ticket className="h-4 w-4" aria-hidden="true" />
              Confirm Booking
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

