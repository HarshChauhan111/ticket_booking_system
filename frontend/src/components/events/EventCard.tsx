import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { EventItem } from '../../types'
import { formatCurrency, formatEventDate } from '../../utils/format'

export interface EventCardProps {
  event: EventItem
}

export function EventCard({ event }: EventCardProps) {
  const isSoldOut = event.availableSeats <= 0

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-semibold tracking-tight text-slate-900 group-hover:text-indigo-700">
          <Link to={`/events/${event._id}`} className="focus:outline-none">
            {event.name}
          </Link>
        </h2>

        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
          {event.description}
        </p>

        <dl className="mt-4 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{formatEventDate(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>
              {isSoldOut ? (
                <span className="font-semibold text-rose-600">Sold Out</span>
              ) : (
                <span>
                  <span className="font-medium text-slate-800">
                    {event.availableSeats}
                  </span>{' '}
                  of {event.totalSeats} seats left
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Price
          </p>
          <p className="text-lg font-bold text-slate-900">
            {formatCurrency(event.ticketPrice)}
          </p>
        </div>

        <Link
          to={`/events/${event._id}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-600"
        >
          View Details
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

